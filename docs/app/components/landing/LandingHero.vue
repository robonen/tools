<script setup lang="ts">
import {
  SliderRange,
  SliderRoot,
  SliderThumb,
  SliderTrack,
  SwitchRoot,
  SwitchThumb,
  TabsList,
  TabsRoot,
  TabsTrigger,
} from '@robonen/primitives';

type PillarId = 'primitives' | 'writekit' | 'vue' | 'verify';
type LayerMode = 'vapor' | 'sfc' | 'l2';

interface Pillar {
  id: PillarId;
  label: string;
  pkg: string;
  install: string;
  docTo: string;
  fileName: string;
  lang: 'vue' | 'typescript';
}

const pillars: Pillar[] = [
  {
    id: 'primitives',
    label: 'UI Primitives',
    pkg: '@robonen/primitives',
    install: 'pnpm add @robonen/primitives',
    docTo: '/primitives',
    fileName: 'ComputeScaler.vue',
    lang: 'vue',
  },
  {
    id: 'writekit',
    label: 'Writekit Editor',
    pkg: '@robonen/writekit',
    install: 'pnpm add @robonen/writekit @robonen/crdt',
    docTo: '/writekit/playground',
    fileName: 'CollaborativeNote.vue',
    lang: 'vue',
  },
  {
    id: 'vue',
    label: 'Vue Composables',
    pkg: '@robonen/vue',
    install: 'pnpm add @robonen/vue',
    docTo: '/vue',
    fileName: 'useTemperatureSync.ts',
    lang: 'typescript',
  },
  {
    id: 'verify',
    label: 'Formal Verifier',
    pkg: '@robonen/vue-verify',
    install: 'pnpm add -D @robonen/vue-verify',
    docTo: '/verify',
    fileName: 'tabs.verify.test.ts',
    lang: 'typescript',
  },
];

const activePillarId = ref<PillarId>('primitives');
const layerMode = ref<LayerMode>('vapor');

// Pillar 1: Live Primitives state
const autoscaling = ref(true);
const workers = ref([64]);
const region = ref('eu-central');

// Pillar 2: Live Writekit preview state
const blockKind = ref<'h2' | 'quote' | 'todo'>('todo');
const todoDone = ref(false);
const markBold = ref(true);
const markCode = ref(false);
const blockText = ref('Ship single-contenteditable blocks with native RGA CRDT sync.');

// Pillar 3: Live syncRef bidirectional transform state
const celsius = ref(20);
const fahrenheit = computed({
  get: () => Math.round((celsius.value * 9) / 5 + 32),
  set: (f: number) => {
    celsius.value = Math.round(((f - 32) * 5) / 9);
  },
});

// Pillar 4: Formal Verifier state
const selectedLaw = ref<'roving' | 'selection' | 'cleanup'>('roving');
const verifyRuns = ref(400);
function rerunVerify() {
  verifyRuns.value = verifyRuns.value >= 1200 ? 400 : verifyRuns.value + 400;
}

const activePillar = computed(() => pillars.find(p => p.id === activePillarId.value) ?? pillars[0]!);

