import type { MaybeRefOrGetter } from 'vue';
import type { ReactivityFlushMode } from './reactivity';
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

export function createPrng(seed: number, onDraw?: () => void): Prng {
  let state = seed >>> 0;
  const next = (): number => {
    onDraw?.();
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

/** Constant-biased PRNG used during parameter shrinking (e.g. `ratio = 0` picks `min` / `items[0]`). */
function createConstantPrng(ratio: number): Prng {
  const clamped = Math.min(0.999999, Math.max(0, ratio));
  return {
    seed: 0,
    next: () => clamped,
    int(min: number, max: number): number {
      if (max < min)
        fail('PRNG_RANGE', `Invalid int range [${min}, ${max}]`);
      return min + Math.floor(clamped * (max - min + 1));
    },
    pick<T>(items: readonly T[]): T {
      if (items.length === 0)
        fail('PRNG_EMPTY', 'Cannot pick from an empty array');
      return items[Math.floor(clamped * items.length)]!;
    },
    bool(p = 0.5): boolean {
      return clamped < p;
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

export interface TransitionContext<TParam = undefined> {
  readonly rng: Prng;
  readonly step: number;
  /** Parameter chosen from `transition.params(state)` when defined. */
  readonly param: TParam;
  /** Annotates the trace step with chosen parameters (e.g., `select("b")`). */
  readonly note: (detail: string) => void;
}

export interface TransitionFanout<S> {
  readonly sources: (state: S) => ReadonlyArray<MaybeRefOrGetter<unknown>>;
  readonly maxChanged: number;
  readonly flush?: ReactivityFlushMode;
}

/**
 * A formal state-machine action with optional precondition (`guard`),
 * enumerable parameter domain (`params`), pre-state `snapshot` + relational
 * `post` condition, and reactivity `fanout` budget.
 */
export interface Transition<S, TSnap = unknown, TRes = unknown, TParam = undefined> {
  readonly name: string;
  /** Precondition: transition is enabled only when `guard(state)` is truthy. */
  readonly guard?: (state: S) => boolean;
  /**
   * Optional finite parameter generator.
   * - In {@link exploreMachine} (BFS), every returned value expands as its own
   *   exhaustively explored outgoing edge!
   * - In {@link verifyMachine}, a value is sampled deterministically via `stepSeed`
   *   and shrunk toward index `0` on failure.
   * Returning an empty array disables the transition in that state.
   */
  readonly params?: (state: S) => readonly TParam[];
  /** Relative selection weight during randomized exploration (default `1`). */
  readonly weight?: number;
  /** Captures pre-transition state passed to `post(state, before, result, param)`. */
  readonly snapshot?: (state: S, param: TParam) => TSnap;
  /** Performs the transition on `state`. */
  readonly run: (state: S, ctx: TransitionContext<TParam>) => TRes | Promise<TRes>;
  /** Relational postcondition checked immediately after `run`. */
  readonly post?: (state: S, before: TSnap, result: TRes, param: TParam) => boolean | string | void;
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
  readonly transitions: ReadonlyArray<Transition<S, any, any, any>>;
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
  /** Explicit index into `transition.params(state)` when enumerated or shrunk. */
  readonly paramIndex?: number;
  /** Optional constant PRNG override (`0..1`) discovered during parameter shrinking. */
  readonly constantRatio?: number;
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
   * Minimizes any failing trace via delta-debugging subsequence shrinking +
   * parameter minimization. Default `true`.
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
  /**
   * Fail immediately with `NONDETERMINISTIC_BFS` if any transition draws from
   * `ctx.rng` instead of declaring `params(state)` during exhaustive BFS.
   * When `false` (default), BFS records the transition in
   * `report.sampledTransitions` and sets `report.complete = false`.
   */
  readonly forbidRng?: boolean;
}

export interface ExplorationReport {
  readonly name: string;
  readonly statesExplored: number;
  readonly edgesExplored: number;
  readonly maxDepthReached: number;
  /**
   * `true` iff BFS neither hit `maxStates`/`maxDepth` bounds NOR encountered
   * unenumerated `ctx.rng` sampling inside any transition.
   */
  readonly complete: boolean;
  readonly sampledTransitions: string[];
  readonly invariantChecks: number;
  readonly fanoutChecks: number;
  readonly transitionCounts: Record<string, number>;
}

interface FailureSignature {
  readonly code: string;
  readonly label: string;
  readonly message: string;
}

function formatParam(val: unknown): string {
  if (typeof val === 'string')
    return JSON.stringify(val);
  if (typeof val === 'number' || typeof val === 'boolean' || val === null)
    return String(val);
  try {
    const s = JSON.stringify(val);
    return s && s.length <= 48 ? s : String(val);
  }
  catch {
    return String(val);
  }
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

function isTransitionEnabled<S>(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  t: Transition<S, any, any, any>,
  state: S,
): boolean {
  if (t.guard && !t.guard(state))
    return false;
  if (t.params && t.params(state).length === 0)
    return false;
  return true;
}

async function executeTransition<S>(
  spec: MachineSpec<S>,
  state: S,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  transition: Transition<S, any, any, any>,
  stepSpec: {
    readonly stepSeed: number;
    readonly stepIndex: number;
    readonly paramIndex?: number;
    readonly constantRatio?: number;
  },
): Promise<{
  detail?: string;
  resolvedParamIndex?: number;
  usedRng: boolean;
  valid: boolean;
  failure: FailureSignature | null;
  fanoutChecked: boolean;
}> {
  let detail: string | undefined;
  let usedRng = false;
  const rng = stepSpec.constantRatio !== undefined
    ? createConstantPrng(stepSpec.constantRatio)
    : createPrng(stepSpec.stepSeed, () => {
        usedRng = true;
      });

  let param: unknown;
  let resolvedParamIndex: number | undefined;
  if (transition.params) {
    const domain = transition.params(state);
    if (domain.length === 0) {
      return { usedRng: false, valid: false, failure: null, fanoutChecked: false };
    }
    if (stepSpec.paramIndex !== undefined) {
      if (stepSpec.paramIndex < 0 || stepSpec.paramIndex >= domain.length)
        return { usedRng: false, valid: false, failure: null, fanoutChecked: false };
      resolvedParamIndex = stepSpec.paramIndex;
    }
    else {
      // Sample param index without flagging `usedRng` as an unenumerated draw.
      const savedUsed = usedRng;
      resolvedParamIndex = Math.floor(rng.next() * domain.length);
      usedRng = savedUsed;
    }
    param = domain[resolvedParamIndex];
  }

  const ctx: TransitionContext<unknown> = {
    rng,
    step: stepSpec.stepIndex,
    param,
    note(d: string) {
      detail = detail ? `${detail}, ${d}` : d;
    },
  };

  const before = transition.snapshot ? transition.snapshot(state, param) : undefined;
  const fanoutSpec = transition.fanout === false ? undefined : (transition.fanout ?? spec.defaultFanout);

  let result: unknown;
  let fanoutChecked = false;
  try {
    if (fanoutSpec) {
      fanoutChecked = true;
      const sources = fanoutSpec.sources(state);
      const fanout = await measureFanoutAsync(
        sources,
        async () => {
          result = await transition.run(state, ctx);
        },
        { flush: fanoutSpec.flush },
      );
      if (fanout.changedCount > fanoutSpec.maxChanged || fanout.triggeredIndices.length > fanoutSpec.maxChanged) {
        return {
          detail: detail ?? (transition.params ? formatParam(param) : undefined),
          resolvedParamIndex,
          usedRng,
          valid: true,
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
      detail: detail ?? (transition.params ? formatParam(param) : undefined),
      resolvedParamIndex,
      usedRng,
      valid: true,
      fanoutChecked,
      failure: {
        code: 'TRANSITION_ERROR',
        label: transition.name,
        message: `Transition "${transition.name}" threw: ${msg}`,
      },
    };
  }

  const finalDetail = detail ?? (transition.params ? formatParam(param) : undefined);

  if (transition.post) {
    try {
      const outcome = transition.post(state, before, result, param);
      if (outcome === false) {
        return {
          detail: finalDetail,
          resolvedParamIndex,
          usedRng,
          valid: true,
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
          detail: finalDetail,
          resolvedParamIndex,
          usedRng,
          valid: true,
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
        detail: finalDetail,
        resolvedParamIndex,
        usedRng,
        valid: true,
        fanoutChecked,
        failure: {
          code: 'POSTCONDITION_VIOLATION',
          label: transition.name,
          message: `Postcondition of "${transition.name}" threw: ${msg}`,
        },
      };
    }
  }

  return { detail: finalDetail, resolvedParamIndex, usedRng, valid: true, failure: null, fanoutChecked };
}

function sameFailure(a: FailureSignature, b: FailureSignature): boolean {
  return a.code === b.code && a.label === b.label;
}

async function replayTrace<S>(
  spec: MachineSpec<S>,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  byName: Map<string, Transition<S, any, any, any>>,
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

      const exec = await executeTransition(spec, state, t, {
        stepSeed: step.stepSeed,
        stepIndex: i,
        paramIndex: step.paramIndex,
        constantRatio: step.constantRatio,
      });
      if (!exec.valid)
        return { failure: null, concreteTrace, valid: false };

      concreteTrace.push({
        transition: step.transition,
        stepSeed: step.stepSeed,
        paramIndex: exec.resolvedParamIndex ?? step.paramIndex,
        constantRatio: step.constantRatio,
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
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  byName: Map<string, Transition<S, any, any, any>>,
  originalTrace: readonly TraceStep[],
  targetFailure: FailureSignature,
  maxAttempts: number,
): Promise<{ trace: TraceStep[]; failure: FailureSignature }> {
  let best = [...originalTrace];
  let bestFailure = targetFailure;
  let attempts = 0;

  if (best.length === 0)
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

  if (best.length > 1) {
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
  }

  // Phase 3: parameter & PRNG draw minimization on surviving steps (shrinks values toward 0 / first element).
  const candidateRatios = [0, 0.25, 0.5] as const;
  for (let i = 0; i < best.length && attempts < maxAttempts; i++) {
    const step = best[i]!;
    const t = byName.get(step.transition);
    if (!t)
      continue;

    if (t.params && step.paramIndex !== undefined && step.paramIndex > 0) {
      for (let pIdx = 0; pIdx < step.paramIndex && attempts < maxAttempts; pIdx++) {
        const candidate = best.map((s, idx) => (idx === i ? { ...s, paramIndex: pIdx, detail: undefined } : s));
        if (await tryCandidate(candidate))
          break;
      }
    }
    else if (!t.params && step.constantRatio !== 0) {
      for (const ratio of candidateRatios) {
        if (step.constantRatio !== undefined && ratio >= step.constantRatio)
          continue;
        const candidate = best.map((s, idx) => (idx === i ? { ...s, constantRatio: ratio, detail: undefined } : s));
        if (await tryCandidate(candidate))
          break;
      }
    }
  }

  return { trace: best, failure: bestFailure };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function pickWeighted<S>(transitions: ReadonlyArray<Transition<S, any, any, any>>, rng: Prng): Transition<S, any, any, any> {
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
 * shrinks any counterexample (both trace length and step parameters), and
 * guards against vacuous specs where transitions never fire.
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

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const byName = new Map<string, Transition<S, any, any, any>>();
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
          const enabled = spec.transitions.filter(t => isTransitionEnabled(t, state));
          if (enabled.length === 0)
            break;

          const chosen = pickWeighted(enabled, rng);
          const stepSeed = (Math.imul(seed ^ 0x9E3779B9, 0x85EBCA6B) + Math.imul(step + 1, 0xC2B2AE35)) >>> 0;
          const exec = await executeTransition(spec, state, chosen, {
            stepSeed,
            stepIndex: step,
          });
          totalSteps++;
          transitionCounts[chosen.name] = (transitionCounts[chosen.name] ?? 0) + 1;
          if (exec.fanoutChecked)
            fanoutChecks++;

          trace.push({
            transition: chosen.name,
            stepSeed,
            paramIndex: exec.resolvedParamIndex,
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
      if (shrink && trace.length > 0) {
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

interface BfsNode {
  readonly stateKey: string;
  readonly path: readonly TraceStep[];
}

/**
 * Exhaustive bounded BFS model checker for small-scope deterministic state
 * spaces. Requires `spec.stateKey`.
 *
 * - Transitions with `params(state)` expand **every parameter value** as a
 *   distinct outgoing BFS edge.
 * - Asserts deterministic replay on every prefix fast-forward (`NONDETERMINISTIC_REPLAY`).
 * - Detects unenumerated `ctx.rng` usage inside transitions so `report.complete`
 *   is never reported as `true` when transitions sampled randomly (`forbidRng: true`
 *   turns that into an immediate error).
 * - Because exploration is breadth-first, any counterexample found is
 *   guaranteed to be a shortest-length trace.
 */
export async function exploreMachine<S>(
  spec: MachineSpec<S>,
  options: ExploreMachineOptions = {},
): Promise<ExplorationReport> {
  const {
    maxStates = 250,
    maxDepth = 6,
    requireAllTransitions = true,
    forbidRng = false,
  } = options;

  if (!spec.stateKey)
    fail('MISSING_STATE_KEY', `exploreMachine("${spec.name}") requires spec.stateKey to deduplicate states`);
  if (spec.transitions.length === 0)
    fail('EMPTY_SPEC', `Machine "${spec.name}" defines 0 transitions`);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const byName = new Map<string, Transition<S, any, any, any>>();
  const transitionCounts: Record<string, number> = {};
  for (const t of spec.transitions) {
    if (byName.has(t.name))
      fail('DUPLICATE_TRANSITION', `Machine "${spec.name}" has duplicate transition "${t.name}"`);
    byName.set(t.name, t);
    transitionCounts[t.name] = 0;
  }

  const visited = new Set<string>();
  const sampledSet = new Set<string>();
  const queue: BfsNode[] = [];
  let edgesExplored = 0;
  let maxDepthReached = 0;
  let invariantChecks = 0;
  let fanoutChecks = 0;
  let truncated = false;

  const fastForward = async (state: S, path: readonly TraceStep[], expectedKey: string): Promise<void> => {
    for (let i = 0; i < path.length; i++) {
      const prevStep = path[i]!;
      const prevT = byName.get(prevStep.transition)!;
      let prevParam: unknown;
      if (prevT.params) {
        const domain = prevT.params(state);
        prevParam = prevStep.paramIndex !== undefined ? domain[prevStep.paramIndex] : domain[0];
      }
      await prevT.run(state, {
        rng: createPrng(prevStep.stepSeed),
        step: i,
        param: prevParam,
        note: () => {},
      });
    }
    const actualKey = spec.stateKey!(state);
    if (actualKey !== expectedKey) {
      fail(
        'NONDETERMINISTIC_REPLAY',
        `[${spec.name}] Prefix replay diverged: expected stateKey "${expectedKey}", got "${actualKey}"\nPrefix:\n${formatTrace(path)}`,
        { machine: spec.name, expectedKey, actualKey, prefix: path },
      );
    }
  };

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
      const initKey = spec.stateKey(state);
      visited.add(initKey);
      queue.push({ stateKey: initKey, path: [] });
    }
    finally {
      await spec.teardown?.(state);
    }
  }

  while (queue.length > 0) {
    const node = queue.shift()!;
    const { path, stateKey: parentKey } = node;
    if (path.length >= maxDepth) {
      truncated = true;
      continue;
    }

    for (let tIndex = 0; tIndex < spec.transitions.length; tIndex++) {
      const transition = spec.transitions[tIndex]!;

      // Determine parameter arity at `parentKey` (1 edge for unparameterized transitions,
      // `domain.length` edges for `params(state)` transitions).
      let paramCount = 1;
      if (transition.params) {
        const probeState = await spec.setup();
        try {
          await fastForward(probeState, path, parentKey);
          if (transition.guard && !transition.guard(probeState))
            continue;
          paramCount = transition.params(probeState).length;
          if (paramCount === 0)
            continue;
        }
        finally {
          await spec.teardown?.(probeState);
        }
      }

      for (let pIdx = 0; pIdx < paramCount; pIdx++) {
        const state = await spec.setup();
        try {
          await fastForward(state, path, parentKey);

          if (transition.guard && !transition.guard(state))
            continue;

          const stepSeed = ((path.length + 1) * 2654435761 + tIndex * 40503 + pIdx) >>> 0;
          const exec = await executeTransition(spec, state, transition, {
            stepSeed,
            stepIndex: path.length,
            paramIndex: transition.params ? pIdx : undefined,
          });
          if (!exec.valid)
            continue;

          if (exec.usedRng) {
            sampledSet.add(transition.name);
            if (forbidRng) {
              fail(
                'NONDETERMINISTIC_BFS',
                `[${spec.name}] Transition "${transition.name}" drew from ctx.rng during exploreMachine; declare transition.params(state) for exhaustive BFS branching`,
                { machine: spec.name, transition: transition.name },
              );
            }
          }

          edgesExplored++;
          transitionCounts[transition.name] = (transitionCounts[transition.name] ?? 0) + 1;
          if (exec.fanoutChecked)
            fanoutChecks++;

          const nextPath: TraceStep[] = [
            ...path,
            {
              transition: transition.name,
              stepSeed,
              paramIndex: exec.resolvedParamIndex,
              detail: exec.detail,
            },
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
            queue.push({ stateKey: key, path: nextPath });
          }
        }
        finally {
          await spec.teardown?.(state);
        }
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
    complete: !truncated && sampledSet.size === 0,
    sampledTransitions: [...sampledSet],
    invariantChecks,
    fanoutChecks,
    transitionCounts,
  };
}

export interface DifferentialTransition<L, R, TParam = undefined> {
  readonly name: string;
  readonly guard?: (left: L, right: R) => boolean;
  readonly params?: (left: L, right: R) => readonly TParam[];
  readonly weight?: number;
  readonly runLeft: (left: L, ctx: TransitionContext<TParam>) => unknown | Promise<unknown>;
  readonly runRight: (right: R, ctx: TransitionContext<TParam>) => unknown | Promise<unknown>;
}

export interface DifferentialSpec<L, R> {
  readonly name: string;
  readonly setupLeft: () => L | Promise<L>;
  readonly setupRight: () => R | Promise<R>;
  readonly teardownLeft?: (left: L) => void | Promise<void>;
  readonly teardownRight?: (right: R) => void | Promise<void>;
  /**
   * Asserts observational equivalence between `left` (e.g. optimized engine /
   * Vapor DOM / CRDT replica) and `right` (reference oracle / VDOM).
   * Return `true` / `undefined` when equivalent, or a diff string / `false` on mismatch.
   */
  readonly equivalent: (left: L, right: R) => boolean | string | void;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  readonly transitions: ReadonlyArray<DifferentialTransition<L, R, any>>;
}

/**
 * Lockstep differential / oracle verifier: drives two implementations (`left`
 * and `right`) with identical seeds, parameters, and transition sequences,
 * asserting `equivalent(left, right)` initially and after every step, with
 * automatic `ddmin` + parameter shrinking on any divergence.
 */
export async function verifyDifferential<L, R>(
  spec: DifferentialSpec<L, R>,
  options: VerifyMachineOptions = {},
): Promise<VerificationReport> {
  interface Pair {
    readonly left: L;
    readonly right: R;
  }

  return verifyMachine<Pair>(
    {
      name: spec.name,
      async setup() {
        const left = await spec.setupLeft();
        try {
          const right = await spec.setupRight();
          return { left, right };
        }
        catch (err) {
          await spec.teardownLeft?.(left);
          throw err;
        }
      },
      async teardown(pair) {
        await Promise.allSettled([
          spec.teardownLeft?.(pair.left),
          spec.teardownRight?.(pair.right),
        ]);
      },
      invariants: [
        {
          name: 'differential-equivalence',
          check: pair => spec.equivalent(pair.left, pair.right),
        },
      ],
      transitions: spec.transitions.map(t => ({
        name: t.name,
        guard: t.guard ? (pair: Pair) => t.guard!(pair.left, pair.right) : undefined,
        params: t.params ? (pair: Pair) => t.params!(pair.left, pair.right) : undefined,
        weight: t.weight,
        async run(pair: Pair, ctx: TransitionContext<unknown>) {
          let leftNotes: string | undefined;
          const leftCtx: TransitionContext<unknown> = {
            rng: createPrng(ctx.rng.seed),
            step: ctx.step,
            param: ctx.param,
            note(d: string) {
              leftNotes = leftNotes ? `${leftNotes}, ${d}` : d;
            },
          };
          const rightCtx: TransitionContext<unknown> = {
            rng: createPrng(ctx.rng.seed),
            step: ctx.step,
            param: ctx.param,
            note: () => {},
          };
          await t.runLeft(pair.left, leftCtx);
          await t.runRight(pair.right, rightCtx);
          if (leftNotes)
            ctx.note(leftNotes);
        },
      })),
    },
    options,
  );
}
