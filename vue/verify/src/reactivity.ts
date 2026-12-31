import type { MaybeRefOrGetter, Ref } from 'vue';
import { computed, effectScope, toValue, watch } from 'vue';
import { fail } from './errors';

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

/**
 * Watches any reactive source (ref, computed, or getter) synchronously and
 * counts downstream notifications. Useful inside component `setup()` probes.
 */
export function countTriggers<T>(source: MaybeRefOrGetter<T>): TriggerCounter {
  let triggers = 0;
  const scope = effectScope(true);
  scope.run(() => {
    watch(
      () => toValue(source),
      () => {
        triggers++;
      },
      { flush: 'sync' },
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
export function measureReactivity<T>(source: MaybeRefOrGetter<T>, mutate: () => void): StabilityResult<T> {
  const before = toValue(source);
  const counter = countTriggers(source);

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
 * or animation frames to settle.
 */
export async function measureReactivityAsync<T>(
  source: MaybeRefOrGetter<T>,
  mutate: () => void | Promise<void>,
): Promise<StabilityResult<T>> {
  const before = toValue(source);
  const counter = countTriggers(source);

  try {
    await mutate();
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
): StabilityResult<T> {
  const result = measureReactivity(source, mutate);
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
): Promise<StabilityResult<T>> {
  const result = await measureReactivityAsync(source, mutate);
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
): StabilityResult<T> {
  const result = measureReactivity(source, mutate);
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
): Promise<StabilityResult<T>> {
  const result = await measureReactivityAsync(source, mutate);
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
): FanoutResult {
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
        { flush: 'sync' },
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
): Promise<FanoutResult> {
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
        { flush: 'sync' },
      );
    }
  });

  try {
    await mutate();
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
): FanoutResult {
  const result = measureFanout(sources, mutate);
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
): Promise<FanoutResult> {
  const result = await measureFanoutAsync(sources, mutate);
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
 * non-reactive guards).
 */
export function expectNoTrackLeak(
  readIsolated: () => unknown,
  forbiddenTarget: Ref<unknown> | object,
  label?: string,
): void {
  const tracked: unknown[] = [];
  const scope = effectScope(true);
  scope.run(() => {
    const probe = computed(
      () => readIsolated(),
      {
        onTrack(event) {
          tracked.push(event.target);
        },
      },
    );
    void probe.value;
  });
  scope.stop();

  if (tracked.includes(forbiddenTarget)) {
    const ctx = label ? ` (${label})` : '';
    fail(
      'TRACK_LEAK',
      `Unexpected reactive tracking leak${ctx}: forbidden target was tracked by outer effect`,
      { trackedCount: tracked.length },
    );
  }
}