const codeSnippet = computed(() => {
  if (activePillarId.value === 'primitives') {
    const pkgPath = layerMode.value === 'vapor'
      ? '@robonen/primitives/vapor'
      : '@robonen/primitives';
    if (layerMode.value === 'l2') {
      return `<script setup lang="ts">
import { useSlider, useSwitch } from '@robonen/primitives';

const autoscale = useSwitch({ defaultValue: ${autoscaling.value} });
const pool = useSlider({
  defaultValue: [${workers.value[0]}],
  disabled: () => !autoscale.checked.value,
});
</${'script'}>

<template>
  <button v-bind="autoscale.parts.root" :ref="autoscale.parts.root.ref">
    <span v-bind="autoscale.parts.thumb" />
  </button>
  <div v-bind="pool.parts.root" :ref="pool.parts.root.ref">
    <div v-bind="pool.parts.track"><div v-bind="pool.parts.range" /></div>
    <span v-bind="pool.parts.thumb" :ref="pool.parts.thumb.ref" />
  </div>
</template>`;
    }
    return `<script setup lang="ts">
import {
  SliderRange, SliderRoot, SliderThumb, SliderTrack,
  SwitchRoot, SwitchThumb, TabsList, TabsRoot, TabsTrigger,
} from '${pkgPath}';

const autoscale = ref(${autoscaling.value});
const workers = ref([${workers.value[0]}]);
const region = ref('${region.value}');
</${'script'}>

<template>
  <TabsRoot v-model="region">
    <TabsList>
      <TabsTrigger value="eu-central">EU</TabsTrigger>
      <TabsTrigger value="us-east">US</TabsTrigger>
      <TabsTrigger value="ap-tokyo">APAC</TabsTrigger>
    </TabsList>
  </TabsRoot>

  <SwitchRoot v-model="autoscale"><SwitchThumb /></SwitchRoot>
  <SliderRoot v-model="workers" :disabled="!autoscale">
    <SliderTrack><SliderRange /></SliderTrack>
    <SliderThumb />
  </SliderRoot>
</template>`;
  }

  if (activePillarId.value === 'writekit') {
    const cmd = blockKind.value === 'h2'
      ? `setBlockType('heading', { level: 2 })`
      : blockKind.value === 'quote'
        ? `setBlockType('blockquote')`
        : `setBlockType('todo-list', { checked: ${todoDone.value} })`;
    return `<script setup lang="ts">
import {
  bindCrdt, createDefaultRegistry, createNativeProvider,
  createWritekit, createWritekitState, setBlockType, toggleMark,
  WritekitBubbleMenu, WritekitContent, WritekitRoot, WritekitSlashMenu,
} from '@robonen/writekit';

const writekit = createWritekit({
  state: createWritekitState({ registry: createDefaultRegistry() }),
});
bindCrdt(writekit, createNativeProvider({ room: 'team-notes' }));

writekit.command(${cmd});${markBold.value ? `\nwritekit.command(toggleMark('bold'));` : ''}${markCode.value ? `\nwritekit.command(toggleMark('code'));` : ''}
</${'script'}>

<template>
  <WritekitRoot :writekit="writekit">
    <WritekitContent />
    <WritekitBubbleMenu />
    <WritekitSlashMenu />
  </WritekitRoot>
</template>`;
  }

  if (activePillarId.value === 'vue') {
    return `import { ref } from 'vue';
import { syncRef, useKeymap } from '@robonen/vue';

const celsius = ref(${celsius.value});
const fahrenheit = ref(${fahrenheit.value});

// Bidirectional transform with cycle-free dirty tracking
syncRef(celsius, fahrenheit, {
  transform: {
    ltr: c => Math.round((c * 9) / 5 + 32),
    rtl: f => Math.round(((f - 32) * 5) / 9),
  },
});

useKeymap({
  ArrowUp: () => celsius.value++,
  ArrowDown: () => celsius.value--,
});`;
  }

  const lawImport = selectedLaw.value === 'roving'
    ? 'rovingTabstopLaw'
    : selectedLaw.value === 'selection'
      ? 'selectionCardinalityLaw'
      : 'ariaIdRefLaw';
  const lawCall = selectedLaw.value === 'roving'
    ? 'rovingTabstopLaw({ items: s => s.tabs() })'
    : selectedLaw.value === 'selection'
      ? `selectionCardinalityLaw({ mode: 'single-required', items: s => s.tabs() })`
      : 'ariaIdRefLaw({ liveIds: s => s.ids(), refs: s => s.ariaRefs() })';
  return `import { ${lawImport}, verifyMachine } from '@robonen/vue-verify';

await verifyMachine(
  {
    name: 'tabs',
    setup: () => mountTabs(['EU', 'US', 'APAC']),
    invariants: [${lawCall}],
    transitions: [
      { name: 'ArrowRight', run: s => s.press('ArrowRight') },
      { name: 'Home', run: s => s.press('Home') },
      { name: 'ClickRandom', run: (s, ctx) => s.click(ctx.rng.pick(s.tabs())) },
    ],
  },
  { seeds: ${verifyRuns.value / 50}, steps: 50 }, // ${verifyRuns.value} transitions
);`;
});

