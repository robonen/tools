import type { ComputedRef, MaybeRefOrGetter, Ref } from 'vue';
import { computed, effectScope, nextTick, ref, toValue, watch } from 'vue';
import { fail } from './errors';

export type ReactivityFlushMode = 'sync' | 'pre' | 'post';

export interface ReactivityMeasureOptions {
  /**
   * Watcher flush timing.
   * - `'sync'` (default): counts every immediate dirty notification, catching transient glitches.
   * - `'pre'` / `'post'`: batches notifications through Vue's scheduler like templates & Vapor `RenderEffect`.
   */
  readonly flush?: ReactivityFlushMode;
}

export interface StabilityResult<T> {
  readonly before: T;
  readonly after: T;
  readonly sameRef: boolean;
  readonly downstreamTriggers: number;
}

export interface FanoutResult {
  readonly changedCount: number;
  readonly changedIndices: number[];
  readonly triggeredIndices: number[];
  readonly downstreamTriggers: number;
}

export interface TriggerCounter {
  readonly count: () => number;
  readonly reset: () => void;
  readonly stop: () => void;
}

export interface InstrumentedComputed<T> {
  readonly ref: ComputedRef<T>;
  readonly evaluations: () => number;
  readonly reset: () => void;
}

/**
 * Wraps a `computed` getter (with optional `prev` value) and records exact
 * getter evaluation counts alongside Vue's push-pull dirty caching. Use with
 * {@link expectComputeBudget} to prove that unchanged items do not even
 * re-run their getter, rather than re-running O(N) getters that return `prev`.
 */
export function instrumentComputed<T>(getter: (oldValue: T | undefined) => T): InstrumentedComputed<T> {
  let evals = 0;
  const c = computed<T>((prev) => {
    evals++;
    return getter(prev);
  });
  return {
    ref: c,
    evaluations: () => evals,
    reset: () => {
      evals = 0;
    },
  };
}

/**
 * Asserts that at most `maxEvaluations` instrumented computeds re-executed
 * their getter body during `mutate()`.
 */
export function expectComputeBudget(
  probes: ReadonlyArray<InstrumentedComputed<unknown>>,
  mutate: () => void,
  maxEvaluations: number,
  label?: string,
): number {
  // Prime lazy computeds before resetting counters so initial reads aren't counted as mutation work.
  for (const p of probes) {
    void p.ref.value;
    p.reset();
  }
  mutate();
  for (const p of probes)
    void p.ref.value;

  let total = 0;
  const evaluatedIndices: number[] = [];
  for (let i = 0; i < probes.length; i++) {
    const count = probes[i]!.evaluations();
    if (count > 0) {
      total += count;
      evaluatedIndices.push(i);
    }
  }

  if (total > maxEvaluations) {
    const ctx = label ? ` (${label})` : '';
    fail(
      'COMPUTE_BUDGET',
      `Expected <= ${maxEvaluations} computed getter evaluations${ctx}, got ${total} (indices: [${evaluatedIndices.join(', ')}])`,
      { maxEvaluations, total, evaluatedIndices },
    );
  }
  return total;
}

/**
 * Watches any reactive source (ref, computed, or getter) and counts downstream
 * notifications. Useful inside component `setup()` probes.
 */
export function countTriggers<T>(
  source: MaybeRefOrGetter<T>,
  options: ReactivityMeasureOptions = {},
): TriggerCounter {
  const { flush = 'sync' } = options;
  let triggers = 0;
  const scope = effectScope(true);
  scope.run(() => {
    watch(
      () => toValue(source),
      () => {
        triggers++;
      },
      { flush },
    );
  });

  return {
    count: () => triggers,
    reset: () => {
      triggers = 0;
    },
    stop: () => scope.stop(),
  };
}

/**
 * Measures whether `source` preserves reference identity (`Object.is`) and
 * avoids waking downstream subscribers across a synchronous `mutate()`.
 */
export function measureReactivity<T>(
  source: MaybeRefOrGetter<T>,
  mutate: () => void,
  options: ReactivityMeasureOptions = {},
): StabilityResult<T> {
  const before = toValue(source);
  const counter = countTriggers(source, options);

  try {
    mutate();
    const after = toValue(source);
    return {
      before,
      after,
      sameRef: Object.is(before, after),
      downstreamTriggers: counter.count(),
    };
  }
  finally {
    counter.stop();
  }
}

/**
 * Async variant of {@link measureReactivity} for mutations requiring `nextTick()`
 * or animation frames to settle. Automatically flushes Vue's scheduler when
 * `options.flush` is `'pre'` or `'post'`.
 */
