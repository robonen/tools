<!-- title: Reactivity budgets & leaks -->
<!-- order: 3 -->
<script setup lang="ts">
import { computed, ref } from 'vue';
import type { FanoutResult } from '../src';
import { measureFanout } from '../src';

const ITEM_COUNT = 8;
const activeIndex = ref(0);
const strategy = ref<'localized' | 'naive'>('localized');

// Strategy A (O(1) localized): each item owns a boolean computed returning a primitive.
// Under Vue 3.6 alien-signals, 6 of 8 items evaluate to false -> false and never wake subscribers.
const localizedSources = Array.from({ length: ITEM_COUNT }, (_, idx) =>
  computed(() => activeIndex.value === idx));

// Strategy B (O(N) naive): a single list computed allocates fresh wrapper objects on every change,
// causing every per-item slice to fail Object.is and wake all 8 subscribers!
const naiveList = computed(() =>
  Array.from({ length: ITEM_COUNT }, (_, idx) => ({
    idx,
    active: activeIndex.value === idx,
  })));
const naiveSources = Array.from({ length: ITEM_COUNT }, (_, idx) =>
  computed(() => naiveList.value[idx]!));

const lastFanout = ref<FanoutResult>({
  changedCount: 0,
  changedIndices: [],
  triggeredIndices: [],
  downstreamTriggers: 0,
});

function selectNode(nextIdx: number) {
  if (nextIdx === activeIndex.value)
    return;
  const sources = strategy.value === 'localized' ? localizedSources : naiveSources;
  lastFanout.value = measureFanout(sources, () => {
    activeIndex.value = nextIdx;
  });
}

// Seed an initial measurement so the readout is populated on load
selectNode(2);

const stabilityCode = `import { computed, ref } from 'vue';
import {
  expectNonInterference,
  expectReactiveChange,
  expectStableRef,
} from '@robonen/vue-verify';

const filter = ref('active');
const unrelatedHover = ref<string | null>(null);
const rows = ref([
  { id: 1, status: 'active' },
  { id: 2, status: 'archived' },
]);

// Vue 3.5+ computed(prev): preserve previous array reference when elements match!
const visibleIds = computed<readonly number[]>((prev) => {
  const next = rows.value.filter(r => r.status === filter.value).map(r => r.id);
  if (prev && prev.length === next.length && prev.every((id, i) => id === next[i]))
    return prev;
  return next;
});

// 1. Mutating an archived row's metadata keeps visibleIds Object.is-identical (0 triggers)
expectStableRef(visibleIds, () => {
  rows.value = [{ id: 1, status: 'active' }, { id: 2, status: 'archived' }];
});

// 2. Unrelated state never wakes visibleIds subscribers
expectNonInterference(visibleIds, () => {
  unrelatedHover.value = 'row-1';
});

// 3. Positive control: changing the filter DOES notify downstream (>= 1 trigger)
expectReactiveChange(visibleIds, () => {
  filter.value = 'archived';
});`;

const fanoutCode = `import { expectFanoutBudget, verifyMachine } from '@robonen/vue-verify';

// Standalone assertion: selecting a new tab in a 50-tab strip may only wake <= 2 items
// (the tab losing selection and the tab gaining selection — never all 50!).
expectFanoutBudget(
  tabSelectedComputeds,
  () => { activeTab.value = 'tab-42'; },
  2,
  'single-tab switch is O(1)',
);

// Or enforce O(k) locality across EVERY step of a state machine automatically:
await verifyMachine({
  name: 'virtual-listbox',
  setup: () => createListbox(100),
  defaultFanout: {
    sources: s => s.optionActiveRefs,
    maxChanged: 2,
  },
  invariants: [/* ... */],
  transitions: [
    { name: 'arrow-down', run: s => s.moveNext() },
    // Bulk action legitimately touches N items — opt out with fanout: false
    { name: 'select-all', fanout: false, run: s => s.selectAll() },
  ],
});`;

