<!-- title: Composable & Vapor contracts -->
<!-- order: 4 -->
<script setup lang="ts">
import { computed, ref } from 'vue';
import { measureReactivity } from '../src';

const sourceInput = ref([1, 2, 2, 3]);
const usePrevGuard = ref(true);

const uniqueDerived = computed<readonly number[]>((prev) => {
  const next = [...new Set(sourceInput.value)];
  if (
    usePrevGuard.value
    && prev
    && prev.length === next.length
    && prev.every((v, i) => Object.is(v, next[i]))
  ) {
    return prev;
  }
  return next;
});

const lastProbe = ref(
  measureReactivity(uniqueDerived, () => {
    sourceInput.value = [1, 2, 2, 3, 3];
  }),
);

function runEquivalentMutation() {
  // Appending another duplicate `2` or `3` produces the exact same unique set `[1, 2, 3]`
  lastProbe.value = measureReactivity(uniqueDerived, () => {
    sourceInput.value = [...sourceInput.value, 2];
  });
}

function runChangingMutation() {
  const nextVal = Math.max(...sourceInput.value) + 1;
  lastProbe.value = measureReactivity(uniqueDerived, () => {
    sourceInput.value = [...sourceInput.value, nextVal];
  });
}

function resetArray() {
  sourceInput.value = [1, 2, 2, 3];
  lastProbe.value = measureReactivity(uniqueDerived, () => {
    sourceInput.value = [1, 2, 2, 3];
  });
}

const runComposableCode = `import { inject, onUnmounted, provide, useId } from 'vue';
import { runComposable } from '@robonen/vue-verify';

// Runs inside a real Vue custom-renderer component instance in pure Node —
// no jsdom / happy-dom needed! Lifecycle hooks, provide/inject, and useId() all work.
const { result, stop } = runComposable(() => {
  const id = useId();
  provide('theme', 'carbon');
  let cleanedUp = false;
  onUnmounted(() => { cleanedUp = true; });
  return { id, theme: inject('theme'), isCleaned: () => cleanedUp };
});

expect(result.id).toBeTruthy();
expect(result.theme).toBe('carbon');

stop(); // unmounts the host app and triggers onUnmounted + onScopeDispose
expect(result.isCleaned()).toBe(true);`;

const observerContractCode = `import { verifyObserverContractAsync } from '@robonen/vue-verify';
import { useResizeObserver } from './index';

// Proves all 7 lifecycle & pause/resume laws (supports both sync and flush: 'pre' watchers):
// 1. isSupported === true & isActive === true on attach
// 2. Attaches to initial target & fires callback on emit()
// 3. Swapping targetRef.value disconnects old target & connects new one (activeCount === 1)
// 4. Setting targetRef.value = null disconnects cleanly (activeCount === 0)
// 5. pause() -> activeCount === 0 & isActive === false; resume() -> re-observes target
// 6. stop() disconnects permanently (isActive === false, subsequent resume() & target swaps ignored)
// 7. Disposing parent effectScope auto-disconnects (activeCount === 0)
await verifyObserverContractAsync({
  name: 'useResizeObserver',
  create: (target, onEntry) => useResizeObserver(target, () => onEntry()),
  activeCount: () => MockResizeObserver.activeTargets.size,
  emit: () => MockResizeObserver.triggerAll(),
});`;

const derivedArrayCode = `import { verifyDerivedArrayContract } from '@robonen/vue-verify';
import { useArrayUnique } from './index';

verifyDerivedArrayContract({
  name: 'useArrayUnique',
  initial: [1, 2, 2, 3],
  create: source => useArrayUnique(source),
  reference: input => [...new Set(input)],
  equivalentUpdate: [1, 2, 3, 3, 2], // same unique output -> must keep Object.is identity & 0 triggers!
  changingUpdate: [1, 2, 3, 4],      // new unique output -> must notify downstream & match oracle
});`;

