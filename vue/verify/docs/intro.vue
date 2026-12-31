<script setup lang="ts">
import { computed, ref } from 'vue';
import type { RovingItemSnapshot } from '../src';
import { rovingTabstopLaw } from '../src';

interface EditableItem {
  id: string;
  tabIndex: number;
  disabled: boolean;
}

const items = ref<EditableItem[]>([
  { id: 'tab-overview', tabIndex: 0, disabled: false },
  { id: 'tab-metrics', tabIndex: -1, disabled: false },
  { id: 'tab-billing', tabIndex: -1, disabled: true },
]);

const law = rovingTabstopLaw<readonly RovingItemSnapshot[]>({
  items: state => state,
  exactOne: true,
});

const verdict = computed(() => law.check(items.value));
const passed = computed(() => verdict.value === true);

function cycleTabIndex(item: EditableItem) {
  item.tabIndex = item.tabIndex === 0 ? -1 : 0;
}

function toggleDisabled(item: EditableItem) {
  item.disabled = !item.disabled;
}

function applyScenario(kind: 'valid' | 'double' | 'disabled-zero' | 'none') {
  if (kind === 'valid') {
    items.value = [
      { id: 'tab-overview', tabIndex: 0, disabled: false },
      { id: 'tab-metrics', tabIndex: -1, disabled: false },
      { id: 'tab-billing', tabIndex: -1, disabled: true },
    ];
  }
  else if (kind === 'double') {
    items.value = [
      { id: 'tab-overview', tabIndex: 0, disabled: false },
      { id: 'tab-metrics', tabIndex: 0, disabled: false },
      { id: 'tab-billing', tabIndex: -1, disabled: false },
    ];
  }
  else if (kind === 'disabled-zero') {
    items.value = [
      { id: 'tab-overview', tabIndex: -1, disabled: false },
      { id: 'tab-metrics', tabIndex: -1, disabled: false },
      { id: 'tab-billing', tabIndex: 0, disabled: true },
    ];
  }
  else {
    items.value = [
      { id: 'tab-overview', tabIndex: -1, disabled: false },
      { id: 'tab-metrics', tabIndex: -1, disabled: false },
      { id: 'tab-billing', tabIndex: -1, disabled: false },
    ];
  }
}

const installCode = `pnpm add -D @robonen/vue-verify`;

const usageCode = `import {
  expectZeroListenerLeak,
  extractDomItems,
  rovingTabstopLaw,
  selectionCardinalityLaw,
  verifyMachine,
} from '@robonen/vue-verify';

await expectZeroListenerLeak(async () => {
  const report = await verifyMachine(
    {
      name: 'tabs-composite',
      setup: () => mountTabs(['overview', 'metrics', 'billing']),
      teardown: s => s.unmount(),
      invariants: [
        rovingTabstopLaw({
          items: s => extractDomItems(s.el, '[role="tab"]'),
          activeId: s => s.focusedId.value,
        }),
        selectionCardinalityLaw({
          mode: 'single-required',
          items: s => extractDomItems(s.el, '[role="tab"]'),
          value: s => s.model.value,
        }),
      ],
      defaultFanout: {
        sources: s => s.itemSelectedRefs,
        maxChanged: 2, // at most old + new tab wake up
      },
      transitions: [
        { name: 'arrow-right', run: s => s.press('ArrowRight') },
        { name: 'arrow-left', run: s => s.press('ArrowLeft') },
        { name: 'home', run: s => s.press('Home') },
        { name: 'end', run: s => s.press('End') },
      ],
    },
    { seeds: 8, steps: 40 },
  );

  expect(report.totalSteps).toBe(320);
});`;

