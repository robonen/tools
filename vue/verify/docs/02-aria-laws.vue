<!-- title: WAI-ARIA formal laws -->
<!-- order: 2 -->
<script setup lang="ts">
import { computed, ref } from 'vue';
import {
  ariaIdRefLaw,
  disclosureConsistencyLaw,
  rangeOrderLaw,
  selectionCardinalityLaw,
} from '../src';

type LawTab = 'selection' | 'disclosure' | 'idref' | 'range';
const activeTab = ref<LawTab>('selection');

// 1. Selection cardinality & model coherence state
const selMode = ref<'single' | 'single-required' | 'multiple'>('single-required');
const selModel = ref<string[]>(['pro']);
const selItems = ref([
  { id: 'starter', selected: false },
  { id: 'pro', selected: true },
  { id: 'enterprise', selected: false },
]);

const selLaw = selectionCardinalityLaw<{
  mode: 'single' | 'single-required' | 'multiple';
  model: string[];
  items: Array<{ id: string; selected: boolean }>;
}>({
  mode: s => s.mode,
  items: s => s.items,
  value: s => s.model,
});

const selVerdict = computed(() =>
  selLaw.check({ mode: selMode.value, model: selModel.value, items: selItems.value }));

function toggleDomSelected(id: string) {
  const item = selItems.value.find(i => i.id === id);
  if (item)
    item.selected = !item.selected;
}
function toggleModelId(id: string) {
  selModel.value = selModel.value.includes(id)
    ? selModel.value.filter(x => x !== id)
    : [...selModel.value, id];
}

// 2. Disclosure consistency state
const discOpen = ref(true);
const discAriaExpanded = ref<'true' | 'false'>('true');
const discDataState = ref<'open' | 'closed'>('open');
const discControls = ref('popover-panel-1');
const discPanelId = ref('popover-panel-1');

const discLaw = disclosureConsistencyLaw<{
  open: boolean;
  trigger: Record<string, string>;
  content: Record<string, string>;
}>({
  open: s => s.open,
  trigger: s => s.trigger,
  content: s => s.content,
});

const discVerdict = computed(() =>
  discLaw.check({
    open: discOpen.value,
    trigger: {
      'aria-expanded': discAriaExpanded.value,
      'data-state': discDataState.value,
      'aria-controls': discControls.value,
    },
    content: {
      'id': discPanelId.value,
      'data-state': discOpen.value ? 'open' : 'closed',
    },
  }));

// 3. ARIA IDREF integrity state
const liveDomIds = ref(['dialog-1', 'dialog-title', 'dialog-desc']);
const ariaControlsRef = ref('dialog-1');
const ariaLabelledByRef = ref('dialog-title');
const ariaDescribedByRef = ref('dialog-desc');

const idRefLaw = ariaIdRefLaw<{
  liveIds: string[];
  refs: Array<{ sourceId: string; attr: string; targetIds: string }>;
}>({
  liveIds: s => s.liveIds,
  refs: s => s.refs,
});

const idRefVerdict = computed(() =>
  idRefLaw.check({
    liveIds: liveDomIds.value,
    refs: [
      { sourceId: 'trigger-btn', attr: 'aria-controls', targetIds: ariaControlsRef.value },
      { sourceId: 'dialog-1', attr: 'aria-labelledby', targetIds: ariaLabelledByRef.value },
      { sourceId: 'dialog-1', attr: 'aria-describedby', targetIds: ariaDescribedByRef.value },
    ],
  }));

// 4. Range order & conservation state (Splitter panes summing to 100%)
const paneA = ref(30);
const paneB = ref(45);
const paneC = ref(25);

const splitterLaw = rangeOrderLaw<number[]>({
  values: s => s,
  min: 10,
  max: 80,
  monotonic: false,
  sumTo: 100,
  step: 5,
});

const rangeVerdict = computed(() => splitterLaw.check([paneA.value, paneB.value, paneC.value]));

const currentVerdict = computed(() => {
  if (activeTab.value === 'selection')
    return selVerdict.value;
  if (activeTab.value === 'disclosure')
    return discVerdict.value;
  if (activeTab.value === 'idref')
    return idRefVerdict.value;
  return rangeVerdict.value;
});

