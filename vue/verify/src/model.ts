import type { MaybeRefOrGetter } from 'vue';
import { VerificationError, fail } from './errors';
import { measureFanoutAsync } from './reactivity';

/**
 * Deterministic Mulberry32 PRNG for reproducible state-machine exploration
 * and minimal counterexample shrinking.
 */
export interface Prng {
  readonly seed: number;
  /** Returns a float in `[0, 1)`. */
  next: () => number;
  /** Returns an integer in `[min, max]` inclusive. */
  int: (min: number, max: number) => number;
  /** Picks a random element from a non-empty readonly array. */
  pick: <T>(items: readonly T[]) => T;
  /** Returns `true` with probability `p` (default `0.5`). */
  bool: (p?: number) => boolean;
}

export function createPrng(seed: number): Prng {
  let state = seed >>> 0;
  const next = (): number => {
    state = (state + 0x6D2B79F5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    seed: seed >>> 0,
    next,
    int(min: number, max: number): number {
      if (max < min)
        fail('PRNG_RANGE', `Invalid int range [${min}, ${max}]`);
      return min + Math.floor(next() * (max - min + 1));
    },
    pick<T>(items: readonly T[]): T {
      if (items.length === 0)
        fail('PRNG_EMPTY', 'Cannot pick from an empty array');
      return items[Math.floor(next() * items.length)]!;
    },
    bool(p = 0.5): boolean {
      return next() < p;
    },
  };
}

/**
 * A formal state predicate that must hold initially and after every transition.
 * Return `true` / `undefined` to pass; return `false`, a non-empty failure
 * reason string, or throw an Error to fail.
 */
export interface Invariant<S> {
  readonly name: string;
  readonly check: (state: S) => boolean | string | void;
}

export interface TransitionContext {
  readonly rng: Prng;
  readonly step: number;
  /** Annotates the trace step with chosen parameters (e.g., `select("b")`). */
  readonly note: (detail: string) => void;
}

export interface TransitionFanout<S> {
  readonly sources: (state: S) => ReadonlyArray<MaybeRefOrGetter<unknown>>;
  readonly maxChanged: number;
}

/**
 * A formal state-machine action with optional precondition (`guard`),
 * pre-state `snapshot` + relational `post` condition, and reactivity `fanout`
 * budget.
 */
export interface Transition<S, TSnap = unknown, TRes = unknown> {
  readonly name: string;
  /** Precondition: transition is enabled only when `guard(state)` is truthy. */
  readonly guard?: (state: S) => boolean;
  /** Relative selection weight during randomized exploration (default `1`). */
  readonly weight?: number;
  /** Captures pre-transition state passed to `post(state, before, result)`. */
  readonly snapshot?: (state: S) => TSnap;
  /** Performs the transition on `state`. */
  readonly run: (state: S, ctx: TransitionContext) => TRes | Promise<TRes>;
  /** Relational postcondition checked immediately after `run`. */
  readonly post?: (state: S, before: TSnap, result: TRes) => boolean | string | void;
  /**
   * Optional per-transition O(k) reactivity fanout budget. Pass `false` to opt
   * out of `spec.defaultFanout` for bulk transitions (e.g. reset / month jump).
   */
  readonly fanout?: TransitionFanout<S> | false;
}

export interface MachineSpec<S> {
  readonly name: string;
  readonly setup: () => S | Promise<S>;
  readonly teardown?: (state: S) => void | Promise<void>;
  readonly invariants: ReadonlyArray<Invariant<S>>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  readonly transitions: ReadonlyArray<Transition<S, any, any>>;
  /**
   * Optional default reactivity fanout budget applied to every transition
   * unless overridden by `transition.fanout`.
   */
  readonly defaultFanout?: TransitionFanout<S>;
  /**
   * Optional canonical serialization of abstract state (required for
   * {@link exploreMachine}; also enables unique-state metrics in {@link verifyMachine}).
   */
  readonly stateKey?: (state: S) => string;
}

export interface TraceStep {
  readonly transition: string;
  readonly stepSeed: number;
  readonly detail?: string;
}

export interface VerifyMachineOptions {
  /** Number of seeds (`1..N`) or explicit seed list. Default `8`. */
  readonly seeds?: number | readonly number[];
  /** Number of transitions attempted per seed. Default `40`. */
  readonly steps?: number;
  /**
   * Anti-vacuity gate: fails if any defined transition never fired across all
   * seeds. Default `true`.
   */
  readonly requireAllTransitions?: boolean;
  /**
   * Minimizes any failing trace via delta-debugging subsequence shrinking.
   * Default `true`.
   */
  readonly shrink?: boolean;
  /** Maximum replay attempts during shrinking. Default `200`. */
  readonly maxShrinkAttempts?: number;
}

export interface VerificationReport {
  readonly name: string;
  readonly seedsRun: number;
  readonly totalSteps: number;
  readonly invariantChecks: number;
  readonly fanoutChecks: number;
  readonly uniqueStates: number;
  readonly transitionCounts: Record<string, number>;
}

export interface ExploreMachineOptions {
  /** Maximum number of distinct abstract states to visit. Default `250`. */
  readonly maxStates?: number;
  /** Maximum BFS transition depth. Default `6`. */
  readonly maxDepth?: number;
  /** Anti-vacuity gate: fails if any transition was never reachable. Default `true`. */
  readonly requireAllTransitions?: boolean;
}

export interface ExplorationReport {
  readonly name: string;
  readonly statesExplored: number;
  readonly edgesExplored: number;
  readonly maxDepthReached: number;
  readonly complete: boolean;
  readonly invariantChecks: number;
  readonly fanoutChecks: number;
  readonly transitionCounts: Record<string, number>;
}

interface FailureSignature {
  readonly code: string;
  readonly label: string;
  readonly message: string;
}

function formatTrace(trace: readonly TraceStep[]): string {
  if (trace.length === 0)
    return '  (initial state — 0 transitions)';
  return trace
    .map((s, i) => `  ${i + 1}. ${s.transition}${s.detail ? `(${s.detail})` : ''}`)
    .join('\n');
}

function checkInvariants<S>(
  state: S,
  invariants: ReadonlyArray<Invariant<S>>,
): { failure: FailureSignature | null; checked: number } {
  let checked = 0;
  for (const inv of invariants) {
    checked++;
    try {
      const outcome = inv.check(state);
      if (outcome === false) {
        return {
          checked,
          failure: {
            code: 'INVARIANT_VIOLATION',
            label: inv.name,
            message: `Invariant "${inv.name}" returned false`,
          },
        };
      }
      if (typeof outcome === 'string' && outcome.length > 0) {
        return {
          checked,
          failure: {
            code: 'INVARIANT_VIOLATION',
            label: inv.name,
            message: `Invariant "${inv.name}" failed: ${outcome}`,
          },
        };
      }
    }
    catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      return {
        checked,
        failure: {
          code: 'INVARIANT_VIOLATION',
          label: inv.name,
          message: `Invariant "${inv.name}" threw: ${msg}`,
        },
      };
    }
  }
  return { failure: null, checked };
}