const vaporParityCode = `import {
  exploreMachine,
  extractDomAriaGraph,
  extractDomItems,
  rovingTabstopLaw,
  selectionCardinalityLaw,
} from '@robonen/vue-verify';
import { TabsList, TabsRoot, TabsTrigger } from '@robonen/primitives';
import {
  TabsList as VaporTabsList,
  TabsRoot as VaporTabsRoot,
  TabsTrigger as VaporTabsTrigger,
} from '@robonen/primitives/vapor';

function buildTabsParitySpec(mode: 'vdom' | 'vapor', impl: typeof components) {
  return {
    name: \`tabs-\${mode}\`,
    setup: () => mountTabsWith(impl),
    teardown: s => s.unmount(),
    stateKey: s => \`\${s.value.value}|\${s.focusedId()}\`,
    invariants: [
      rovingTabstopLaw({ items: s => extractDomItems(s.el, '[role="tab"]') }),
      selectionCardinalityLaw({
        mode: 'single-required',
        items: s => extractDomItems(s.el, '[role="tab"]'),
        value: s => s.value.value,
      }),
    ],
    transitions: [
      { name: 'right', run: s => s.key('ArrowRight') },
      { name: 'left', run: s => s.key('ArrowLeft') },
      { name: 'select-focused', run: s => s.key('Enter') },
    ],
  };
}

// Identical formal specification proves 1:1 behavioral & ARIA parity across both compilers:
it.each([
  ['vdom', { TabsRoot, TabsList, TabsTrigger }],
  ['vapor', { TabsRoot: VaporTabsRoot, TabsList: VaporTabsList, TabsTrigger: VaporTabsTrigger }],
] as const)('passes formal specification in %s mode', async (mode, impl) => {
  await exploreMachine(buildTabsParitySpec(mode, impl), { maxDepth: 5 });
});`;
</script>

