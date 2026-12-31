import { describe, expect, it } from 'vitest';
import { computed, effectScope, nextTick, ref, useId } from 'vue';
import {
  VerificationError,
  ariaIdRefLaw,
  createPrng,
  disabledImmutabilityPost,
  disclosureConsistencyLaw,
  expectComputeBudget,
  expectFanoutBudget,
  expectNoTrackLeak,
  expectReactiveChange,
  expectStableRef,
  expectStableRefAsync,
  expectZeroListenerLeak,
  expectZeroTimerLeak,
  exploreMachine,
  extractDomAriaGraph,
  extractDomItems,
  instrumentComputed,
  rangeOrderLaw,
  rovingTabstopLaw,
  runComposable,
  selectionCardinalityLaw,
  treeHierarchyLaw,
  verifyDerivedArrayContract,
  verifyDifferential,
  verifyMachine,
  verifyObserverContractAsync,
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

  it('supports scheduler-batched flush: "post" without tripping on intermediate synchronous glitches', async () => {
    const a = ref(1);
    const b = ref(1);
    const diff = computed(() => a.value - b.value);

    // Under `flush: 'post'`, setting `a=2; b=2` in one synchronous tick settles back to `0` -> 0 triggers!
    await expectStableRefAsync(
      diff,
      () => {
        a.value = 2;
        b.value = 2;
      },
      'batched glitch-free invariant',
      { flush: 'post' },
    );

    // Whereas `flush: 'sync'` sees the intermediate `2 - 1 = 1` notification.
    expect(() => expectStableRef(
      diff,
      () => {
        a.value = 3;
        b.value = 3;
      },
      'sync catches intermediate state',
      { flush: 'sync' },
    )).toThrowError(VerificationError);
  });

  it('enforces O(k) fanout budgets and true computed getter evaluation budgets', () => {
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

      // `instrumentComputed` + `expectComputeBudget` catches fake O(1) where all N getters re-execute!
      const perKeySignals = Array.from({ length: 10 }, (_, i) => ref(i === 0));
      const trueLocalized = perKeySignals.map((sig, i) =>
        instrumentComputed(() => ({ id: i, active: sig.value })));

      expectComputeBudget(trueLocalized, () => {
        perKeySignals[0]!.value = false;
        perKeySignals[4]!.value = true;
      }, 2, 'per-key signal O(2) evals');

      const fakeLocalized = Array.from({ length: 10 }, (_, i) =>
        instrumentComputed((prev?: { id: number; active: boolean }) => {
          const act = active.value === i;
          return prev && prev.active === act ? prev : { id: i, active: act };
        }));

      expect(() => expectComputeBudget(fakeLocalized, () => {
        active.value = 3;
      }, 2, 'broadcast signal triggers all 10 getters')).toThrowError(VerificationError);
    });
    scope.stop();
  });

  it('catches accidental reactive tracking leaks with sentinel safety', () => {
    const secret = ref(1);
    const allowed = ref(10);

    expectNoTrackLeak(() => allowed.value * 2, secret);
    expect(() => expectNoTrackLeak(() => allowed.value + secret.value, secret)).toThrowError(VerificationError);
  });
});