export async function measureReactivityAsync<T>(
  source: MaybeRefOrGetter<T>,
  mutate: () => void | Promise<void>,
  options: ReactivityMeasureOptions = {},
): Promise<StabilityResult<T>> {
  const before = toValue(source);
  const counter = countTriggers(source, options);

  try {
    await mutate();
    if (options.flush && options.flush !== 'sync')
      await nextTick();
    const after = toValue(source);
    return {
      before,
      after,
      sameRef: Object.is(before, after),
      downstreamTriggers: counter.count(),
    };
  }
  finally {
    counter.stop();
  }
}

/**
 * Asserts identity invariance: `source` keeps exact `Object.is` identity AND
 * causes `0` downstream triggers across `mutate()`.
 */
export function expectStableRef<T>(
  source: MaybeRefOrGetter<T>,
  mutate: () => void,
  label?: string,
  options?: ReactivityMeasureOptions,
): StabilityResult<T> {
  const result = measureReactivity(source, mutate, options);
  assertStable(result, label);
  return result;
}

/**
 * Async variant of {@link expectStableRef}.
 */
export async function expectStableRefAsync<T>(
  source: MaybeRefOrGetter<T>,
  mutate: () => void | Promise<void>,
  label?: string,
  options?: ReactivityMeasureOptions,
): Promise<StabilityResult<T>> {
  const result = await measureReactivityAsync(source, mutate, options);
  assertStable(result, label);
  return result;
}

function assertStable<T>(result: StabilityResult<T>, label?: string): void {
  const ctx = label ? ` (${label})` : '';
  if (!result.sameRef) {
    fail(
      'STABILITY_IDENTITY',
      `Expected stable reference identity${ctx}, but Object.is(before, after) was false`,
      { before: result.before, after: result.after },
    );
  }
  if (result.downstreamTriggers !== 0) {
    fail(
      'STABILITY_TRIGGERS',
      `Expected 0 downstream triggers${ctx}, got ${result.downstreamTriggers}`,
      { downstreamTriggers: result.downstreamTriggers },
    );
  }
}

/**
 * Positive-control companion to {@link expectStableRef}: proves `mutate()`
 * actually changes `source` and wakes downstream subscribers (`>= 1`).
 */
export function expectReactiveChange<T>(
  source: MaybeRefOrGetter<T>,
  mutate: () => void,
  label?: string,
  options?: ReactivityMeasureOptions,
): StabilityResult<T> {
  const result = measureReactivity(source, mutate, options);
  assertChanged(result, label);
  return result;
}

/**
 * Async positive-control companion to {@link expectStableRefAsync}.
 */
export async function expectReactiveChangeAsync<T>(
  source: MaybeRefOrGetter<T>,
  mutate: () => void | Promise<void>,
  label?: string,
  options?: ReactivityMeasureOptions,
): Promise<StabilityResult<T>> {
  const result = await measureReactivityAsync(source, mutate, options);
  assertChanged(result, label);
  return result;
}

function assertChanged<T>(result: StabilityResult<T>, label?: string): void {
  const ctx = label ? ` (${label})` : '';
  if (result.sameRef || result.downstreamTriggers < 1) {
    fail(
      'EXPECTED_CHANGE',
      `Expected reactive change${ctx}, got sameRef=${String(result.sameRef)} downstreamTriggers=${result.downstreamTriggers}`,
      { before: result.before, after: result.after, downstreamTriggers: result.downstreamTriggers },
    );
  }
}

/**
 * Semantic alias asserting non-interference: mutating an unrelated domain causes
 * 0 observable triggers and preserves reference identity on `target`.
 */
export const expectNonInterference = expectStableRef;

/**
 * Measures how many items in an N-item collection change identity and how many
 * distinct items wake any downstream subscriber during `mutate()`.
 */
export function measureFanout<T>(
  sources: ReadonlyArray<MaybeRefOrGetter<T>>,
  mutate: () => void,
  options: ReactivityMeasureOptions = {},
): FanoutResult {
  const { flush = 'sync' } = options;
  const before = sources.map(s => toValue(s));
  let downstreamTriggers = 0;
  const triggered = new Set<number>();

  const scope = effectScope(true);
  scope.run(() => {
    for (let i = 0; i < sources.length; i++) {
      const s = sources[i]!;
      watch(
        () => toValue(s),
        () => {
          downstreamTriggers++;
          triggered.add(i);
        },
        { flush },
      );
    }
  });

  try {
    mutate();
    return collectFanout(sources, before, triggered, downstreamTriggers);
  }
  finally {
    scope.stop();
  }
}

/**
 * Async variant of {@link measureFanout}.
 */