const guides = [
  {
    to: '/verify/state-machines',
    title: 'State machines, shrinking & oracles',
    desc: 'Multi-seed PRNG walks (verifyMachine), parameterized exhaustive BFS (exploreMachine), 3-phase shrinking, and lockstep differential oracles (verifyDifferential).',
  },
  {
    to: '/verify/aria-laws',
    title: 'WAI-ARIA formal laws',
    desc: 'Seven invariants for roving tabindex, strict ARIA/data-state selection coherence, disclosure, Teleport IDREF graphs, tree hierarchy, focus containment, and ranges.',
  },
  {
    to: '/verify/reactivity-and-leaks',
    title: 'Reactivity, compute & leak budgets',
    desc: 'Enforce Object.is stability, computed getter evaluation budgets, O(k) alien-signals fanout, AbortSignal/once listener balance, and zero timer leaks.',
  },
  {
    to: '/verify/composable-contracts',
    title: 'Composable & Vapor contracts',
    desc: 'Run DOM-free composables in Node, prove async observer isActive/stop/resume lifecycles, and share verification specs across VDOM and Vapor.',
  },
] as const;
</script>

<template>
  <div class="docs-section">
    <div class="prose-docs">
      <h1>@robonen/vue-verify</h1>
      <p class="text-lg text-fg-muted">
        Model-based state-machine verification, WAI-ARIA formal laws, <code>alien-signals</code>
        reactivity fanout budgets, and global listener-leak detection for Vue 3 &amp; Vapor.
      </p>
      <p>
        Hand-written unit tests check isolated happy paths; <code>@robonen/vue-verify</code>
        explores hundreds of transition sequences across deterministic PRNG seeds (or exhaustive
        bounded BFS), asserting that formal ARIA laws, reactive trigger budgets, and global
        <code>EventTarget</code> listener balances hold after every single transition.
      </p>
    </div>

    <!-- Guides Grid -->
    <div class="prose-docs">
      <h2>Guides</h2>
      <p>
        Start with the four core guides below — each includes live interactive verification
        workbenches running in your browser:
      </p>
    </div>

    <div class="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
      <NuxtLink
        v-for="guide in guides"
        :key="guide.to"
        :to="guide.to"
        class="interactive-card group flex flex-col justify-between gap-2 rounded-xl border border-border bg-bg-elevated p-5"
      >
        <div>
          <div class="flex items-center justify-between gap-2">
            <h3 class="text-sm font-semibold text-fg">
              {{ guide.title }}
            </h3>
            <span class="font-mono text-xs text-fg-subtle transition-transform group-hover:translate-x-0.5 group-hover:text-fg" aria-hidden="true">→</span>
          </div>
          <p class="mt-1.5 text-sm leading-relaxed text-fg-muted">
            {{ guide.desc }}
          </p>
        </div>
      </NuxtLink>
    </div>

    <!-- Live interactive law playground -->
    <div class="prose-docs">
      <h2>Live law evaluator</h2>
      <p>
        Mutate the roving items below or inject a violation preset to watch the real
        <code>rovingTabstopLaw</code> evaluate the snapshot in real time:
      </p>
    </div>

    <div class="demo-card flex flex-col gap-4 p-4 sm:p-5">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <span class="demo-label">rovingTabstopLaw({ exactOne: true })</span>
        <span
          class="inline-flex items-center gap-1.5 rounded-md border px-2.5 py-0.5 font-mono text-xs font-medium"
          :class="passed
            ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
            : 'border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400'"
        >
          <span class="size-1.5 rounded-full" :class="passed ? 'bg-emerald-500' : 'bg-red-500'" />
          {{ passed ? 'INVARIANT PASS' : 'VIOLATION' }}
        </span>
      </div>

      <div class="flex flex-wrap gap-1.5">
        <button type="button" class="demo-btn text-xs" @click="applyScenario('valid')">
          Valid roving
        </button>
        <button type="button" class="demo-btn text-xs" @click="applyScenario('double')">
          Inject 2× tabIndex=0
        </button>
        <button type="button" class="demo-btn text-xs" @click="applyScenario('disabled-zero')">
          Disabled holds tabIndex=0
        </button>
        <button type="button" class="demo-btn text-xs" @click="applyScenario('none')">
          0 tabstops
        </button>
      </div>

      <div class="divide-y divide-border rounded-lg border border-border bg-bg-inset">
        <div
          v-for="item in items"
          :key="item.id"
          class="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 font-mono text-xs"
        >
          <span class="font-medium text-fg">{{ item.id }}</span>
          <div class="flex items-center gap-2">
            <button
              type="button"
              class="cursor-pointer rounded-md border px-2 py-1 transition"
              :class="item.tabIndex === 0
                ? 'border-transparent bg-accent text-accent-fg'
                : 'border-border bg-bg-elevated text-fg-muted hover:border-border-strong'"
              @click="cycleTabIndex(item)"
            >
              tabIndex={{ item.tabIndex }}
            </button>
            <button
              type="button"
              class="cursor-pointer rounded-md border px-2 py-1 transition"
              :class="item.disabled
                ? 'border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400'
                : 'border-border bg-bg-elevated text-fg-muted hover:border-border-strong'"
              @click="toggleDisabled(item)"
            >
              {{ item.disabled ? 'disabled' : 'enabled' }}
            </button>
          </div>
        </div>
      </div>

      <div
        class="rounded-lg border px-3 py-2.5 font-mono text-xs"
        :class="passed
          ? 'border-border bg-bg-inset text-fg-muted'
          : 'border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300'"
      >
        {{ passed ? '✓ Strictly 1 enabled item owns tabIndex=0; all peers hold tabIndex=-1.' : `✗ ${verdict}` }}
      </div>
    </div>

    <!-- Install -->
    <div class="prose-docs">
      <h2>Install</h2>
    </div>
    <DocsCode :code="installCode" lang="bash" />

    <!-- Quick start -->
    <div class="prose-docs">
      <h2>Quick start</h2>
      <p>
        Combine <code>verifyMachine</code>, formal ARIA laws, per-transition
        <code>defaultFanout</code> budgets, and <code>expectZeroListenerLeak</code> inside any
        Vitest suite:
      </p>
    </div>
    <DocsCode :code="usageCode" lang="ts" />

    <!-- Key APIs -->
    <div class="rounded-xl border border-border bg-bg-elevated p-5">
      <h2 class="mb-2 text-base font-semibold text-fg">Key APIs</h2>
      <p class="mb-3 text-sm text-fg-muted">
        Jump directly to an API entry in the reference below:
      </p>
      <ul class="m-0 flex list-none flex-wrap gap-2 p-0">
        <li>
          <NuxtLink to="/verify/verify-machine" class="demo-btn font-mono text-xs">
            verifyMachine
          </NuxtLink>
        </li>
        <li>
          <NuxtLink to="/verify/explore-machine" class="demo-btn font-mono text-xs">
            exploreMachine
          </NuxtLink>
        </li>
        <li>
          <NuxtLink to="/verify/verify-differential" class="demo-btn font-mono text-xs">
            verifyDifferential
          </NuxtLink>
        </li>
        <li>
          <NuxtLink to="/verify/roving-tabstop-law" class="demo-btn font-mono text-xs">
            rovingTabstopLaw
          </NuxtLink>
        </li>
        <li>
          <NuxtLink to="/verify/tree-hierarchy-law" class="demo-btn font-mono text-xs">
            treeHierarchyLaw
          </NuxtLink>
        </li>
        <li>
          <NuxtLink to="/verify/focus-containment-law" class="demo-btn font-mono text-xs">
            focusContainmentLaw
          </NuxtLink>
        </li>
        <li>
          <NuxtLink to="/verify/measure-fanout" class="demo-btn font-mono text-xs">
            measureFanout
          </NuxtLink>
        </li>
        <li>
          <NuxtLink to="/verify/expect-compute-budget" class="demo-btn font-mono text-xs">
            expectComputeBudget
          </NuxtLink>
        </li>
        <li>
          <NuxtLink to="/verify/expect-zero-listener-leak" class="demo-btn font-mono text-xs">
            expectZeroListenerLeak
          </NuxtLink>
        </li>
        <li>
          <NuxtLink to="/verify/expect-zero-timer-leak" class="demo-btn font-mono text-xs">
            expectZeroTimerLeak
          </NuxtLink>
        </li>
      </ul>
    </div>
  </div>
</template>