<template>
  <div class="docs-section">
    <div class="prose-docs">
      <h1>Composable &amp; Vapor contracts</h1>
      <p class="text-lg text-fg-muted">
        Reusable contract suites for headless composables, DOM-free Node execution, and 1:1
        specification parity across VDOM and Vue 3.6 Vapor.
      </p>
      <p>
        Across a 374-composable toolkit and 91 UI primitives, entire families of utilities share
        the exact same lifecycle and reactivity obligations. Rather than copy-pasting boilerplate
        tests for every observer wrapper or array helper, <code>@robonen/vue-verify</code> packages
        those obligations into single-call contract verifiers.
      </p>
    </div>

    <!-- Interactive Derived-Array Contract Workbench -->
    <div class="prose-docs">
      <h2>Live derived-array stability probe</h2>
      <p>
        Toggle the <code>computed(prev)</code> guard below and test an <strong>equivalent
          update</strong> (adding another duplicate value) vs a <strong>changing update</strong>
        (adding a new unique number) — the exact checks enforced by
        <NuxtLink to="/verify/verify-derived-array-contract"><code>verifyDerivedArrayContract</code></NuxtLink>:
      </p>
    </div>

    <div class="demo-card flex flex-col gap-4 p-4 sm:p-5">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <span class="demo-label">useArrayUnique contract probe</span>
        <label class="flex cursor-pointer items-center gap-2 font-mono text-xs text-fg">
          <input v-model="usePrevGuard" type="checkbox" class="size-4 cursor-pointer rounded accent-accent" @change="resetArray">
          <span>computed(prev) identity guard</span>
        </label>
      </div>

      <div class="grid grid-cols-1 gap-2.5 sm:grid-cols-2 font-mono text-xs">
        <div class="rounded-lg border border-border bg-bg-inset p-3">
          <div class="text-[10px] uppercase text-fg-subtle">source.value</div>
          <div class="mt-1 truncate text-fg">[{{ sourceInput.join(', ') }}]</div>
        </div>
        <div class="rounded-lg border border-border bg-bg-inset p-3">
          <div class="text-[10px] uppercase text-fg-subtle">uniqueDerived.value</div>
          <div class="mt-1 truncate font-semibold text-fg">[{{ uniqueDerived.join(', ') }}]</div>
        </div>
      </div>

      <div class="flex flex-wrap gap-2">
        <button type="button" class="demo-btn-primary text-xs" @click="runEquivalentMutation">
          Equivalent update (push duplicate 2)
        </button>
        <button type="button" class="demo-btn text-xs" @click="runChangingMutation">
          Changing update (push new number)
        </button>
        <button type="button" class="demo-btn text-xs" @click="resetArray">
          Reset
        </button>
      </div>

      <div class="grid grid-cols-2 gap-2 font-mono text-xs">
        <div class="rounded-lg border border-border bg-bg-inset p-3">
          <div class="text-[10px] uppercase text-fg-subtle">Object.is(before, after)</div>
          <div
            class="mt-1 text-sm font-bold"
            :class="lastProbe.sameRef ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'"
          >
            {{ lastProbe.sameRef }}
          </div>
        </div>
        <div class="rounded-lg border border-border bg-bg-inset p-3">
          <div class="text-[10px] uppercase text-fg-subtle">Downstream triggers</div>
          <div
            class="mt-1 text-sm font-bold tabular-nums"
            :class="lastProbe.downstreamTriggers === 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-fg'"
          >
            {{ lastProbe.downstreamTriggers }}
          </div>
        </div>
      </div>
    </div>

    <!-- DOM-free composable host -->
    <div class="prose-docs">
      <h2>DOM-free Node composable host (<code>runComposable</code>)</h2>
      <p>
        Many composables need an active Vue component instance (for <code>useId()</code>,
        <code>provide</code> / <code>inject</code>, <code>onMounted</code>, and
        <code>onUnmounted</code>) without needing a browser DOM.
        <NuxtLink to="/verify/run-composable"><code>runComposable</code></NuxtLink> mounts your
        composable inside a minimal custom Vue renderer (<code>HeadlessHostNode</code>),
        running 10× faster than spinning up <code>jsdom</code>:
      </p>
    </div>
    <DocsCode :code="runComposableCode" lang="ts" />

    <!-- Observer lifecycle contract -->
    <div class="prose-docs">
      <h2>DOM observer lifecycle contract</h2>
      <p>
        Every observer composable (<code>useResizeObserver</code>,
        <code>useIntersectionObserver</code>, <code>useMutationObserver</code>,
        <code>usePerformanceObserver</code>) can leak native browser observers when a reactive
        <code>target</code> ref swaps elements, flips to <code>null</code>, or calls
        <code>resume()</code> after <code>stop()</code>.
        <NuxtLink to="/verify/verify-observer-contract"><code>verifyObserverContract</code></NuxtLink>
        and
        <NuxtLink to="/verify/verify-observer-contract-async"><code>verifyObserverContractAsync</code></NuxtLink>
        prove target retargeting, <code>isActive</code> transitions, permanent <code>stop()</code>
        finality, and scope disposal in one declarative call:
      </p>
    </div>
    <DocsCode :code="observerContractCode" lang="ts" />

    <!-- Derived array contract -->
    <div class="prose-docs">
      <h2>Derived array composable contract</h2>
      <p>
        <NuxtLink to="/verify/verify-derived-array-contract"><code>verifyDerivedArrayContract</code></NuxtLink>
        checks a reactive array utility (<code>useArrayFilter</code>, <code>useArrayMap</code>,
        <code>useArrayUnique</code>, <code>useSorted</code>) against a pure reference oracle while
        simultaneously proving <code>expectStableRef</code> on equivalent mutations and
        <code>expectReactiveChange</code> on changing mutations:
      </p>
    </div>
    <DocsCode :code="derivedArrayCode" lang="ts" />

    <!-- Shared VDOM + Vapor verification -->
    <div class="prose-docs">
      <h2>Verifying VDOM &amp; Vue 3.6 Vapor parity</h2>
      <p>
        Because <code>extractDomItems</code> and <code>extractDomAriaGraph</code> inspect the real
        rendered DOM rather than Vue VNodes or internal component instances, a single
        <code>MachineSpec</code> verifies both classic VDOM components
        (<code>@robonen/primitives</code>) and native Vue 3.6 Vapor components
        (<code>@robonen/primitives/vapor</code>) with zero code duplication:
      </p>
    </div>
    <DocsCode :code="vaporParityCode" lang="ts" />
  </div>
</template>