export async function measureFanoutAsync<T>(
  sources: ReadonlyArray<MaybeRefOrGetter<T>>,
  mutate: () => void | Promise<void>,
  options: ReactivityMeasureOptions = {},
): Promise<FanoutResult> {
  const { flush = 'sync' } = options;
  const before = sources.map(s => toValue(s));
  let downstreamTriggers = 0;
  const triggered = new Set<number>();

  const scope = effectScope(true);
  scope.run(() => {
    for (let i = 0; i < sources.length; i++) {
      const s = sources[i]!;
      watch(
        () => toValue(s),
        () => {
          downstreamTriggers++;
          triggered.add(i);
        },
        { flush },
      );
    }
  });

  try {
    await mutate();
    if (flush !== 'sync')
      await nextTick();
    return collectFanout(sources, before, triggered, downstreamTriggers);
  }
  finally {
    scope.stop();
  }
}

function collectFanout<T>(
  sources: ReadonlyArray<MaybeRefOrGetter<T>>,
  before: readonly T[],
  triggered: ReadonlySet<number>,
  downstreamTriggers: number,
): FanoutResult {
  const changedIndices: number[] = [];
  for (let i = 0; i < sources.length; i++) {
    if (!Object.is(toValue(sources[i]!), before[i]))
      changedIndices.push(i);
  }
  return {
    changedCount: changedIndices.length,
    changedIndices,
    triggeredIndices: [...triggered],
    downstreamTriggers,
  };
}

/**
 * Asserts an O(k) locality / fanout budget across an N-item collection:
 * at most `maxChanged` items change identity and at most `maxChanged` distinct
 * items wake any downstream subscriber (all remaining `N - k` items receive 0 triggers).
 */
export function expectFanoutBudget<T>(
  sources: ReadonlyArray<MaybeRefOrGetter<T>>,
  mutate: () => void,
  maxChanged: number,
  label?: string,
  options?: ReactivityMeasureOptions,
): FanoutResult {
  const result = measureFanout(sources, mutate, options);
  assertFanout(result, maxChanged, label);
  return result;
}

/**
 * Async variant of {@link expectFanoutBudget}.
 */
export async function expectFanoutBudgetAsync<T>(
  sources: ReadonlyArray<MaybeRefOrGetter<T>>,
  mutate: () => void | Promise<void>,
  maxChanged: number,
  label?: string,
  options?: ReactivityMeasureOptions,
): Promise<FanoutResult> {
  const result = await measureFanoutAsync(sources, mutate, options);
  assertFanout(result, maxChanged, label);
  return result;
}

function assertFanout(result: FanoutResult, maxChanged: number, label?: string): void {
  const ctx = label ? ` (${label})` : '';
  if (result.changedCount > maxChanged) {
    fail(
      'FANOUT_CHANGED',
      `Expected <= ${maxChanged} changed items${ctx}, got ${result.changedCount} (indices: [${result.changedIndices.join(', ')}])`,
      { maxChanged, result },
    );
  }
  if (result.triggeredIndices.length > maxChanged) {
    fail(
      'FANOUT_TRIGGERED',
      `Expected <= ${maxChanged} distinct triggered items${ctx}, got ${result.triggeredIndices.length} (indices: [${result.triggeredIndices.join(', ')}])`,
      { maxChanged, result },
    );
  }
}

/**
 * Asserts that evaluating `readIsolated()` inside an outer `computed` does NOT
 * track `forbiddenTarget` (catches tracking leaks in controlled computeds and
 * non-reactive guards). Includes a positive control sentinel so running against
 * a production Vue bundle (where `onTrack` is stripped) fails loudly rather than
 * passing vacuously.
 */
export function expectNoTrackLeak(
  readIsolated: () => unknown,
  forbiddenTarget: Ref<unknown> | object,
  label?: string,
): void {
  const tracked: unknown[] = [];
  const sentinel = ref(0);
  const scope = effectScope(true);
  scope.run(() => {
    const probe = computed(
      () => {
        void sentinel.value;
        return readIsolated();
      },
      {
        onTrack(event) {
          tracked.push(event.target);
        },
      },
    );
    void probe.value;
  });
  scope.stop();

  const ctx = label ? ` (${label})` : '';
  if (!tracked.includes(sentinel)) {
    fail(
      'TRACK_HOOK_UNAVAILABLE',
      `Vue onTrack debug hook did not fire${ctx}; run expectNoTrackLeak against a development Vue build`,
    );
  }

  if (tracked.includes(forbiddenTarget)) {
    fail(
      'TRACK_LEAK',
      `Unexpected reactive tracking leak${ctx}: forbidden target was tracked by outer effect`,
      { trackedCount: tracked.length },
    );
  }
}