const domBridgeCode = `import {
  ariaIdRefLaw,
  disclosureConsistencyLaw,
  extractDomAriaGraph,
  extractDomItems,
  focusContainmentLaw,
  rovingTabstopLaw,
  selectionCardinalityLaw,
} from '@robonen/vue-verify';

const invariants = [
  // 1. Roving focus across live DOM [role="option"] nodes
  rovingTabstopLaw({
    items: s => extractDomItems(s.container, '[role="option"]'),
    activeId: s => s.focusedId.value,
  }),

  // 2. Strict role-aware ARIA selection + data-state cross-check
  selectionCardinalityLaw({
    mode: 'single',
    items: s => extractDomItems(s.container, '[role="option"]'),
    value: s => s.selectedValue.value,
  }),

  // 3. Trigger & portaled popup panel stay coherent across open/close transitions
  disclosureConsistencyLaw({
    open: s => s.isOpen.value,
    trigger: s => s.container.querySelector('[role="combobox"]'),
    content: () => document.body.querySelector('[role="listbox"]'),
  }),

  // 4. Multi-root ARIA IDREF graph across container + <Teleport to="body"> portals
  ariaIdRefLaw({
    liveIds: s => extractDomAriaGraph(s.container, {
      portalRoots: [document.body],
      skipClosedAriaControls: true,
    }).liveIds,
    refs: s => extractDomAriaGraph(s.container, {
      portalRoots: [document.body],
      skipClosedAriaControls: true,
    }).refs,
  }),

  // 5. Modal dialog focus containment when open
  focusContainmentLaw({
    active: s => s.isDialogOpen.value,
    container: () => document.body.querySelector('[role="dialog"]'),
  }),
];`;

const rangeLawCode = `import { rangeOrderLaw } from '@robonen/vue-verify';

// Multi-thumb Range Slider: bounds + monotonic thumb order + minGap + step grid
const sliderLaw = rangeOrderLaw({
  values: s => s.thumbs.value,
  min: 0,
  max: 100,
  monotonic: true,
  minGap: 10,
  step: 5,
});

// Resizable Splitter: each panel in [15%, 85%] and total conserved at 100%
const splitterLaw = rangeOrderLaw({
  values: s => s.panelSizes.value,
  min: 15,
  max: 85,
  monotonic: false,
  sumTo: 100,
});`;
</script>

