import { describe, expect, it } from 'vitest';
import { computed, effectScope, ref, useId } from 'vue';
import {
  VerificationError,
  ariaIdRefLaw,
  createPrng,
  disabledImmutabilityPost,
  disclosureConsistencyLaw,
  expectFanoutBudget,
  expectNoTrackLeak,
  expectReactiveChange,
  expectStableRef,
  exploreMachine,
  rangeOrderLaw,
  rovingTabstopLaw,
  runComposable,
  selectionCardinalityLaw,
  verifyDerivedArrayContract,
  verifyMachine,
} from '../index';

describe('reactivity verification primitives', () => {
  it('enforces identity stability + zero downstream triggers and rejects broken stability', () => {
    const scope = effectScope();
    scope.run(() => {
      const count = ref(1);
      const parity = computed((prev?: { even: boolean }) => {
        const even = count.value % 2 === 0;
        return prev && prev.even === even ? prev : { even };
      });

      expectStableRef(parity, () => {
        count.value = 3;
      }, 'same parity');

      expectReactiveChange(parity, () => {
        count.value = 4;
      }, 'parity flip');

      const unstable = computed(() => ({ even: count.value % 2 === 0 }));
      expect(() => expectStableRef(unstable, () => {
        count.value = 6;
      })).toThrowError(VerificationError);
    });
    scope.stop();
  });

  it('enforces O(k) fanout budgets across N reactive items', () => {
    const scope = effectScope();
    scope.run(() => {
      const active = ref(0);
      const items = Array.from({ length: 20 }, (_, i) =>
        computed((prev?: { id: number; active: boolean }) => {
          const isAct = active.value === i;
          return prev && prev.active === isAct ? prev : { id: i, active: isAct };
        }));

      const res = expectFanoutBudget(items, () => {
        active.value = 7;
      }, 2);
      expect(res.changedIndices).toEqual([0, 7]);
      expect(res.triggeredIndices).toEqual([0, 7]);

      // Exceeding budget fails cleanly.
      const broadcast = items.map(item => computed(() => ({ item: item.value, epoch: active.value })));
      expect(() => expectFanoutBudget(broadcast, () => {
        active.value = 9;
      }, 2)).toThrowError(VerificationError);
    });
    scope.stop();
  });

  it('catches accidental reactive tracking leaks', () => {
    const secret = ref(1);
    const allowed = ref(10);

    expectNoTrackLeak(() => allowed.value * 2, secret);
    expect(() => expectNoTrackLeak(() => allowed.value + secret.value, secret)).toThrowError(VerificationError);
  });
});

describe('runComposable (headless component instance)', () => {
  it('supports Vue component APIs like useId without a DOM', () => {
    const { result, stop } = runComposable(() => {
      const id = useId();
      const count = ref(0);
      return { id, count };
    });
    expect(typeof result.id).toBe('string');
    expect(result.id.length).toBeGreaterThan(0);
    stop();
  });
});