async function executeTransition<S>(
  spec: MachineSpec<S>,
  state: S,
  transition: Transition<S>,
  stepSeed: number,
  stepIndex: number,
): Promise<{
  detail?: string;
  failure: FailureSignature | null;
  fanoutChecked: boolean;
}> {
  let detail: string | undefined;
  const ctx: TransitionContext = {
    rng: createPrng(stepSeed),
    step: stepIndex,
    note(d: string) {
      detail = detail ? `${detail}, ${d}` : d;
    },
  };

  const before = transition.snapshot ? transition.snapshot(state) : undefined;
  const fanoutSpec = transition.fanout === false ? undefined : (transition.fanout ?? spec.defaultFanout);

  let result: unknown;
  let fanoutChecked = false;
  try {
    if (fanoutSpec) {
      fanoutChecked = true;
      const sources = fanoutSpec.sources(state);
      const fanout = await measureFanoutAsync(sources, async () => {
        result = await transition.run(state, ctx);
      });
      if (fanout.changedCount > fanoutSpec.maxChanged || fanout.triggeredIndices.length > fanoutSpec.maxChanged) {
        return {
          detail,
          fanoutChecked,
          failure: {
            code: 'FANOUT_VIOLATION',
            label: transition.name,
            message: `Transition "${transition.name}" exceeded fanout budget <= ${fanoutSpec.maxChanged}: changed=${fanout.changedCount} [${fanout.changedIndices.join(', ')}], triggered=${fanout.triggeredIndices.length} [${fanout.triggeredIndices.join(', ')}]`,
          },
        };
      }
    }
    else {
      result = await transition.run(state, ctx);
    }
  }
  catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return {
      detail,
      fanoutChecked,
      failure: {
        code: 'TRANSITION_ERROR',
        label: transition.name,
        message: `Transition "${transition.name}" threw: ${msg}`,
      },
    };
  }

  if (transition.post) {
    try {
      const outcome = transition.post(state, before, result);
      if (outcome === false) {
        return {
          detail,
          fanoutChecked,
          failure: {
            code: 'POSTCONDITION_VIOLATION',
            label: transition.name,
            message: `Postcondition of "${transition.name}" returned false`,
          },
        };
      }
      if (typeof outcome === 'string' && outcome.length > 0) {
        return {
          detail,
          fanoutChecked,
          failure: {
            code: 'POSTCONDITION_VIOLATION',
            label: transition.name,
            message: `Postcondition of "${transition.name}" failed: ${outcome}`,
          },
        };
      }
    }
    catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      return {
        detail,
        fanoutChecked,
        failure: {
          code: 'POSTCONDITION_VIOLATION',
          label: transition.name,
          message: `Postcondition of "${transition.name}" threw: ${msg}`,
        },
      };
    }
  }

  return { detail, failure: null, fanoutChecked };
}