<template>
  <div class="docs-section">
    <div class="prose-docs">
      <h1>WAI-ARIA formal laws</h1>
      <p class="text-lg text-fg-muted">
        Seven composable accessibility, hierarchy, focus, and geometric invariants that plug
        straight into <code>verifyMachine</code> and <code>exploreMachine</code>.
      </p>
      <p>
        Instead of scattering brittle <code>expect(el.getAttribute('aria-expanded')).toBe('true')</code>
        assertions across dozens of test files, <code>@robonen/vue-verify</code> ships reusable
        <code>Invariant&lt;S&gt;</code> factories encoding the WAI-ARIA Authoring Practices
        specification. Each law returns <code>true</code> when satisfied or a pinpoint diagnostic
        string naming the offending element ID and attribute mismatch.
      </p>
    </div>

    <!-- Catalog overview table -->
    <div class="prose-docs">
      <h2>Law catalog</h2>
      <table>
        <thead>
          <tr>
            <th>Law</th>
            <th>Guarantees</th>
            <th>Typical widgets</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><NuxtLink to="/verify/roving-tabstop-law"><code>rovingTabstopLaw</code></NuxtLink></td>
            <td>Strictly 1 enabled item holds <code>tabindex="0"</code>; peers hold <code>-1</code>; disabled items never steal tabstop</td>
            <td>Tabs, Toolbar, RadioGroup, Menu, Tree, RovingFocus</td>
          </tr>
          <tr>
            <td><NuxtLink to="/verify/selection-cardinality-law"><code>selectionCardinalityLaw</code></NuxtLink></td>
            <td>Cardinality bounds (<code>single</code>, <code>single-required</code>, <code>multiple</code>) + 1:1 coherence between <code>v-model</code> and DOM <code>aria-selected</code></td>
            <td>Select, Listbox, Combobox, Tabs, ToggleGroup</td>
          </tr>
          <tr>
            <td><NuxtLink to="/verify/disclosure-consistency-law"><code>disclosureConsistencyLaw</code></NuxtLink></td>
            <td><code>aria-expanded</code> and <code>data-state="open|closed"</code> match boolean state; <code>aria-controls</code> matches panel <code>id</code></td>
            <td>Dialog, Popover, Accordion, Collapsible, Drawer, DropdownMenu</td>
          </tr>
          <tr>
            <td><NuxtLink to="/verify/aria-id-ref-law"><code>ariaIdRefLaw</code></NuxtLink></td>
            <td>No duplicate DOM <code>id</code>s; every space-separated token in <code>aria-controls</code>, <code>aria-labelledby</code>, <code>aria-describedby</code>, <code>aria-activedescendant</code>, <code>aria-owns</code> resolves to a mounted element</td>
            <td>All portaled &amp; composite widgets</td>
          </tr>
          <tr>
            <td><NuxtLink to="/verify/range-order-law"><code>rangeOrderLaw</code></NuxtLink></td>
            <td>Finite bounds <code>[min, max]</code>, monotonic thumb ordering, <code>minGap</code>, <code>step</code> grid snapping, and <code>sumTo</code> conservation</td>
            <td>Slider, Splitter, RangeCalendar, Crop, Levels</td>
          </tr>
          <tr>
            <td><NuxtLink to="/verify/tree-hierarchy-law"><code>treeHierarchyLaw</code></NuxtLink></td>
            <td>Root level <code>1</code>, bounded parent→child depth step (<code>+1</code>), visible ancestor expand invariant, and leaf <code>aria-expanded</code> prohibition</td>
            <td>Tree, FileTree, Outline, Nested Menu</td>
          </tr>
          <tr>
            <td><NuxtLink to="/verify/focus-containment-law"><code>focusContainmentLaw</code></NuxtLink></td>
            <td>Active element stays inside the modal container while open (no body escape or inert leak)</td>
            <td>Dialog, AlertDialog, Drawer, Modal Sheet</td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Interactive Multi-Law Workbench -->
    <div class="prose-docs">
      <h2>Interactive multi-law inspector</h2>
      <p>
        Switch across the four laws below and desynchronize attributes, break an IDREF, or violate
        pane conservation to see the exact diagnostic produced by each law:
      </p>
    </div>

    <div class="demo-card flex flex-col gap-4 p-4 sm:p-5">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex flex-wrap gap-1 rounded-lg border border-border bg-bg-inset p-0.5 font-mono text-xs">
          <button
            v-for="tab in ([
              { id: 'selection', label: 'Selection' },
              { id: 'disclosure', label: 'Disclosure' },
              { id: 'idref', label: 'ARIA IDREF' },
              { id: 'range', label: 'Range & Sum' },
            ] as const)"
            :key="tab.id"
            type="button"
            class="cursor-pointer rounded-md px-2.5 py-1 transition"
            :class="activeTab === tab.id ? 'bg-bg-elevated font-semibold text-fg shadow-2xs' : 'text-fg-muted hover:text-fg'"
            @click="activeTab = tab.id"
          >
            {{ tab.label }}
          </button>
        </div>

        <span
          class="inline-flex items-center gap-1.5 rounded-md border px-2.5 py-0.5 font-mono text-xs font-medium"
          :class="currentVerdict === true
            ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
            : 'border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400'"
        >
          <span class="size-1.5 rounded-full" :class="currentVerdict === true ? 'bg-emerald-500' : 'bg-red-500'" />
          {{ currentVerdict === true ? 'PASS' : 'VIOLATION' }}
        </span>
      </div>

      <!-- Tab 1: Selection Cardinality -->
      <div v-if="activeTab === 'selection'" class="flex flex-col gap-3">
        <div class="flex flex-wrap items-center gap-2 text-xs">
          <span class="demo-label">mode:</span>
          <button
            v-for="m in (['single', 'single-required', 'multiple'] as const)"
            :key="m"
            type="button"
            class="cursor-pointer rounded-md border px-2 py-0.5 font-mono transition"
            :class="selMode === m ? 'border-transparent bg-accent text-accent-fg' : 'border-border bg-bg-inset text-fg-muted'"
            @click="selMode = m"
          >
            {{ m }}
          </button>
        </div>

        <div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <div class="rounded-lg border border-border bg-bg-inset p-3">
            <div class="demo-label mb-2">Model value (v-model)</div>
            <div class="flex flex-wrap gap-1.5">
              <button
                v-for="it in selItems"
                :key="it.id"
                type="button"
                class="cursor-pointer rounded-md border px-2.5 py-1 font-mono text-xs transition"
                :class="selModel.includes(it.id) ? 'border-transparent bg-accent text-accent-fg' : 'border-border bg-bg-elevated text-fg-muted'"
                @click="toggleModelId(it.id)"
              >
                {{ it.id }}
              </button>
            </div>
          </div>

          <div class="rounded-lg border border-border bg-bg-inset p-3">
            <div class="demo-label mb-2">DOM aria-selected="true"</div>
            <div class="flex flex-wrap gap-1.5">
              <button
                v-for="it in selItems"
                :key="it.id"
                type="button"
                class="cursor-pointer rounded-md border px-2.5 py-1 font-mono text-xs transition"
                :class="it.selected ? 'border-transparent bg-accent text-accent-fg' : 'border-border bg-bg-elevated text-fg-muted'"
                @click="toggleDomSelected(it.id)"
              >
                {{ it.id }}
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Tab 2: Disclosure Consistency -->
      <div v-else-if="activeTab === 'disclosure'" class="grid grid-cols-1 gap-2.5 sm:grid-cols-2 font-mono text-xs">
        <button
          type="button"
          class="flex cursor-pointer items-center justify-between rounded-lg border border-border bg-bg-inset px-3 py-2 text-left"
          @click="discOpen = !discOpen"
        >
          <span class="text-fg-muted">state.open</span>
          <span class="font-semibold text-fg">{{ discOpen }}</span>
        </button>
        <button
          type="button"
          class="flex cursor-pointer items-center justify-between rounded-lg border border-border bg-bg-inset px-3 py-2 text-left"
          @click="discAriaExpanded = discAriaExpanded === 'true' ? 'false' : 'true'"
        >
          <span class="text-fg-muted">trigger[aria-expanded]</span>
          <span class="font-semibold text-fg">"{{ discAriaExpanded }}"</span>
        </button>
        <button
          type="button"
          class="flex cursor-pointer items-center justify-between rounded-lg border border-border bg-bg-inset px-3 py-2 text-left"
          @click="discDataState = discDataState === 'open' ? 'closed' : 'open'"
        >
          <span class="text-fg-muted">trigger[data-state]</span>
          <span class="font-semibold text-fg">"{{ discDataState }}"</span>
        </button>
        <button
          type="button"
          class="flex cursor-pointer items-center justify-between rounded-lg border border-border bg-bg-inset px-3 py-2 text-left"
          @click="discPanelId = discPanelId === 'popover-panel-1' ? 'wrong-id-99' : 'popover-panel-1'"
        >
          <span class="text-fg-muted">content[id]</span>
          <span class="font-semibold text-fg">"{{ discPanelId }}"</span>
        </button>
      </div>

      <!-- Tab 3: ARIA IDREF -->
      <div v-else-if="activeTab === 'idref'" class="flex flex-col gap-3 font-mono text-xs">
        <div class="flex flex-wrap items-center gap-1.5">
          <span class="text-fg-subtle">Mounted IDs:</span>
          <span
            v-for="(id, idx) in liveDomIds"
            :key="idx"
            class="rounded border border-border bg-bg-inset px-2 py-0.5 text-fg"
          >
            #{{ id }}
          </span>
        </div>
        <div class="flex flex-wrap gap-2">
          <button
            type="button"
            class="demo-btn text-xs"
            @click="liveDomIds = ['dialog-1', 'dialog-title', 'dialog-desc']; ariaDescribedByRef = 'dialog-desc'"
          >
            Valid graph
          </button>
          <button
            type="button"
            class="demo-btn text-xs"
            @click="ariaDescribedByRef = 'unmounted-hint-id'"
          >
            Break aria-describedby
          </button>
          <button
            type="button"
            class="demo-btn text-xs"
            @click="liveDomIds = ['dialog-1', 'dialog-title', 'dialog-title']"
          >
            Inject duplicate #dialog-title
          </button>
        </div>
      </div>

      <!-- Tab 4: Range & Conservation -->
      <div v-else class="flex flex-col gap-3">
        <div class="flex items-center justify-between font-mono text-xs text-fg-muted">
          <span>Bounds [10, 80] · step 5 · sumTo 100</span>
          <span>sum = {{ paneA + paneB + paneC }}%</span>
        </div>
        <div class="grid grid-cols-3 gap-2.5 font-mono text-xs">
          <label class="flex flex-col gap-1 rounded-lg border border-border bg-bg-inset p-2.5">
            <span class="text-fg-subtle">Pane A ({{ paneA }}%)</span>
            <input v-model.number="paneA" type="range" min="5" max="90" step="1" class="cursor-pointer accent-accent">
          </label>
          <label class="flex flex-col gap-1 rounded-lg border border-border bg-bg-inset p-2.5">
            <span class="text-fg-subtle">Pane B ({{ paneB }}%)</span>
            <input v-model.number="paneB" type="range" min="5" max="90" step="1" class="cursor-pointer accent-accent">
          </label>
          <label class="flex flex-col gap-1 rounded-lg border border-border bg-bg-inset p-2.5">
            <span class="text-fg-subtle">Pane C ({{ paneC }}%)</span>
            <input v-model.number="paneC" type="range" min="5" max="90" step="1" class="cursor-pointer accent-accent">
          </label>
        </div>
        <div class="flex flex-wrap gap-2">
          <button type="button" class="demo-btn text-xs" @click="paneA = 30; paneB = 45; paneC = 25">
            Reset valid (30 / 45 / 25)
          </button>
          <button type="button" class="demo-btn text-xs" @click="paneA = 32; paneB = 43; paneC = 25">
            Break step=5 grid (32 / 43 / 25)
          </button>
        </div>
      </div>

      <div
        class="rounded-lg border px-3 py-2.5 font-mono text-xs"
        :class="currentVerdict === true
          ? 'border-border bg-bg-inset text-fg-muted'
          : 'border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300'"
      >
        {{ currentVerdict === true ? '✓ Law satisfied — no ARIA or geometric inconsistencies detected.' : `✗ ${currentVerdict}` }}
      </div>
    </div>

    <!-- Bridging real DOM trees -->
    <div class="prose-docs">
      <h2>Extracting snapshots from VDOM &amp; Vapor DOM</h2>
      <p>
        Every law operates over plain TypeScript snapshots so you can verify headless L2 composables
        without touching a DOM. When verifying mounted components (both classic VDOM SFCs and Vue
        3.6 Vapor components), two built-in DOM extractors bridge real elements directly into the
        laws:
      </p>
      <ul>
        <li>
          <NuxtLink to="/verify/extract-dom-items"><code>extractDomItems(root, selector)</code></NuxtLink>
          — reads <code>id</code> / <code>data-value</code>, <code>tabindex</code>,
          <code>disabled</code> / <code>aria-disabled</code> / <code>data-disabled</code>, and
          evaluates role-appropriate ARIA selection (<code>aria-selected</code> for
          <code>tab|option|treeitem</code>, <code>aria-checked</code> for
          <code>checkbox|radio|switch|menuitemcheckbox|menuitemradio</code>,
          <code>aria-pressed</code> for toggles) while flagging any
          <code>data-state</code> disagreement as <code>ariaDataMismatch</code> so broken ARIA
          attributes can never hide behind styling attributes.
        </li>
        <li>
          <NuxtLink to="/verify/extract-dom-aria-graph"><code>extractDomAriaGraph(root, options?)</code></NuxtLink>
          — walks the local root plus any <code>portalRoots: [document.body]</code> (deduplicating
          nested roots automatically) so <code>&lt;Teleport&gt;</code> overlays are verified
          end-to-end, with <code>skipClosedAriaControls: true</code> for triggers whose popup
          unmounts when <code>aria-expanded="false"</code>.
        </li>
      </ul>
    </div>
    <DocsCode :code="domBridgeCode" lang="ts" />

    <!-- Numeric range & conservation -->
    <div class="prose-docs">
      <h2>Numeric ranges, step grids &amp; conservation</h2>
      <p>
        <NuxtLink to="/verify/range-order-law"><code>rangeOrderLaw</code></NuxtLink> unifies
        coordinate invariants for multi-thumb sliders, splitters, audio histograms, and crop boxes:
      </p>
    </div>
    <DocsCode :code="rangeLawCode" lang="ts" />
  </div>
</template>