describe('formal state-machine model checker', () => {
  it('verifies a valid reactive counter machine with invariants, postconditions, and fanout budget', async () => {
    const report = await verifyMachine({
      name: 'bounded-tabs',
      setup() {
        const scope = effectScope();
        const active = ref(0);
        const items = scope.run(() => Array.from({ length: 6 }, (_, i) =>
          computed((prev?: { id: string; selected: boolean; tabIndex: number }) => {
            const selected = active.value === i;
            const tabIndex = selected ? 0 : -1;
            return prev && prev.selected === selected && prev.tabIndex === tabIndex
              ? prev
              : { id: `t${i}`, selected, tabIndex };
          })))!;
        return { scope, active, items };
      },
      teardown: s => s.scope.stop(),
      stateKey: s => String(s.active.value),
      defaultFanout: {
        sources: s => s.items,
        maxChanged: 2,
      },
      invariants: [
        rovingTabstopLaw({
          items: s => s.items.map(it => it.value),
          activeId: s => `t${s.active.value}`,
        }),
        selectionCardinalityLaw({
          mode: 'single-required',
          items: s => s.items.map(it => it.value),
          value: s => `t${s.active.value}`,
        }),
      ],
      transitions: [
        {
          name: 'select',
          run(s, ctx) {
            const next = ctx.rng.int(0, s.items.length - 1);
            ctx.note(`index=${next}`);
            s.active.value = next;
          },
        },
        {
          name: 'next',
          run(s) {
            s.active.value = (s.active.value + 1) % s.items.length;
          },
        },
        {
          name: 'prev',
          run(s) {
            s.active.value = (s.active.value - 1 + s.items.length) % s.items.length;
          },
        },
      ],
    }, { seeds: 5, steps: 25 });

    expect(report.seedsRun).toBe(5);
    expect(report.totalSteps).toBe(125);
    expect(report.uniqueStates).toBe(6);
    expect(report.fanoutChecks).toBe(125);
  });

  it('shrinks a multi-step invariant violation down to a minimal counterexample', async () => {
    let caught: VerificationError | null = null;
    try {
      await verifyMachine({
        name: 'buggy-stack',
        setup: () => ({ armed: false, broken: false, noise: 0 }),
        invariants: [
          { name: 'never-broken', check: s => !s.broken },
        ],
        transitions: [
          { name: 'noop', weight: 4, run(s) { s.noise++; } },
          { name: 'arm', run(s) { s.armed = true; } },
          {
            name: 'trigger',
            guard: s => s.armed,
            run(s) { s.broken = true; },
          },
        ],
      }, { seeds: 5, steps: 30, requireAllTransitions: false });
    }
    catch (err) {
      caught = err as VerificationError;
    }

    expect(caught).toBeInstanceOf(VerificationError);
    expect(caught!.code).toBe('INVARIANT_VIOLATION');
    const counterexample = caught!.details?.counterexample as Array<{ transition: string }>;
    expect(counterexample.map(s => s.transition)).toEqual(['arm', 'trigger']);
  });

  it('rejects vacuous specs when a transition never fires', async () => {
    await expect(verifyMachine({
      name: 'dead-transition',
      setup: () => ({ x: 0 }),
      invariants: [{ name: 'non-neg', check: s => s.x >= 0 }],
      transitions: [
        { name: 'inc', run(s) { s.x++; } },
        { name: 'impossible', guard: s => s.x < 0, run(s) { s.x = 0; } },
      ],
    }, { seeds: 2, steps: 10 })).rejects.toMatchObject({ code: 'VACUOUS_SPEC' });
  });

  it('exploreMachine exhaustively explores a finite state graph and finds shortest counterexamples', async () => {
    const report = await exploreMachine({
      name: 'toggle-2bit',
      setup: () => ({ a: false, b: false }),
      stateKey: s => `${s.a ? 1 : 0}${s.b ? 1 : 0}`,
      invariants: [{ name: 'valid-booleans', check: s => typeof s.a === 'boolean' && typeof s.b === 'boolean' }],
      transitions: [
        { name: 'flipA', run(s) { s.a = !s.a; } },
        { name: 'flipB', run(s) { s.b = !s.b; } },
      ],
    }, { maxStates: 20, maxDepth: 4 });

    expect(report.complete).toBeTruthy();
    expect(report.statesExplored).toBe(4);
    expect(report.edgesExplored).toBe(8);

    // Shortest counterexample guaranteed by BFS:
    let caught: VerificationError | null = null;
    try {
      await exploreMachine({
        name: 'bfs-bug',
        setup: () => ({ n: 0 }),
        stateKey: s => String(s.n),
        invariants: [{ name: 'below-3', check: s => s.n < 3 }],
        transitions: [
          { name: '+1', run(s) { s.n += 1; } },
          { name: '+2', run(s) { s.n += 2; } },
        ],
      });
    }
    catch (err) {
      caught = err as VerificationError;
    }

    expect(caught).toBeInstanceOf(VerificationError);
    const ce = caught!.details?.counterexample as Array<{ transition: string }>;
    // Shortest path from 0 to >=3 is 2 steps (+1, +2 or +2, +1 or +2, +2), never 3 steps.
    expect(ce).toHaveLength(2);
  });
});

describe('formal law library', () => {
  it('validates ariaIdRefLaw, disclosureConsistencyLaw, rangeOrderLaw, and disabledImmutabilityPost', () => {
    const ariaLaw = ariaIdRefLaw<{ open: boolean; live: string[]; controls: string }>({
      when: s => s.open,
      liveIds: s => s.live,
      refs: s => [{ sourceId: 'btn', attr: 'aria-controls', targetIds: s.controls }],
    });
    expect(ariaLaw.check({ open: true, live: ['btn', 'panel'], controls: 'panel' })).toBeTruthy();
    expect(typeof ariaLaw.check({ open: true, live: ['btn'], controls: 'panel' })).toBe('string');
    expect(ariaLaw.check({ open: false, live: ['btn'], controls: 'panel' })).toBeTruthy();

    const discLaw = disclosureConsistencyLaw<{ open: boolean; exp: string }>({
      open: s => s.open,
      trigger: s => ({ 'aria-expanded': s.exp, 'data-state': s.open ? 'open' : 'closed', 'aria-controls': 'p1' }),
      content: s => (s.open ? { id: 'p1', 'data-state': 'open' } : null),
    });
    expect(discLaw.check({ open: true, exp: 'true' })).toBeTruthy();
    expect(typeof discLaw.check({ open: true, exp: 'false' })).toBe('string');

    const rangeLaw = rangeOrderLaw<number[]>({
      values: s => s,
      min: 0,
      max: 100,
      monotonic: false,
      sumTo: 100,
    });
    expect(rangeLaw.check([30, 70])).toBeTruthy();
    expect(typeof rangeLaw.check([30, 60])).toBe('string');

    const post = disabledImmutabilityPost<{ v: number }, number>(s => s.v);
    const snap = post.snapshot({ v: 1 });
    expect(post.post({ v: 1 }, snap)).toBeTruthy();
    expect(typeof post.post({ v: 2 }, snap)).toBe('string');
  });

  it('verifyDerivedArrayContract enforces oracle agreement, prev stability, and positive change', () => {
    expect(() => verifyDerivedArrayContract({
      name: 'even-filter',
      initial: [1, 2, 3, 4],
      create: src => computed<number[]>((prev) => {
        const next = src.value.filter(n => n % 2 === 0);
        return prev && prev.length === next.length && prev.every((v, i) => v === next[i]) ? prev : next;
      }),
      reference: arr => arr.filter(n => n % 2 === 0),
      equivalentUpdate: [5, 2, 7, 4],
      changingUpdate: [2, 4, 6],
    })).not.toThrow();
  });

  it('createPrng is deterministic per seed', () => {
    const a = createPrng(42);
    const b = createPrng(42);
    expect(Array.from({ length: 10 }, () => a.int(0, 1000))).toEqual(
      Array.from({ length: 10 }, () => b.int(0, 1000)),
    );
  });
});