function sameFailure(a: FailureSignature, b: FailureSignature): boolean {
  return a.code === b.code && a.label === b.label;
}

async function replayTrace<S>(
  spec: MachineSpec<S>,
  byName: Map<string, Transition<S>>,
  trace: readonly TraceStep[],
): Promise<{ failure: FailureSignature | null; concreteTrace: TraceStep[]; valid: boolean }> {
  const state = await spec.setup();
  const concreteTrace: TraceStep[] = [];
  try {
    const initial = checkInvariants(state, spec.invariants);
    if (initial.failure)
      return { failure: initial.failure, concreteTrace, valid: true };

    for (let i = 0; i < trace.length; i++) {
      const step = trace[i]!;
      const t = byName.get(step.transition);
      if (!t || (t.guard && !t.guard(state)))
        return { failure: null, concreteTrace, valid: false };

      const exec = await executeTransition(spec, state, t, step.stepSeed, i);
      concreteTrace.push({
        transition: step.transition,
        stepSeed: step.stepSeed,
        detail: exec.detail ?? step.detail,
      });
      if (exec.failure)
        return { failure: exec.failure, concreteTrace, valid: true };

      const inv = checkInvariants(state, spec.invariants);
      if (inv.failure)
        return { failure: inv.failure, concreteTrace, valid: true };
    }
    return { failure: null, concreteTrace, valid: true };
  }
  finally {
    await spec.teardown?.(state);
  }
}

