import {
  expectNoTrackLeak,
  expectReactiveChange,
  expectReactiveChangeAsync,
  expectStableRef,
  expectStableRefAsync,
  expectZeroListenerLeak,
  expectZeroTimerLeak,
  verifyDerivedArrayContract,
  verifyDifferential,
  verifyObserverContractAsync,
} from '@robonen/vue-verify';
import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { computed, defineComponent, effectScope, h, nextTick, ref, shallowRef } from 'vue';
import {
  computedWithControl,
  useArrayFilter,
  useArrayMap,
  useArrayUnique,
  useBreakpoints,
  useEventListener,
  useField,
  useFieldArray,
  useForm,
  useForwardProps,
  useIntersectionObserver,
  useIntervalFn,
  useKeymap,
  useMutationObserver,
  useResizeObserver,
  useStateMachine,
  useTimeoutFn,
  useVirtualList,
} from './index';

describe('@robonen/vue reactivity stability & leak gates', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('useBreakpoints caches shortcut refs and stabilizes current() when reactive thresholds re-evaluate without changing active set', async () => {
    let width = 800;
    const listeners = new Set<{ media: string; matches: boolean; cbs: Set<(e: { matches: boolean }) => void> }>();
    const matchMedia = vi.fn((media: string) => {
      const min = Number(media.match(/min-width:\s*(\d+)/)?.[1] ?? 0);
      const entry = { media, matches: width >= min, cbs: new Set<(e: { matches: boolean }) => void>() };
      listeners.add(entry);
      return {
        get matches() { return entry.matches; },
        media,
        addEventListener: (_: string, cb: (e: { matches: boolean }) => void) => entry.cbs.add(cb),
        removeEventListener: (_: string, cb: (e: { matches: boolean }) => void) => entry.cbs.delete(cb),
      };
    });
    vi.stubGlobal('matchMedia', matchMedia);

    const lgThreshold = ref(1024);
    const scope = effectScope();
    let bp!: ReturnType<typeof useBreakpoints<'sm' | 'md' | 'lg'>>;
    let currentRef!: ReturnType<typeof bp.current>;

    scope.run(() => {
      bp = useBreakpoints({ sm: 640, md: 768, lg: lgThreshold });
      const first = bp.lg;
      const second = bp.lg;
      expect(first).toBe(second);
      // Only one matchMedia query for `lg`, not two.
      expect(matchMedia).toHaveBeenCalledTimes(1);
      currentRef = bp.current();
    });

    await nextTick();
    expect(currentRef.value).toEqual(['sm', 'md']);

    // Mutating the reactive `lg` threshold forces `useMediaQuery` and `current()` to
    // re-evaluate, yet active breakpoints stay `['sm', 'md']` -> exact `prev` ref & 0 triggers.
    await expectStableRefAsync(currentRef, async () => {
      lgThreshold.value = 1100;
      await nextTick();
    }, 'threshold move without crossing width');

    // Positive control: crossing `lg` notifies downstream and adds `'lg'`.
    await expectReactiveChangeAsync(currentRef, async () => {
      width = 1200;
      for (const entry of listeners) {
        const min = Number(entry.media.match(/min-width:\s*(\d+)/)?.[1] ?? 0);
        const next = width >= min;
        if (next !== entry.matches) {
          entry.matches = next;
          for (const cb of entry.cbs) cb({ matches: next });
        }
      }
      await nextTick();
    }, 'crossing lg threshold');

    expect(currentRef.value).toEqual(['sm', 'md', 'lg']);
    scope.stop();
  });

  it('useResizeObserver does not recreate observer when target getter returns identical elements', async () => {
    let ctorCalls = 0;
    let disconnectCalls = 0;
    class StubRO {
      constructor() { ctorCalls++; }
      observe() {}
      unobserve() {}
      disconnect() { disconnectCalls++; }
    }
    vi.stubGlobal('ResizeObserver', StubRO);

    const elA = document.createElement('div');
    const elB = document.createElement('div');
    const tick = ref(0);
    const scope = effectScope();

    scope.run(() => {
      useResizeObserver(() => {
        void tick.value;
        return [elA, elB];
      }, () => {});
    });

    await nextTick();
    expect(ctorCalls).toBe(1);
    expect(disconnectCalls).toBe(0);

    tick.value = 1;
    await nextTick();
    tick.value = 2;
    await nextTick();

    expect(ctorCalls).toBe(1);
    expect(disconnectCalls).toBe(0);
    scope.stop();
  });

  it('computedWithControl isolates undeclared deps and skips downstream triggers on equal results', () => {
    const source = ref(1.1);
    const unrelated = ref(100);
    const controlled = computedWithControl(source, () => Math.floor(source.value) + unrelated.value);

    // Reading `controlled` must NOT track `unrelated`.
    expectNoTrackLeak(() => controlled.value, unrelated, 'computedWithControl');

    // Mutating undeclared dependency causes 0 triggers.
    expectStableRef(controlled, () => {
      unrelated.value = 200;
    }, 'undeclared dep mutation');

    // Reset unrelated so next evaluation returns same value 101 -> 0 triggers.
    unrelated.value = 100;
    expectStableRef(controlled, () => {
      source.value = 1.9;
    }, 'same rounded result');

    // Positive control: changing rounded output triggers downstream.
    expectReactiveChange(controlled, () => {
      source.value = 2.1;
    }, 'rounded output changed');
    expect(controlled.value).toBe(102);
  });

  it('useForm + useField + useFieldArray preserve stability across unrelated updates', () => {
    let form!: ReturnType<typeof useForm<{ a: string; b: string; items: Array<{ label: string }> }>>;
    let fieldB!: ReturnType<typeof useField<string>>;
    let defBProps!: ReturnType<typeof form.defineField<'b'>>[1];
    let arr!: ReturnType<typeof useFieldArray<{ label: string }>>;

    mount(defineComponent({
      setup() {
        form = useForm({ initialValues: { a: 'x', b: 'y', items: [{ label: 'one' }, { label: 'two' }] } });
        fieldB = useField<string>('b', { form });
        defBProps = form.defineField('b')[1];
        arr = useFieldArray<{ label: string }>('items', { form });
        return () => h('div');
      },
    }));

    // Error on field A must not churn field B's attrs or defineField props.
    expectStableRef(fieldB.attrs, () => {
      form.setFieldError('a', 'Bad A');
    }, 'fieldB.attrs on field A error');

    expectStableRef(defBProps, () => {
      form.setFieldError('a', 'Bad A 2');
    }, 'defineField(b) props on field A error');

    // Repeating identical error on A preserves `form.errors` reference.
    expectStableRef(form.errors, () => {
      form.setFieldError('a', 'Bad A 2');
    }, 'identical error on A');

    // Updating an item in-place keeps `arr.fields` array reference intact.
    expectStableRef(arr.fields, () => {
      arr.update(1, { label: 'TWO' });
    }, 'in-place fieldArray update');
    expect(arr.fields.value[1]!.value.value).toEqual({ label: 'TWO' });
  });

  it('useVirtualList reuses unchanged row item/props/style objects across window shifts', () => {
    const items = shallowRef(Array.from({ length: 100 }, (_, i) => ({ id: i, text: `row-${i}` })));
    const scope = effectScope();
    let vl!: ReturnType<typeof useVirtualList<{ id: number; text: string }>>;

    scope.run(() => {
      vl = useVirtualList(items, {
        estimateSize: 40,
        overscan: 2,
        initialContainerSize: 200,
        getItemKey: item => item.id,
      });
    });

    const row3Before = vl.list.value.find(r => r.index === 3)!;
    expect(row3Before).toBeDefined();

    // Scroll by 1 row (40px) so row 3 remains in window.
    const container = document.createElement('div');
    Object.defineProperty(container, 'clientHeight', { value: 200, configurable: true });
    container.scrollTop = 40;
    vl.containerRef.value = container;
    container.dispatchEvent(new Event('scroll'));

    const row3After = vl.list.value.find(r => r.index === 3)!;
    expect(row3After).toBe(row3Before);
    expect(row3After.props).toBe(row3Before.props);
    expect(row3After.props.style).toBe(row3Before.props.style);

    scope.stop();
  });

  it('useForwardProps preserves reference when computed re-evaluates with identical forwarded props', async () => {
    let forwardedRef!: ReturnType<typeof useForwardProps<{ a?: number; b?: number }>>;
    const tick = ref(0);

    const Child = defineComponent({
      props: { a: Number, b: Number },
      setup(props) {
        // Simulates a reactive destructuring rest proxy that re-triggers on parent tick
        // while keeping the forwarded `{ a }` entries shallow-equal.
        const rest = {
          get a() {
            void tick.value;
            return props.a;
          },
          get b() {
            return props.b;
          },
        };
        forwardedRef = useForwardProps(rest);
        return () => h('div', forwardedRef.value.a);
      },
    });

    const a = ref(1);
    mount(defineComponent({
      setup() {
        return () => h(Child, { a: a.value });
      },
    }));

    expect(forwardedRef.value).toEqual({ a: 1 });

    // Forcing `useForwardProps` to re-evaluate with equal forwarded values keeps exact ref & 0 triggers.
    expectStableRef(forwardedRef, () => {
      tick.value++;
    }, 'useForwardProps re-eval with unchanged forwarded values');

    // Positive control: changing a forwarded prop triggers downstream.
    await expectReactiveChangeAsync(forwardedRef, async () => {
      a.value = 2;
      await nextTick();
    }, 'forwarded prop change');
    expect(forwardedRef.value).toEqual({ a: 2 });
  });

  it('useStateMachine does not invalidate can() on unhandled or guard-rejected events', () => {
    const machine = useStateMachine({
      initial: 'locked',
      context: { coins: 0 },
      states: {
        locked: {
          on: {
            PUSH: { target: 'open', guard: ctx => ctx.coins > 0 },
            COIN: { target: 'locked', action: (ctx) => { ctx.coins++; } },
          },
        },
        open: {},
      },
    });

    const canPush = computed(() => machine.can('PUSH'));
    expect(canPush.value).toBeFalsy();

    // Guard-rejected event: 0 triggers.
    expectStableRef(canPush, () => {
      machine.send('PUSH');
    }, 'guard-rejected event');

    // Context-mutating self-transition: flips to true.
    expectReactiveChange(canPush, () => {
      machine.send('COIN');
    }, 'context mutation unlocking guard');
    expect(canPush.value).toBeTruthy();

    // Transition to open, then unhandled event in open -> 0 triggers.
    machine.send('PUSH');
    expect(machine.state.value).toBe('open');
    expectStableRef(canPush, () => {
      machine.send('COIN');
    }, 'unhandled event in open');
  });

  it('useKeymap and useArray* obey derived-array stability & positive-change contracts', () => {
    const overrides = ref<Record<string, 'next' | 'prev'>>({ ArrowDown: 'next' });
    const { keymap, resolve } = useKeymap({ ArrowDown: 'next', ArrowUp: 'prev' }, overrides);

    expectStableRef(keymap, () => {
      overrides.value = { ArrowDown: 'next' };
    }, 'identical keymap override');
    expectReactiveChange(keymap, () => {
      overrides.value = { ArrowDown: 'prev' };
    }, 'changed keymap override');

    verifyDerivedArrayContract({
      name: 'useArrayFilter',
      initial: [1, 2, 3, 4],
      create: src => useArrayFilter(src, n => n % 2 === 0),
      reference: arr => arr.filter(n => n % 2 === 0),
      equivalentUpdate: [5, 2, 7, 4],
      changingUpdate: [2, 4, 6],
    });

    verifyDerivedArrayContract({
      name: 'useArrayMap',
      initial: [1, 2, 3, 4],
      create: src => useArrayMap(src, n => n % 2),
      reference: arr => arr.map(n => n % 2),
      equivalentUpdate: [5, 6, 7, 8],
      changingUpdate: [2, 2, 2, 2],
    });

    verifyDerivedArrayContract({
      name: 'useArrayUnique',
      initial: [1, 2, 3],
      create: src => useArrayUnique(src),
      reference: arr => [...new Set(arr)],
      equivalentUpdate: [1, 2, 3, 2],
      changingUpdate: [1, 2, 3, 4],
    });
    expect(resolve(new KeyboardEvent('keydown', { key: 'ArrowDown' }))).toBe('prev');
  });

  it('useResizeObserver, useMutationObserver & useIntersectionObserver satisfy formal async observer lifecycle contract', async () => {
    // 1. useResizeObserver
    let roActive = 0;
    let roEmit: (() => void) | null = null;
    class ContractRO {
      private count = 0;

      constructor(private cb: ResizeObserverCallback) {}

      observe() {
        this.count++;
        roActive++;
        roEmit = () => this.cb([], this as unknown as ResizeObserver);
      }

      unobserve() {
        if (this.count > 0) {
          this.count--;
          roActive--;
        }
      }

      disconnect() {
        roActive -= this.count;
        this.count = 0;
      }
    }
    vi.stubGlobal('ResizeObserver', ContractRO);

    await verifyObserverContractAsync({
      name: 'useResizeObserver',
      create: (target, onEntry) => useResizeObserver(target, () => onEntry()),
      activeCount: () => roActive,
      emit: () => roEmit?.(),
    });

    // 2. useMutationObserver
    let moActive = 0;
    let moEmit: (() => void) | null = null;
    class ContractMO {
      private count = 0;

      constructor(private cb: MutationCallback) {}

      observe() {
        this.count++;
        moActive++;
        moEmit = () => this.cb([], this as unknown as MutationObserver);
      }

      disconnect() {
        moActive -= this.count;
        this.count = 0;
      }

      takeRecords() { return []; }
    }
    vi.stubGlobal('MutationObserver', ContractMO);

    await verifyObserverContractAsync({
      name: 'useMutationObserver',
      create: (target, onEntry) => useMutationObserver(target, () => onEntry(), { attributes: true }),
      activeCount: () => moActive,
      emit: () => moEmit?.(),
    });

    // 3. useIntersectionObserver
    let ioActive = 0;
    let ioEmit: (() => void) | null = null;
    class ContractIO {
      private count = 0;

      constructor(private cb: IntersectionObserverCallback) {}

      observe() {
        this.count++;
        ioActive++;
        ioEmit = () => this.cb([], this as unknown as IntersectionObserver);
      }

      unobserve() {
        if (this.count > 0) {
          this.count--;
          ioActive--;
        }
      }

      disconnect() {
        ioActive -= this.count;
        this.count = 0;
      }

      takeRecords() { return []; }
    }
    vi.stubGlobal('IntersectionObserver', ContractIO);

    await verifyObserverContractAsync({
      name: 'useIntersectionObserver',
      create: (target, onEntry) => useIntersectionObserver(target, () => onEntry()),
      activeCount: () => ioActive,
      emit: () => ioEmit?.(),
    });

    expect(roActive + moActive + ioActive).toBe(0);
  });

  it('useVirtualList Fenwick-tree layout matches O(N) linear prefix-sum oracle under differential verification', async () => {
    const N = 60;
    const GAP = 6;
    const VIEWPORT = 180;
    const OVERSCAN = 2;
    const sizesInit = Array.from({ length: N }, (_, i) => 24 + ((i * 17) % 40));

    interface LeftState {
      scope: ReturnType<typeof effectScope>;
      sizes: number[];
      container: HTMLDivElement;
      vl: ReturnType<typeof useVirtualList<{ id: number }>>;
    }
    interface RightOracle {
      sizes: number[];
      scrollTop: number;
    }

    const report = await verifyDifferential<LeftState, RightOracle>({
      name: 'useVirtualList-vs-linear-oracle',
      setupLeft() {
        const sizes = [...sizesInit];
        const data = shallowRef(Array.from({ length: N }, (_, i) => ({ id: i })));
        const container = document.createElement('div');
        Object.defineProperty(container, 'clientHeight', { value: VIEWPORT, configurable: true });
        container.scrollTop = 0;

        const scope = effectScope();
        const vl = scope.run(() => useVirtualList(data, {
          estimateSize: (_item, idx) => sizes[idx]!,
          gap: GAP,
          overscan: OVERSCAN,
          initialContainerSize: VIEWPORT,
          getItemKey: it => it.id,
        }))!;
        vl.containerRef.value = container;
        return { scope, sizes, container, vl };
      },
      setupRight: () => ({ sizes: [...sizesInit], scrollTop: 0 }),
      teardownLeft: l => l.scope.stop(),
      equivalent(left, right) {
        // Linear O(N) prefix-sum oracle:
        const starts: number[] = [];
        let cursor = 0;
        for (let i = 0; i < right.sizes.length; i++) {
          starts.push(cursor);
          cursor += right.sizes[i]! + (i < right.sizes.length - 1 ? GAP : 0);
        }
        const expectedTotal = cursor;
        if (left.vl.totalSize.value !== expectedTotal)
          return `totalSize mismatch: fenwick=${left.vl.totalSize.value}, oracle=${expectedTotal}`;

        for (const row of left.vl.list.value) {
          const expStart = starts[row.index]!;
          const expSize = right.sizes[row.index]!;
          if (row.start !== expStart || row.size !== expSize || row.end !== expStart + expSize)
            return `row[${row.index}] geometry mismatch: got [${row.start}, ${row.end}] (${row.size}), expected [${expStart}, ${expStart + expSize}] (${expSize})`;
        }
        return true;
      },
      transitions: [
        {
          name: 'scrollToOffset',
          params: () => [0, 120, 480, 1100, 1800] as const,
          runLeft(l, ctx) {
            l.container.scrollTop = ctx.param;
            l.container.dispatchEvent(new Event('scroll'));
          },
          runRight(r, ctx) {
            r.scrollTop = ctx.param;
          },
        },
        {
          name: 'mutateEstimateAndRebuild',
          runLeft(l, ctx) {
            const idx = ctx.rng.int(0, N - 1);
            const nextSize = ctx.rng.int(18, 96);
            ctx.note(`row[${idx}]=${nextSize}px`);
            l.sizes[idx] = nextSize;
            l.vl.updateLayout();
          },
          runRight(r, ctx) {
            const idx = ctx.rng.int(0, N - 1);
            const nextSize = ctx.rng.int(18, 96);
            r.sizes[idx] = nextSize;
          },
        },
      ],
    }, { seeds: 6, steps: 25 });

    expect(report.totalSteps).toBe(150);
  });

  it('useEventListener, useIntervalFn & useTimeoutFn leave zero leaked global listeners or timers on scope disposal', async () => {
    let disposedScopes = 0;
    await expectZeroListenerLeak(() => {
      const scope = effectScope();
      scope.run(() => {
        useEventListener(globalThis, 'resize', () => {});
        useEventListener(document, 'keydown', () => {}, { capture: true });
      });
      scope.stop();
      disposedScopes++;
    }, 'useEventListener scope.stop()');

    await expectZeroTimerLeak(() => {
      const scope = effectScope();
      scope.run(() => {
        useIntervalFn(() => {}, 5000);
        useTimeoutFn(() => {}, 5000);
      });
      scope.stop();
      disposedScopes++;
    }, 'useIntervalFn + useTimeoutFn scope.stop()');

    expect(disposedScopes).toBe(2);
  });
});