describe('global listener & timer leak trackers', () => {
  it('handles AbortController signal cleanup, { once: true } auto-removal, and catches real leaks', async () => {
    const hub = new EventTarget();

    // 1. AbortController cleanup -> 0 leaked listeners
    await expectZeroListenerLeak(() => {
      const ctrl = new AbortController();
      hub.addEventListener('custom-a', () => {}, { signal: ctrl.signal });
      ctrl.abort();
    }, 'AbortSignal cleanup', [hub]);

    // 2. Pre-aborted signal -> 0 leaked listeners
    await expectZeroListenerLeak(() => {
      const ctrl = new AbortController();
      ctrl.abort();
      hub.addEventListener('custom-pre', () => {}, { signal: ctrl.signal });
    }, 'pre-aborted signal', [hub]);

    // 3. { once: true } dispatched once -> 0 leaked listeners
    await expectZeroListenerLeak(() => {
      hub.addEventListener('custom-once', () => {}, { once: true });
      hub.dispatchEvent(new Event('custom-once'));
    }, 'once listener auto-removed', [hub]);

    // 4. Unremoved listener -> throws LISTENER_LEAK (cleaned up after check)
    let cleanupFn: (() => void) | undefined;
    await expect(expectZeroListenerLeak(() => {
      const fn = () => {};
      hub.addEventListener('custom-leak', fn);
      cleanupFn = () => hub.removeEventListener('custom-leak', fn);
    }, 'leaked listener', [hub])).rejects.toMatchObject({ code: 'LISTENER_LEAK' });
    cleanupFn?.();
  });

  it('catches leaked intervals/timeouts and passes when cleared', async () => {
    await expectZeroTimerLeak(() => {
      const t = setTimeout(() => {}, 10_000);
      const iv = setInterval(() => {}, 10_000);
      clearTimeout(t);
      clearInterval(iv);
    });

    let leaked: ReturnType<typeof setInterval> | undefined;
    await expect(expectZeroTimerLeak(() => {
      leaked = setInterval(() => {}, 10_000);
    })).rejects.toMatchObject({ code: 'TIMER_LEAK' });
    if (leaked !== undefined)
      clearInterval(leaked);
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

describe('formal state-machine model checker & differential verifier', () => {
  it('shrinks BOTH trace length AND transition parameters down to minimal values', async () => {
    let caught: VerificationError | null = null;
    try {
      await verifyMachine({
        name: 'param-shrink-machine',
        setup: () => ({ armed: false, items: [] as number[], noise: 0 }),
        invariants: [
          // Fails whenever any pushed value >= 3 while armed
          { name: 'no-armed-ge-3', check: s => !(s.armed && s.items.some(v => v >= 3)) },
        ],
        transitions: [
          { name: 'noop', weight: 3, run(s) { s.noise++; } },
          { name: 'arm', run(s) { s.armed = true; } },
          {
            name: 'pushValue',
            params: () => [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] as const,
            run(s, ctx) {
              s.items.push(ctx.param);
            },
          },
        ],
      }, { seeds: 6, steps: 25, requireAllTransitions: false });
    }
    catch (err) {
      caught = err as VerificationError;
    }

    expect(caught).toBeInstanceOf(VerificationError);
    const ce = caught!.details?.counterexample as Array<{ transition: string; detail?: string }>;
    expect(ce).toHaveLength(2);
    // Parameter must shrink all the way down to the minimal failing boundary `3` (not 7, 8, or 9)!
    const pushStep = ce.find(s => s.transition === 'pushValue')!;
    expect(pushStep.detail).toBe('3');
  });

  it('exploreMachine branches exhaustively across transition.params(state) and flags unenumerated ctx.rng', async () => {
    // 5-tab machine: from state 0, `selectTab` branches into ALL 5 tabs at depth 1!
    const report = await exploreMachine({
      name: '5-tab-bfs',
      setup: () => ({ active: 0 }),
      stateKey: s => String(s.active),
      invariants: [{ name: 'in-range', check: s => s.active >= 0 && s.active < 5 }],
      transitions: [
        {
          name: 'selectTab',
          params: () => [0, 1, 2, 3, 4] as const,
          run(s, ctx) {
            s.active = ctx.param;
          },
        },
      ],
    }, { maxStates: 20, maxDepth: 2 });

    expect(report.complete).toBeTruthy();
    expect(report.statesExplored).toBe(5);
    expect(report.edgesExplored).toBe(25); // 5 states * 5 param edges each!
    expect(report.sampledTransitions).toEqual([]);

    // Unenumerated `ctx.rng` inside BFS sets `complete = false` (or throws with `forbidRng: true`):
    const sampledReport = await exploreMachine({
      name: 'rng-in-bfs',
      setup: () => ({ active: 0 }),
      stateKey: s => String(s.active),
      invariants: [{ name: 'ok', check: () => true }],
      transitions: [
        {
          name: 'randomJump',
          run(s, ctx) {
            s.active = ctx.rng.int(0, 4);
          },
        },
      ],
    }, { maxStates: 20, maxDepth: 2 });

    expect(sampledReport.complete).toBeFalsy();
    expect(sampledReport.sampledTransitions).toEqual(['randomJump']);

    await expect(exploreMachine({
      name: 'rng-forbidden',
      setup: () => ({ active: 0 }),
      stateKey: s => String(s.active),
      invariants: [{ name: 'ok', check: () => true }],
      transitions: [
        { name: 'randomJump', run(s, ctx) { s.active = ctx.rng.int(0, 4); } },
      ],
    }, { forbidRng: true })).rejects.toMatchObject({ code: 'NONDETERMINISTIC_BFS' });
  });

  it('verifyDifferential finds minimal divergence between buggy optimized model and reference oracle', async () => {
    // Valid equivalence passes:
    const okReport = await verifyDifferential({
      name: 'set-vs-sorted-unique-array',
      setupLeft: () => new Set<number>(),
      setupRight: () => [] as number[],
      equivalent: (left, right) => {
        const l = [...left].sort((a, b) => a - b);
        const r = [...right].sort((a, b) => a - b);
        return JSON.stringify(l) === JSON.stringify(r) ? true : `${JSON.stringify(l)} !== ${JSON.stringify(r)}`;
      },
      transitions: [
        {
          name: 'add',
          params: () => [1, 2, 3, 4] as const,
          runLeft: (l, ctx) => { l.add(ctx.param); },
          runRight: (r, ctx) => { if (!r.includes(ctx.param)) r.push(ctx.param); },
        },
        {
          name: 'delete',
          params: () => [1, 2, 3, 4] as const,
          runLeft: (l, ctx) => { l.delete(ctx.param); },
          runRight: (r, ctx) => {
            const idx = r.indexOf(ctx.param);
            if (idx !== -1) r.splice(idx, 1);
          },
        },
      ],
    }, { seeds: 5, steps: 20 });
    expect(okReport.totalSteps).toBe(100);

    // Divergence shrinks cleanly:
    await expect(verifyDifferential({
      name: 'buggy-cache-vs-oracle',
      setupLeft: () => ({ sum: 0 }),
      setupRight: () => ({ vals: [] as number[] }),
      equivalent: (l, r) => l.sum === r.vals.reduce((a, b) => a + b, 0),
      transitions: [
        {
          name: 'push',
          params: () => [1, 2, 3] as const,
          runLeft: (l, ctx) => { l.sum += ctx.param === 3 ? 0 : ctx.param; }, // bug on 3!
          runRight: (r, ctx) => { r.vals.push(ctx.param); },
        },
      ],
    }, { seeds: 4, steps: 15 })).rejects.toMatchObject({ code: 'INVARIANT_VIOLATION' });
  });
});

describe('formal law library & DOM extractors', () => {
  it('extractDomItems catches broken aria-selected even when data-state="active" is set', () => {
    const FakeElement = class {
      attrs: Record<string, string>;
      constructor(attrs: Record<string, string>) { this.attrs = attrs; }
      getAttribute(k: string) { return this.attrs[k] ?? null; }
      hasAttribute(k: string) { return k in this.attrs; }
    };
    const root = {
      querySelectorAll: () => [
        // Buggy tab: data-state="active" but aria-selected="false"!
        new FakeElement({ id: 'tab-a', role: 'tab', tabindex: '0', 'aria-selected': 'false', 'data-state': 'active' }),
        new FakeElement({ id: 'tab-b', role: 'tab', tabindex: '-1', 'aria-selected': 'false', 'data-state': 'inactive' }),
      ],
    } as unknown as ParentNode;

    const items = extractDomItems(root, '[role="tab"]');
    expect(items[0]!.selected).toBeFalsy();
    expect(items[0]!.ariaDataMismatch).toContain('disagrees with data-state="active"');

    const law = selectionCardinalityLaw({
      mode: 'single-required',
      items: () => items,
    });
    expect(String(law.check(null))).toContain('ARIA/data-state mismatch');
  });

  it('extractDomAriaGraph deduplicates overlapping portalRoots and supports skipClosedAriaControls', () => {
    const child = {
      tagName: 'BUTTON',
      getAttribute: (k: string) => ({ id: 'trig-1', 'aria-expanded': 'false', 'aria-controls': 'portal-1' }[k] ?? null),
    } as unknown as Element;
    const portalNode = {
      tagName: 'DIV',
      getAttribute: (k: string) => (k === 'id' ? 'other-live' : null),
    } as unknown as Element;

    const appRoot = { querySelectorAll: () => [child] } as unknown as ParentNode;
    // `bodyRoot` contains BOTH `child` (overlapping!) and `portalNode`:
    const bodyRoot = { querySelectorAll: () => [child, portalNode] } as unknown as ParentNode;

    const graph = extractDomAriaGraph(appRoot, {
      portalRoots: [bodyRoot],
      skipClosedAriaControls: true,
    });
    // `trig-1` appears strictly ONCE despite `appRoot` being inside `bodyRoot`!
    expect(graph.liveIds).toEqual(['trig-1', 'other-live']);
    // Closed `aria-controls` skipped while `aria-expanded="false"`:
    expect(graph.refs).toEqual([]);
  });

  it('treeHierarchyLaw validates WAI-ARIA tree level, position, and collapsed parent bounds', () => {
    const treeLaw = treeHierarchyLaw<ReadonlyArray<{ id: string; level: number; posInSet: number; setSize: number; parentId?: string }>>({
      items: s => s,
      expandedIds: () => ['root'],
    });
    expect(treeLaw.check([
      { id: 'root', level: 1, posInSet: 1, setSize: 1 },
      { id: 'root/a', level: 2, posInSet: 1, setSize: 1, parentId: 'root' },
    ])).toBeTruthy();
    expect(typeof treeLaw.check([
      { id: 'root', level: 1, posInSet: 1, setSize: 1 },
      { id: 'collapsed/a', level: 2, posInSet: 1, setSize: 1, parentId: 'collapsed' },
    ])).toBe('string');
  });

  it('verifyObserverContractAsync verifies real Vue watch({ flush: "post" }) observer composables', async () => {
    const { watch, onScopeDispose } = await import('vue');
    let active = 0;
    let triggerCb: (() => void) | null = null;

    await expect(verifyObserverContractAsync({
      name: 'vue-post-watch-observer',
      activeCount: () => active,
      emit: () => triggerCb?.(),
      create(target, onEntry) {
        let observed: HTMLElement | null = null;
        const cleanup = () => {
          if (observed) {
            active--;
            observed = null;
          }
        };
        const stopWatch = watch(
          target,
          (el) => {
            cleanup();
            if (el) {
              observed = el;
              active++;
              triggerCb = onEntry;
            }
          },
          { immediate: true, flush: 'post' },
        );
        const stop = () => {
          stopWatch();
          cleanup();
        };
        onScopeDispose(stop);
        return { isSupported: { value: true }, stop };
      },
      flush: () => nextTick(),
    })).resolves.toBeUndefined();
  });

  it('validates ariaIdRefLaw, disclosureConsistencyLaw, rangeOrderLaw, verifyDerivedArrayContract & createPrng', () => {
    const ariaLaw = ariaIdRefLaw<{ open: boolean; live: string[]; controls: string }>({
      when: s => s.open,
      liveIds: s => s.live,
      refs: s => [{ sourceId: 'btn', attr: 'aria-controls', targetIds: s.controls }],
    });
    expect(ariaLaw.check({ open: true, live: ['btn', 'panel'], controls: 'panel' })).toBeTruthy();
    expect(typeof ariaLaw.check({ open: true, live: ['btn'], controls: 'panel' })).toBe('string');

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

    const post = disabledImmutabilityPost<{ v: number }, number>(s => s.v);
    expect(post.post({ v: 1 }, post.snapshot({ v: 1 }))).toBeTruthy();

    verifyDerivedArrayContract({
      name: 'even-filter',
      initial: [1, 2, 3, 4],
      create: src => computed<number[]>((prev) => {
        const next = src.value.filter(n => n % 2 === 0);
        return prev && prev.length === next.length && prev.every((v, i) => v === next[i]) ? prev : next;
      }),
      reference: arr => arr.filter(n => n % 2 === 0),
      equivalentUpdate: [5, 2, 7, 4],
      changingUpdate: [2, 4, 6],
    });

    const a = createPrng(42);
    const b = createPrng(42);
    expect(Array.from({ length: 10 }, () => a.int(0, 1000))).toEqual(
      Array.from({ length: 10 }, () => b.int(0, 1000)),
    );
  });
});