async function shrinkTrace<S>(
  spec: MachineSpec<S>,
  byName: Map<string, Transition<S>>,
  originalTrace: readonly TraceStep[],
  targetFailure: FailureSignature,
  maxAttempts: number,
): Promise<{ trace: TraceStep[]; failure: FailureSignature }> {
  let best = [...originalTrace];
  let bestFailure = targetFailure;
  let attempts = 0;

  if (best.length <= 1)
    return { trace: best, failure: bestFailure };

  const tryCandidate = async (candidate: TraceStep[]): Promise<boolean> => {
    if (attempts >= maxAttempts)
      return false;
    attempts++;
    const res = await replayTrace(spec, byName, candidate);
    if (res.valid && res.failure && sameFailure(res.failure, targetFailure)) {
      best = res.concreteTrace;
      bestFailure = res.failure;
      return true;
    }
    return false;
  };

  // Phase 1: ddmin chunk deletion (fast O(log n) collapse on long traces).
  let n = 2;
  while (best.length > 1 && attempts < maxAttempts) {
    const chunkSize = Math.max(1, Math.floor(best.length / n));
    let reduced = false;
    for (let start = 0; start < best.length && attempts < maxAttempts; start += chunkSize) {
      const candidate = [...best.slice(0, start), ...best.slice(start + chunkSize)];
      if (await tryCandidate(candidate)) {
        n = Math.max(2, n - 1);
        reduced = true;
        break;
      }
    }
    if (!reduced) {
      if (n >= best.length)
        break;
      n = Math.min(best.length, n * 2);
    }
  }

  // Phase 2: greedy 1-element elimination until fixed point.
  let improved = true;
  while (improved && best.length > 1 && attempts < maxAttempts) {
    improved = false;
    for (let i = best.length - 1; i >= 0 && attempts < maxAttempts; i--) {
      const candidate = [...best.slice(0, i), ...best.slice(i + 1)];
      if (await tryCandidate(candidate)) {
        improved = true;
        break;
      }
    }
  }

  return { trace: best, failure: bestFailure };
}

function pickWeighted<S>(transitions: ReadonlyArray<Transition<S>>, rng: Prng): Transition<S> {
  let total = 0;
  for (const t of transitions)
    total += t.weight ?? 1;
  let r = rng.next() * total;
  for (const t of transitions) {
    r -= t.weight ?? 1;
    if (r <= 0)
      return t;
  }
  return transitions[transitions.length - 1]!;
}

/**
 * Runs deterministic multi-seed randomized state-machine verification against a
 * {@link MachineSpec}. Checks all invariants initially and after every step,
 * enforces relational postconditions and per-step reactivity fanout budgets,
 * shrinks any counterexample to a minimal failing trace, and guards against
 * vacuous specs where transitions never fire.
 */