const leakCode = `import {
  expectComputeBudget,
  expectNoTrackLeak,
  expectZeroListenerLeak,
  expectZeroTimerLeak,
  instrumentComputed,
} from '@robonen/vue-verify';

// 1. Count actual computed getter evaluations (not just downstream wakeups!)
const tracked = instrumentComputed((prev) => computeVisibleSlice(prev));
expectComputeBudget(tracked, () => { unrelatedRef.value++; }, 0, 'zero recomputations');

// 2. Sentinel-guarded tracking isolation (proves outer effect is live, yet forbiddenTarget is untracked)
expectNoTrackLeak(
  () => controlledTotal.peek(),
  untrackedTaxRef,
  'peek() must not leak tracking into outer computed',
);

// 3. Prove 0 leaked EventTarget listeners (handles AbortController.abort(), { once: true }, & capture)
//    AND 0 leaked setTimeout / setInterval / requestAnimationFrame handles on unmount:
await expectZeroTimerLeak(async () => {
  await expectZeroListenerLeak(async () => {
    const dialog = mountDialog();
    await dialog.open();
    await dialog.pressEscape();
    dialog.unmount();
  }, 'Dialog global keydown/pointerdown cleanup');
}, 'Dialog transition & focus timers');`;
</script>

<template>
  <div class="docs-section">
    <div class="prose-docs">
      <h1>Reactivity budgets &amp; leaks</h1>
      <p class="text-lg text-fg-muted">
        Turn <code>O(1)</code> reactivity locality, <code>Object.is</code> reference stability,
        tracking isolation, and zero listener leaks into enforceable CI invariants.
      </p>
      <p>
        Correctness alone is not enough for low-level primitives: a 200-item tree or virtual
        carousel that wakes all <code>N</code> rows whenever focus moves one step wastes CPU under
        both VDOM and Vue 3.6 Vapor. <code>@robonen/vue-verify</code> directly measures
        <code>alien-signals</code> subscriber notifications so accidental <code>O(N)</code> cascades
        fail tests immediately.
      </p>
    </div>

    <!-- Live Fanout Workbench -->
    <div class="prose-docs">
      <h2>Live <code>measureFanout</code> analyzer</h2>
      <p>
        Click any node in the 8-item strip below and switch between <strong>Localized
          <code>O(1)</code></strong> and <strong>Naive <code>O(N)</code></strong> selection to watch
        the real <NuxtLink to="/verify/measure-fanout"><code>measureFanout</code></NuxtLink> probe
        report which item indices woke downstream effects:
      </p>
    </div>

    <div class="demo-card flex flex-col gap-4 p-4 sm:p-5">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <span class="demo-label">8-item reactive collection</span>
        <div class="inline-flex rounded-lg border border-border bg-bg-inset p-0.5 font-mono text-xs">
          <button
            type="button"
            class="cursor-pointer rounded-md px-2.5 py-1 transition"
            :class="strategy === 'localized' ? 'bg-bg-elevated font-semibold text-fg shadow-2xs' : 'text-fg-muted hover:text-fg'"
            @click="strategy = 'localized'; selectNode((activeIndex + 1) % ITEM_COUNT)"
          >
            Localized O(1)
          </button>
          <button
            type="button"
            class="cursor-pointer rounded-md px-2.5 py-1 transition"
            :class="strategy === 'naive' ? 'bg-bg-elevated font-semibold text-fg shadow-2xs' : 'text-fg-muted hover:text-fg'"
            @click="strategy = 'naive'; selectNode((activeIndex + 1) % ITEM_COUNT)"
          >
            Naive O(N) objects
          </button>
        </div>
      </div>

      <div class="grid grid-cols-4 gap-2 sm:grid-cols-8">
        <button
          v-for="idx in ITEM_COUNT"
          :key="idx - 1"
          type="button"
          class="relative flex cursor-pointer flex-col items-center gap-1 rounded-lg border py-2.5 font-mono text-xs transition"
          :class="[
            activeIndex === idx - 1
              ? 'border-transparent bg-accent font-bold text-accent-fg'
              : lastFanout.triggeredIndices.includes(idx - 1)
                ? 'border-amber-500/40 bg-amber-500/10 text-fg'
                : 'border-border bg-bg-inset text-fg-muted hover:border-border-strong',
          ]"
          @click="selectNode(idx - 1)"
        >
          <span>#{{ idx - 1 }}</span>
          <span class="text-[10px] opacity-80">
            {{ lastFanout.triggeredIndices.includes(idx - 1) ? 'woke' : 'idle' }}
          </span>
        </button>
      </div>

      <div class="grid grid-cols-1 gap-2 sm:grid-cols-3 font-mono text-xs">
        <div class="rounded-lg border border-border bg-bg-inset p-3">
          <div class="text-[10px] uppercase text-fg-subtle">Triggered items</div>
          <div
            class="mt-0.5 text-lg font-bold tabular-nums"
            :class="lastFanout.triggeredIndices.length <= 2 ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'"
          >
            {{ lastFanout.triggeredIndices.length }} / {{ ITEM_COUNT }}
          </div>
        </div>
        <div class="rounded-lg border border-border bg-bg-inset p-3">
          <div class="text-[10px] uppercase text-fg-subtle">Triggered indices</div>
          <div class="mt-1 truncate text-sm font-semibold text-fg">
            [{{ lastFanout.triggeredIndices.join(', ') }}]
          </div>
        </div>
        <div class="rounded-lg border border-border bg-bg-inset p-3">
          <div class="text-[10px] uppercase text-fg-subtle">Budget (maxChanged: 2)</div>
          <div
            class="mt-1 text-sm font-semibold"
            :class="lastFanout.triggeredIndices.length <= 2 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'"
          >
            {{ lastFanout.triggeredIndices.length <= 2 ? '✓ PASS (O(1))' : '✗ EXCEEDED (O(N))' }}
          </div>
        </div>
      </div>
    </div>

    <!-- Reference stability & computed(prev) -->
    <div class="prose-docs">
      <h2>Reference stability &amp; positive controls</h2>
      <p>
        Vue 3.5+ passes the previous cached value into <code>computed((prev) =&gt; ...)</code>.
        Returning <code>prev</code> when derived contents haven't structurally changed prevents
        downstream watchers and Vapor <code>RenderEffect</code>s from re-running. Always pair
        <NuxtLink to="/verify/expect-stable-ref"><code>expectStableRef</code></NuxtLink> with its
        positive-control twin
        <NuxtLink to="/verify/expect-reactive-change"><code>expectReactiveChange</code></NuxtLink>
        so a dead/disconnected computed can never masquerade as "stable":
      </p>
    </div>
    <DocsCode :code="stabilityCode" lang="ts" />

    <!-- Collection fanout budgets -->
    <div class="prose-docs">
      <h2>Collection fanout budgets (<code>O(k)</code> locality)</h2>
      <p>
        Use <NuxtLink to="/verify/expect-fanout-budget"><code>expectFanoutBudget</code></NuxtLink>
        for standalone checks, or attach <code>defaultFanout</code> to a
        <code>MachineSpec</code> to verify locality
        on every random walk step. Individual bulk transitions (such as <code>selectAll</code> or
        <code>reset</code>) can override their budget or opt out with <code>fanout: false</code>:
      </p>
    </div>
    <DocsCode :code="fanoutCode" lang="ts" />

    <!-- Tracking leaks & Global listener balance -->
    <div class="prose-docs">
      <h2>Computed getter budgets, tracking isolation &amp; leak gates</h2>
      <ul>
        <li>
          <NuxtLink to="/verify/instrument-computed"><code>instrumentComputed</code></NuxtLink> &amp;
          <NuxtLink to="/verify/expect-compute-budget"><code>expectComputeBudget</code></NuxtLink>
          — count actual getter evaluations separately from downstream subscriber wakeups (which
          <code>computed(prev)</code> suppresses when returning <code>prev</code>), and use
          <code>measureReactivityAsync</code> / <code>measureFanoutAsync</code> when verifying
          <code>flush: 'pre' | 'post'</code> pipelines.
        </li>
        <li>
          <NuxtLink to="/verify/expect-no-track-leak"><code>expectNoTrackLeak(readIsolated, forbiddenTarget)</code></NuxtLink>
          — pairs <code>readIsolated()</code> with an internal positive-control sentinel ref inside
          a live probe <code>computed</code> so a dead probe can never pass vacuously, failing if
          mutating <code>forbiddenTarget</code> invalidates the outer computation.
        </li>
        <li>
          <NuxtLink to="/verify/expect-zero-listener-leak"><code>expectZeroListenerLeak(run, label?, extraTargets?)</code></NuxtLink>
          — tracks listener identity across <code>globalThis</code>, <code>document</code>,
          <code>document.body</code>, and custom targets, accurately accounting for
          <code>{ signal: AbortSignal }</code> (including pre-aborted signals) and
          <code>{ once: true }</code> auto-removal upon dispatch.
        </li>
        <li>
          <NuxtLink to="/verify/expect-zero-timer-leak"><code>expectZeroTimerLeak(run, label?)</code></NuxtLink>
          — tracks pending <code>setTimeout</code>, <code>setInterval</code>, and
          <code>requestAnimationFrame</code> handles and fails with <code>TIMER_LEAK</code> if
          autoplay, debounce, or polling composables leave active timers behind after unmount.
        </li>
      </ul>
    </div>
    <DocsCode :code="leakCode" lang="ts" />
  </div>
</template>