const { highlight } = useShiki();
const highlighted = ref('');

async function updateHighlight() {
  highlighted.value = await highlight(
    codeSnippet.value,
    activePillar.value.lang === 'vue' || (activePillarId.value === 'primitives' && layerMode.value === 'l2')
      ? 'vue'
      : 'typescript',
  );
}

onMounted(updateHighlight);
watch([codeSnippet, activePillarId, layerMode], updateHighlight);

const copiedCode = ref(false);
let copyTimer: ReturnType<typeof setTimeout> | undefined;

async function copyCode() {
  try {
    await navigator.clipboard.writeText(codeSnippet.value);
    copiedCode.value = true;
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => {
      copiedCode.value = false;
    }, 1500);
  }
  catch { /* clipboard unavailable */ }
}

onUnmounted(() => clearTimeout(copyTimer));
</script>

<template>
  <section class="relative overflow-hidden pt-16 pb-20 sm:pt-22 sm:pb-24">
    <div class="mx-auto max-w-6xl px-4 sm:px-6">
      <!-- Centered Hero Copy -->
      <div class="mx-auto max-w-3xl text-center">
        <NuxtLink
          to="/primitives"
          class="inline-flex items-center gap-2 rounded-full border border-border bg-bg-elevated px-2 py-1 pr-3 text-xs text-fg-muted hover:border-border-strong hover:text-fg transition-colors"
        >
          <span class="rounded-full bg-fg text-bg px-2 py-0.5 text-[10.5px] font-semibold leading-none">
            New
          </span>
          <span>Vue 3.6 Vapor primitives, CRDT editor &amp; BFS verifier</span>
          <span class="text-fg-subtle" aria-hidden="true">›</span>
        </NuxtLink>

        <h1 class="mt-6 text-4xl sm:text-6xl font-semibold tracking-[-0.04em] leading-[1.05] text-fg text-balance">
          Composable primitives
          <br class="hidden sm:inline">
          for ambitious Vue apps.
        </h1>

        <p class="mt-4 mx-auto max-w-lg text-[15px] sm:text-base text-fg-muted leading-relaxed">
          <strong class="font-medium text-fg">91 headless UI components</strong>, <strong class="font-medium text-fg">374 composables</strong>,
          a native CRDT editor, and a built-in MCP server.
        </p>

        <div class="mt-7 flex flex-wrap items-center justify-center gap-2.5">
          <NuxtLink
            to="/primitives"
            class="inline-flex items-center gap-2 h-10 px-5 rounded-full bg-accent text-accent-fg text-xs sm:text-[13px] font-semibold hover:bg-accent-hover transition-[background-color,transform] duration-150 active:scale-[0.97]"
          >
            Browse primitives
            <span aria-hidden="true">→</span>
          </NuxtLink>

          <NuxtLink
            to="/get-started/mcp"
            class="inline-flex items-center h-10 px-5 rounded-full border border-border-strong bg-bg-elevated text-xs sm:text-[13px] font-medium text-fg hover:bg-bg-inset transition-[background-color,transform] duration-150 active:scale-[0.97]"
          >
            Connect MCP
          </NuxtLink>
        </div>
      </div>

      <!-- Interactive Product Workbench (Live UI on left · Live Vesper Code on right) -->
      <div
        class="mt-12 sm:mt-14 rounded-3xl border border-border bg-bg-elevated overflow-hidden"
        style="box-shadow: var(--shadow-panel)"
      >
        <!-- Workbench Top Toolbar -->
        <div class="flex items-center justify-between gap-3 px-3 sm:px-5 h-12 border-b border-border bg-bg-subtle/80 overflow-x-auto">
          <div class="flex items-center gap-1" role="tablist" aria-label="Product workbench">
            <button
              v-for="p in pillars"
              :key="p.id"
              type="button"
              role="tab"
              :aria-selected="activePillarId === p.id"
              :class="[
                'px-3 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer shrink-0',
                activePillarId === p.id
                  ? 'bg-accent text-accent-fg'
                  : 'text-fg-muted hover:text-fg hover:bg-bg-inset/70',
              ]"
              @click="activePillarId = p.id"
            >
              {{ p.label }}
            </button>
          </div>

          <div class="hidden sm:flex items-center gap-2 shrink-0">
            <span class="font-mono text-[11px] text-fg-subtle">{{ activePillar.pkg }}</span>
            <NuxtLink
              :to="activePillar.docTo"
              class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-border bg-bg-elevated text-[11px] font-medium text-fg hover:border-border-strong transition-colors"
            >
              Open docs
              <span aria-hidden="true">→</span>
            </NuxtLink>
          </div>
        </div>

        <!-- Split Stage: Live Interactive Demo (5 cols) | Syntax-Highlighted Live Code (7 cols) -->
        <div class="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-border">
          <!-- Left: Real interactive component stage -->
          <div class="lg:col-span-5 demo-stage p-5 sm:p-7 flex flex-col justify-between gap-6">
            <div class="flex items-center justify-between gap-2">
              <span class="comment-label">Interactive preview</span>
              <div
                v-if="activePillarId === 'primitives'"
                class="inline-flex items-center p-0.5 rounded-lg border border-border bg-bg-elevated font-mono text-[10.5px]"
                role="tablist"
                aria-label="Compile target"
              >
                <button
                  v-for="m in ([
                    { id: 'vapor', label: 'Vapor 3.6' },
                    { id: 'sfc', label: 'VDOM' },
                    { id: 'l2', label: 'L2 Hook' },
                  ] as const)"
                  :key="m.id"
                  type="button"
                  role="tab"
                  :aria-selected="layerMode === m.id"
                  :class="[
                    'px-2 py-0.5 rounded-md transition-colors cursor-pointer',
                    layerMode === m.id ? 'bg-bg-inset text-fg font-semibold' : 'text-fg-subtle hover:text-fg',
                  ]"
                  @click="layerMode = m.id"
                >
                  {{ m.label }}
                </button>
              </div>
            </div>

            <ClientOnly>
              <!-- Pillar 1: Real @robonen/primitives Inspector Card -->
              <div v-if="activePillarId === 'primitives'" class="rounded-2xl border border-border bg-bg-elevated p-5 space-y-5 shadow-xs my-auto">
                <div class="flex items-center justify-between gap-3">
                  <div>
                    <div class="text-sm font-semibold text-fg">Compute cluster</div>
                    <div class="text-xs text-fg-subtle">Try controls — code updates live</div>
                  </div>
                  <span class="font-mono text-[11px] px-2 py-0.5 rounded-full border border-border bg-bg-subtle text-fg-muted">
                    {{ region }}
                  </span>
                </div>

                <!-- Real TabsRoot -->
                <div class="space-y-1.5">
                  <div class="text-xs font-medium text-fg-muted">Primary region</div>
                  <TabsRoot v-model="region">
                    <TabsList
                      aria-label="Primary region"
                      class="grid grid-cols-3 p-1 rounded-xl bg-bg-subtle border border-border text-xs"
                    >
                      <TabsTrigger
                        value="eu-central"
                        class="py-1.5 rounded-lg font-medium text-fg-muted data-[state=active]:bg-bg-elevated data-[state=active]:text-fg data-[state=active]:shadow-2xs transition-colors cursor-pointer"
                      >
                        EU Central
                      </TabsTrigger>
                      <TabsTrigger
                        value="us-east"
                        class="py-1.5 rounded-lg font-medium text-fg-muted data-[state=active]:bg-bg-elevated data-[state=active]:text-fg data-[state=active]:shadow-2xs transition-colors cursor-pointer"
                      >
                        US East
                      </TabsTrigger>
                      <TabsTrigger
                        value="ap-tokyo"
                        class="py-1.5 rounded-lg font-medium text-fg-muted data-[state=active]:bg-bg-elevated data-[state=active]:text-fg data-[state=active]:shadow-2xs transition-colors cursor-pointer"
                      >
                        AP Tokyo
                      </TabsTrigger>
                    </TabsList>
                  </TabsRoot>
                </div>

                <!-- Real SwitchRoot -->
                <div class="flex items-center justify-between gap-3 pt-1">
                  <div>
                    <div class="text-xs font-medium text-fg">Autoscaling</div>
                    <div class="text-[11px] text-fg-subtle">Scale worker pool dynamically</div>
                  </div>
                  <SwitchRoot
                    v-model="autoscaling"
                    aria-label="Toggle autoscaling"
                    class="w-10 h-5.5 rounded-full bg-bg-inset border border-border p-0.5 transition-colors data-[state=checked]:bg-accent data-[state=checked]:border-accent cursor-pointer"
                  >
                    <SwitchThumb class="block w-4 h-4 rounded-full bg-fg shadow-2xs transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] data-[state=checked]:translate-x-4.5 data-[state=checked]:bg-accent-fg" />
                  </SwitchRoot>
                </div>

                <!-- Real SliderRoot -->
                <div class="space-y-2">
                  <div class="flex items-center justify-between text-xs">
                    <span class="font-medium text-fg-muted">Max workers</span>
                    <span class="font-mono font-semibold tabular-nums text-fg">{{ workers[0] }} nodes</span>
                  </div>
                  <SliderRoot
                    v-model="workers"
                    :min="8"
                    :max="128"
                    :step="4"
                    :disabled="!autoscaling"
                    aria-label="Max workers"
                    class="relative flex items-center select-none touch-none w-full h-5 data-[disabled]:opacity-35"
                  >
                    <SliderTrack class="relative grow h-1.5 rounded-full bg-bg-inset overflow-hidden">
                      <SliderRange class="absolute h-full bg-accent rounded-full" />
                    </SliderTrack>
                    <SliderThumb
                      aria-label="Max workers"
                      class="absolute block w-4 h-4 -translate-x-1/2 rounded-full bg-accent border-2 border-bg-elevated shadow-sm focus:outline-none focus:ring-2 focus:ring-ring cursor-grab active:cursor-grabbing"
                    />
                  </SliderRoot>
                </div>
              </div>

              <!-- Pillar 2: Writekit Editor interactive card -->
              <div v-else-if="activePillarId === 'writekit'" class="rounded-2xl border border-border bg-bg-elevated p-5 space-y-4 shadow-xs my-auto">
                <div class="flex items-center justify-between gap-2 pb-3 border-b border-border flex-wrap">
                  <div class="flex items-center gap-1">
                    <button
                      v-for="b in ([
                        { id: 'todo', label: 'Todo' },
                        { id: 'h2', label: 'H2' },
                        { id: 'quote', label: 'Quote' },
                      ] as const)"
                      :key="b.id"
                      type="button"
                      :class="[
                        'px-2.5 py-1 rounded-lg font-mono text-xs transition-colors cursor-pointer',
                        blockKind === b.id ? 'bg-accent text-accent-fg font-semibold' : 'bg-bg-subtle text-fg-muted hover:text-fg',
                      ]"
                      @click="blockKind = b.id"
                    >
                      {{ b.label }}
                    </button>
                  </div>

                  <div class="flex items-center gap-1">
                    <button
                      type="button"
                      :aria-pressed="markBold"
                      :class="[
                        'w-7 h-7 rounded-lg font-mono text-xs font-bold border transition-colors cursor-pointer',
                        markBold ? 'bg-bg-inset border-border-strong text-fg' : 'border-border text-fg-muted hover:text-fg',
                      ]"
                      @click="markBold = !markBold"
                    >
                      B
                    </button>
                    <button
                      type="button"
                      :aria-pressed="markCode"
                      :class="[
                        'px-2 h-7 rounded-lg font-mono text-[11px] border transition-colors cursor-pointer',
                        markCode ? 'bg-bg-inset border-border-strong text-fg' : 'border-border text-fg-muted hover:text-fg',
                      ]"
                      @click="markCode = !markCode"
                    >
                      &lt;/&gt;
                    </button>
                  </div>
                </div>

                <div
                  :class="[
                    'rounded-xl border border-border bg-bg-subtle p-3.5 flex items-start gap-2.5',
                    blockKind === 'quote' ? 'border-l-3 border-l-fg' : '',
                  ]"
                >
                  <input
                    v-if="blockKind === 'todo'"
                    v-model="todoDone"
                    type="checkbox"
                    aria-label="Toggle todo item"
                    class="mt-1 size-4 rounded cursor-pointer"
                  >
                  <input
                    v-model="blockText"
                    type="text"
                    aria-label="Block content"
                    :class="[
                      'w-full bg-transparent text-fg focus:outline-none',
                      blockKind === 'h2' ? 'text-base font-bold tracking-tight' : 'text-sm',
                      markBold && blockKind !== 'h2' ? 'font-semibold' : '',
                      markCode ? 'font-mono text-xs bg-bg-inset px-2 py-1 rounded' : '',
                      blockKind === 'todo' && todoDone ? 'line-through text-fg-subtle' : '',
                    ]"
                  >
                </div>

                <div class="flex items-center justify-between text-[11px] font-mono text-fg-subtle">
                  <span>RGA + Peritext CRDT</span>
                  <NuxtLink to="/writekit/playground" class="text-fg hover:underline">Full multiplayer demo →</NuxtLink>
                </div>
              </div>

              <!-- Pillar 3: Vue Composables bidirectional syncRef card -->
              <div v-else-if="activePillarId === 'vue'" class="rounded-2xl border border-border bg-bg-elevated p-5 space-y-4 shadow-xs my-auto">
                <div>
                  <div class="text-sm font-semibold text-fg">Bidirectional <code class="font-mono text-xs">syncRef</code></div>
                  <div class="text-xs text-fg-subtle">Edit either side — transforms stay cycle-free</div>
                </div>

                <div class="grid grid-cols-2 gap-3">
                  <label class="rounded-xl border border-border bg-bg-subtle p-3 space-y-1 block">
                    <span class="font-mono text-[11px] text-fg-subtle block">Celsius (°C)</span>
                    <div class="flex items-center justify-between gap-1">
                      <button type="button" class="demo-btn h-7 w-7 px-0 font-mono text-xs" @click="celsius -= 5">−</button>
                      <span class="font-mono text-lg font-bold tabular-nums text-fg">{{ celsius }}°</span>
                      <button type="button" class="demo-btn h-7 w-7 px-0 font-mono text-xs" @click="celsius += 5">+</button>
                    </div>
                  </label>

                  <label class="rounded-xl border border-border bg-bg-subtle p-3 space-y-1 block">
                    <span class="font-mono text-[11px] text-fg-subtle block">Fahrenheit (°F)</span>
                    <div class="flex items-center justify-between gap-1">
                      <button type="button" class="demo-btn h-7 w-7 px-0 font-mono text-xs" @click="fahrenheit -= 9">−</button>
                      <span class="font-mono text-lg font-bold tabular-nums text-fg">{{ fahrenheit }}°</span>
                      <button type="button" class="demo-btn h-7 w-7 px-0 font-mono text-xs" @click="fahrenheit += 9">+</button>
                    </div>
                  </label>
                </div>

                <div class="flex items-center justify-between text-[11px] font-mono text-fg-subtle pt-1">
                  <span>0 wasted recomputations</span>
                  <NuxtLink to="/vue/sync-ref" class="text-fg hover:underline">syncRef docs →</NuxtLink>
                </div>
              </div>

              <!-- Pillar 4: Formal Verifier interactive runner -->
              <div v-else class="rounded-2xl border border-border bg-bg-elevated p-5 space-y-4 shadow-xs my-auto">
                <div class="flex items-center justify-between gap-2">
                  <div>
                    <div class="text-sm font-semibold text-fg">Invariant model checker</div>
                    <div class="text-xs text-fg-subtle">Select an ARIA law to inspect</div>
                  </div>
                  <button
                    type="button"
                    class="demo-btn-primary text-xs px-3 py-1 rounded-full"
                    @click="rerunVerify"
                  >
                    +400 steps
                  </button>
                </div>

                <div class="space-y-1.5">
                  <button
                    v-for="law in ([
                      { id: 'roving', name: 'rovingTabstopLaw', desc: 'Exactly 1 focusable item with tabindex=0' },
                      { id: 'selection', name: 'selectionCardinalityLaw', desc: 'aria-selected matches controlled model' },
                      { id: 'cleanup', name: 'ariaIdRefLaw', desc: 'Every aria-controls & labelledby resolves' },
                    ] as const)"
                    :key="law.id"
                    type="button"
                    :class="[
                      'w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-left transition-colors cursor-pointer',
                      selectedLaw === law.id
                        ? 'border-border-strong bg-bg-inset text-fg'
                        : 'border-border bg-bg-subtle/60 text-fg-muted hover:text-fg',
                    ]"
                    @click="selectedLaw = law.id"
                  >
                    <div class="min-w-0">
                      <div class="font-mono text-xs font-medium truncate">{{ law.name }}</div>
                      <div class="text-[11px] text-fg-subtle truncate">{{ law.desc }}</div>
                    </div>
                    <span class="font-mono text-xs text-fg shrink-0">✓</span>
                  </button>
                </div>

                <div class="flex items-center justify-between font-mono text-[11px] text-fg-subtle pt-1">
                  <span>{{ verifyRuns }} transitions · 0 violations</span>
                  <span>ddmin shrinker</span>
                </div>
              </div>
            </ClientOnly>

            <div class="flex items-center justify-between text-xs text-fg-subtle">
              <span class="font-mono text-[11px] truncate">{{ activePillar.install }}</span>
              <NuxtLink :to="activePillar.docTo" class="sm:hidden font-medium text-fg">Docs →</NuxtLink>
            </div>
          </div>

          <!-- Right: Crisp 100% legible Vesper / Vitesse syntax-highlighted code -->
          <div class="lg:col-span-7 flex flex-col bg-bg-subtle/40 dark:bg-[#0d0d0f]">
            <div class="flex items-center justify-between gap-2 px-4 h-10 border-b border-border text-xs">
              <span class="font-mono text-[11.5px] text-fg-muted">{{ activePillar.fileName }}</span>
              <button
                type="button"
                class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-border bg-bg-elevated font-mono text-[11px] text-fg-muted hover:text-fg hover:border-border-strong transition-colors cursor-pointer active:scale-[0.97]"
                @click="copyCode"
              >
                {{ copiedCode ? 'Copied' : 'Copy code' }}
              </button>
            </div>

            <div class="flex-1 p-5 overflow-x-auto flex items-center min-h-82">
              <div
                v-if="highlighted"
                class="w-full text-[12.5px] leading-[1.65] [&_pre]:m-0 [&_pre]:p-0 [&_pre]:bg-transparent!"
                v-html="highlighted"
              />
              <pre v-else class="m-0 font-mono text-[12.5px] leading-[1.65] text-fg-muted"><code>{{ codeSnippet }}</code></pre>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