export async function verifyMachine<S>(
  spec: MachineSpec<S>,
  options: VerifyMachineOptions = {},
): Promise<VerificationReport> {
  const {
    seeds: seedsOpt = 8,
    steps = 40,
    requireAllTransitions = true,
    shrink = true,
    maxShrinkAttempts = 200,
  } = options;

  if (spec.transitions.length === 0)
    fail('EMPTY_SPEC', `Machine "${spec.name}" defines 0 transitions`);

  const seedList = typeof seedsOpt === 'number'
    ? Array.from({ length: seedsOpt }, (_, i) => i + 1)
    : [...seedsOpt];

  const byName = new Map<string, Transition<S>>();
  const transitionCounts: Record<string, number> = {};
  for (const t of spec.transitions) {
    if (byName.has(t.name))
      fail('DUPLICATE_TRANSITION', `Machine "${spec.name}" has duplicate transition "${t.name}"`);
    byName.set(t.name, t);
    transitionCounts[t.name] = 0;
  }

  let totalSteps = 0;
  let invariantChecks = 0;
  let fanoutChecks = 0;
  const seenStates = new Set<string>();

  for (const seed of seedList) {
    const rng = createPrng(seed);
    const trace: TraceStep[] = [];
    const state = await spec.setup();
    let failure: FailureSignature | null = null;

    try {
      if (spec.stateKey)
        seenStates.add(spec.stateKey(state));

      const init = checkInvariants(state, spec.invariants);
      invariantChecks += init.checked;
      if (init.failure) {
        failure = init.failure;
      }
      else {
        for (let step = 0; step < steps; step++) {
          const enabled = spec.transitions.filter(t => !t.guard || t.guard(state));
          if (enabled.length === 0)
            break;

          const chosen = pickWeighted(enabled, rng);
          const stepSeed = (Math.imul(seed ^ 0x9E3779B9, 0x85EBCA6B) + Math.imul(step + 1, 0xC2B2AE35)) >>> 0;
          const exec = await executeTransition(spec, state, chosen, stepSeed, step);
          totalSteps++;
          transitionCounts[chosen.name] = (transitionCounts[chosen.name] ?? 0) + 1;
          if (exec.fanoutChecked)
            fanoutChecks++;

          trace.push({
            transition: chosen.name,
            stepSeed,
            detail: exec.detail,
          });

          if (exec.failure) {
            failure = exec.failure;
            break;
          }

          if (spec.stateKey)
            seenStates.add(spec.stateKey(state));

          const inv = checkInvariants(state, spec.invariants);
          invariantChecks += inv.checked;
          if (inv.failure) {
            failure = inv.failure;
            break;
          }
        }
      }
    }
    finally {
      await spec.teardown?.(state);
    }

    if (failure) {
      let minimal = trace;
      let finalFailure = failure;
      if (shrink && trace.length > 1) {
        const shrunk = await shrinkTrace(spec, byName, trace, failure, maxShrinkAttempts);
        minimal = shrunk.trace;
        finalFailure = shrunk.failure;
      }
      const shrunkNote = minimal.length < trace.length
        ? ` (shrunk from ${trace.length} -> ${minimal.length} steps)`
        : '';
      throw new VerificationError(
        finalFailure.code,
        `[${spec.name}] ${finalFailure.message} on seed ${seed}${shrunkNote}\nCounterexample:\n${formatTrace(minimal)}`,
        {
          machine: spec.name,
          seed,
          originalLength: trace.length,
          counterexample: minimal,
        },
      );
    }
  }

  if (requireAllTransitions) {
    const unused = spec.transitions.filter(t => (transitionCounts[t.name] ?? 0) === 0).map(t => t.name);
    if (unused.length > 0) {
      fail(
        'VACUOUS_SPEC',
        `[${spec.name}] Transitions never fired across ${seedList.length} seeds (${totalSteps} steps): ${unused.join(', ')}`,
        { machine: spec.name, unused, transitionCounts },
      );
    }
  }

  return {
    name: spec.name,
    seedsRun: seedList.length,
    totalSteps,
    invariantChecks,
    fanoutChecks,
    uniqueStates: seenStates.size,
    transitionCounts,
  };
}

/**
 * Exhaustive bounded BFS model checker for small-scope deterministic state
 * spaces. Requires `spec.stateKey`. Because exploration is breadth-first, any
 * counterexample found is guaranteed to be a shortest-length trace.
 */
export async function exploreMachine<S>(
  spec: MachineSpec<S>,
  options: ExploreMachineOptions = {},
): Promise<ExplorationReport> {
  const {
    maxStates = 250,
    maxDepth = 6,
    requireAllTransitions = true,
  } = options;

  if (!spec.stateKey)
    fail('MISSING_STATE_KEY', `exploreMachine("${spec.name}") requires spec.stateKey to deduplicate states`);
  if (spec.transitions.length === 0)
    fail('EMPTY_SPEC', `Machine "${spec.name}" defines 0 transitions`);

  const byName = new Map<string, Transition<S>>();
  const transitionCounts: Record<string, number> = {};
  for (const t of spec.transitions) {
    if (byName.has(t.name))
      fail('DUPLICATE_TRANSITION', `Machine "${spec.name}" has duplicate transition "${t.name}"`);
    byName.set(t.name, t);
    transitionCounts[t.name] = 0;
  }

  const visited = new Set<string>();
  const queue: TraceStep[][] = [[]];
  let edgesExplored = 0;
  let maxDepthReached = 0;
  let invariantChecks = 0;
  let fanoutChecks = 0;
  let truncated = false;

  // Verify initial state and seed visited set.
  {
    const state = await spec.setup();
    try {
      const init = checkInvariants(state, spec.invariants);
      invariantChecks += init.checked;
      if (init.failure) {
        throw new VerificationError(
          init.failure.code,
          `[${spec.name}] ${init.failure.message}\nShortest counterexample:\n${formatTrace([])}`,
          { machine: spec.name, counterexample: [] },
        );
      }
      visited.add(spec.stateKey(state));
    }
    finally {
      await spec.teardown?.(state);
    }
  }

  while (queue.length > 0) {
    const path = queue.shift()!;
    if (path.length >= maxDepth) {
      truncated = true;
      continue;
    }

    for (let tIndex = 0; tIndex < spec.transitions.length; tIndex++) {
      const transition = spec.transitions[tIndex]!;
      const state = await spec.setup();
      try {
        // Fast-forward along verified prefix path.
        for (let i = 0; i < path.length; i++) {
          const prevStep = path[i]!;
          const prevT = byName.get(prevStep.transition)!;
          await prevT.run(state, { rng: createPrng(prevStep.stepSeed), step: i, note: () => {} });
        }

        if (transition.guard && !transition.guard(state))
          continue;

        const stepSeed = ((path.length + 1) * 2654435761 + tIndex) >>> 0;
        const exec = await executeTransition(spec, state, transition, stepSeed, path.length);
        edgesExplored++;
        transitionCounts[transition.name] = (transitionCounts[transition.name] ?? 0) + 1;
        if (exec.fanoutChecked)
          fanoutChecks++;

        const nextPath: TraceStep[] = [
          ...path,
          { transition: transition.name, stepSeed, detail: exec.detail },
        ];

        if (exec.failure) {
          throw new VerificationError(
            exec.failure.code,
            `[${spec.name}] ${exec.failure.message}\nShortest counterexample (${nextPath.length} steps):\n${formatTrace(nextPath)}`,
            { machine: spec.name, counterexample: nextPath },
          );
        }

        const inv = checkInvariants(state, spec.invariants);
        invariantChecks += inv.checked;
        if (inv.failure) {
          throw new VerificationError(
            inv.failure.code,
            `[${spec.name}] ${inv.failure.message}\nShortest counterexample (${nextPath.length} steps):\n${formatTrace(nextPath)}`,
            { machine: spec.name, counterexample: nextPath },
          );
        }

        const key = spec.stateKey(state);
        if (!visited.has(key)) {
          if (visited.size >= maxStates) {
            truncated = true;
            continue;
          }
          visited.add(key);
          if (nextPath.length > maxDepthReached)
            maxDepthReached = nextPath.length;
          queue.push(nextPath);
        }
      }
      finally {
        await spec.teardown?.(state);
      }
    }
  }

  if (requireAllTransitions) {
    const unused = spec.transitions.filter(t => (transitionCounts[t.name] ?? 0) === 0).map(t => t.name);
    if (unused.length > 0) {
      fail(
        'VACUOUS_SPEC',
        `[${spec.name}] Transitions never reachable in BFS (${visited.size} states, depth <= ${maxDepth}): ${unused.join(', ')}`,
        { machine: spec.name, unused, transitionCounts },
      );
    }
  }

  return {
    name: spec.name,
    statesExplored: visited.size,
    edgesExplored,
    maxDepthReached,
    complete: !truncated,
    invariantChecks,
    fanoutChecks,
    transitionCounts,
  };
}
