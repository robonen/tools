<script setup lang="ts">
import {
  SliderRange,
  SliderRoot,
  SliderThumb,
  SliderTrack,
} from '@robonen/primitives';

type ClientId = 'terminal' | 'antigravity' | 'claude' | 'cursor' | 'codex';

const activeClient = ref<ClientId>('terminal');
const copied = ref(false);
let timer: ReturnType<typeof setTimeout> | undefined;

const mcpUrl = useMcpUrl();

const clients = computed<Record<ClientId, { label: string; dot?: string; code: string }>>(() => ({
  terminal: {
    label: '>_ Terminal',
    code: 'pnpm add @robonen/primitives @robonen/vue',
  },
  antigravity: {
    label: 'Antigravity',
    dot: '#38bdf8',
    code: `{"mcpServers":{"robonen-docs":{"serverUrl":"${mcpUrl.value}"}}}`,
  },
  claude: {
    label: 'Claude Code',
    dot: '#fb923c',
    code: `claude mcp add --transport http robonen-docs ${mcpUrl.value}`,
  },
  cursor: {
    label: 'Cursor',
    dot: '#34d399',
    code: `{"mcpServers":{"robonen-docs":{"url":"${mcpUrl.value}"}}}`,
  },
  codex: {
    label: 'Codex',
    dot: '#a78bfa',
    code: `[mcp_servers.robonen-docs]\nurl = "${mcpUrl.value}"`,
  },
}));

const current = computed(() => clients.value[activeClient.value]);

// Right card: Real interactive OKLCH Color Studio powered by @robonen/primitives Slider
const hue = ref([28]);
const chroma = ref([19]);
const showCode = ref(false);

const presets = [
  { name: 'Ember', h: 28, c: 19, orb: 'linear-gradient(135deg, #431407 0%, #ea580c 55%, #fed7aa 100%)' },
  { name: 'Ocean', h: 235, c: 17, orb: 'linear-gradient(135deg, #082f49 0%, #0284c7 55%, #bae6fd 100%)' },
  { name: 'Crimson', h: 355, c: 20, orb: 'linear-gradient(135deg, #450a0a 0%, #e11d48 55%, #fecdd3 100%)' },
  { name: 'Jade', h: 162, c: 16, orb: 'linear-gradient(135deg, #064e3b 0%, #10b981 55%, #a7f3d0 100%)' },
];

const oklchString = computed(() => {
  const h = hue.value[0] ?? 28;
  const c = ((chroma.value[0] ?? 19) / 100).toFixed(2);
  return `oklch(0.68 ${c} ${h})`;
});

const dynamicGradient = computed(() => {
  const h = hue.value[0] ?? 28;
  const c = (chroma.value[0] ?? 19) / 100;
  const cLow = (c * 0.45).toFixed(3);
  const cMid = c.toFixed(3);
  const cDeep = (c * 0.72).toFixed(3);
  return `radial-gradient(ellipse 115% 95% at 90% 14%, oklch(0.89 ${cLow} ${h}) 0%, oklch(0.66 ${cMid} ${h}) 30%, oklch(0.40 ${cDeep} ${h}) 60%, oklch(0.14 0.02 ${h}) 96%)`;
});

const colorSnippet = computed(() => `<script setup lang="ts">
import { ColorAreaRoot, ColorAreaThumb, ColorPickerRoot, HueSliderRoot } from '@robonen/primitives';

const accent = ref('${oklchString.value}');
</${'script'}>

<template>
  <ColorPickerRoot v-model="accent">
    <ColorAreaRoot><ColorAreaThumb /></ColorAreaRoot>
    <HueSliderRoot />
  </ColorPickerRoot>
</template>`);

const { highlight } = useShiki();
const highlighted = ref('');

async function renderCode() {
  highlighted.value = await highlight(colorSnippet.value, 'vue');
}

onMounted(renderCode);
watch(colorSnippet, renderCode);

async function copyConfig() {
  try {
    await navigator.clipboard.writeText(current.value.code);
    copied.value = true;
    clearTimeout(timer);
    timer = setTimeout(() => {
      copied.value = false;
    }, 1500);
  }
  catch { /* clipboard unavailable */ }
}

onUnmounted(() => clearTimeout(timer));
</script>

<template>
  <section class="mx-auto max-w-6xl px-4 sm:px-6 pb-24">
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
      <!-- Left: One command, your code -->
      <div class="lg:col-span-6">
        <h2 class="text-2xl sm:text-3xl font-semibold tracking-[-0.03em] text-fg">
          One command, your code
        </h2>

        <p class="mt-2.5 text-sm text-fg-muted leading-relaxed max-w-md">
          Install any package from your terminal or connect your AI agent straight to the built-in MCP server
        </p>

        <div class="mt-5 flex flex-wrap items-center gap-2.5">
          <NuxtLink
            to="/primitives"
            class="inline-flex items-center gap-1.5 h-9 px-4 rounded-full border border-border-strong bg-bg-elevated text-xs font-medium text-fg hover:bg-bg-inset transition-colors"
          >
            Installation guide
            <span aria-hidden="true">→</span>
          </NuxtLink>
          <NuxtLink
            to="/get-started/mcp"
            class="inline-flex items-center gap-1.5 h-9 px-4 rounded-full border border-border bg-bg-subtle text-xs font-medium text-fg-muted hover:text-fg hover:border-border-strong transition-colors"
          >
            Set up MCP
            <span aria-hidden="true">→</span>
          </NuxtLink>
        </div>

        <div class="mt-6 rounded-2xl border border-border bg-bg-elevated overflow-hidden" style="box-shadow: var(--shadow-card)">
          <div class="flex items-center gap-1 px-2.5 py-2 border-b border-border bg-bg-subtle/70 overflow-x-auto" role="tablist" aria-label="Install or MCP client">
            <button
              v-for="(cfg, id) in clients"
              :key="id"
              type="button"
              role="tab"
              :aria-selected="activeClient === id"
              :class="[
                'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs transition-colors cursor-pointer shrink-0',
                activeClient === id
                  ? 'bg-bg-inset text-fg font-medium border border-border-strong'
                  : 'text-fg-muted hover:text-fg border border-transparent',
              ]"
              @click="activeClient = id as ClientId"
            >
              <span
                v-if="cfg.dot"
                class="w-2 h-2 rounded-full shrink-0"
                :style="{ backgroundColor: cfg.dot }"
              />
              <span>{{ cfg.label }}</span>
            </button>
          </div>

          <div class="flex items-center justify-between gap-3 px-4 py-4 bg-bg-elevated">
            <code class="font-mono text-xs text-fg overflow-x-auto whitespace-pre">{{ current.code }}</code>
            <button
              type="button"
              class="shrink-0 inline-flex items-center justify-center px-2.5 py-1 rounded-lg border border-border bg-bg-subtle font-mono text-[11px] text-fg-muted hover:text-fg hover:border-border-strong transition-colors cursor-pointer active:scale-[0.97]"
              title="Copy command"
              @click="copyConfig"
            >
              {{ copied ? 'Copied' : 'Copy' }}
            </button>
          </div>
        </div>
      </div>

      <!-- Right: Live Interactive OKLCH Color Studio -->
      <div class="lg:col-span-6">
        <div
          class="rounded-2xl border border-black/10 dark:border-white/10 bg-[#111113] overflow-hidden text-zinc-100"
          style="box-shadow: var(--shadow-panel)"
        >
          <div class="relative h-64 sm:h-72 overflow-hidden">
            <div
              v-show="!showCode"
              class="absolute inset-0"
              :style="{ background: dynamicGradient }"
            />

            <div
              v-show="!showCode"
              class="pointer-events-none absolute inset-0 opacity-20 mix-blend-overlay"
              style="background-image: radial-gradient(rgba(255,255,255,0.35) 1px, transparent 0); background-size: 3px 3px"
            />

            <!-- Live interactive OKLCH sliders floating cleanly at bottom-left of stage -->
            <ClientOnly>
              <div
                v-show="!showCode"
                class="absolute inset-x-4 bottom-4 rounded-xl border border-white/14 bg-black/55 backdrop-blur-lg px-4 py-3 grid grid-cols-1 sm:grid-cols-2 gap-3"
              >
                <div class="flex items-center gap-2.5">
                  <span class="font-mono text-[10.5px] text-zinc-300 w-10">Hue</span>
                  <SliderRoot
                    v-model="hue"
                    :min="0"
                    :max="360"
                    aria-label="OKLCH Hue"
                    class="relative flex items-center select-none touch-none flex-1 h-4"
                  >
                    <SliderTrack class="relative grow h-1 rounded-full bg-white/20 overflow-hidden">
                      <SliderRange class="absolute h-full bg-white rounded-full" />
                    </SliderTrack>
                    <SliderThumb
                      aria-label="OKLCH Hue"
                      class="absolute block w-3.5 h-3.5 -translate-x-1/2 rounded-full bg-white shadow-sm focus:outline-none cursor-grab active:cursor-grabbing"
                    />
                  </SliderRoot>
                  <span class="font-mono text-[10.5px] tabular-nums text-zinc-300 w-7 text-right">{{ hue[0] }}°</span>
                </div>

                <div class="flex items-center gap-2.5">
                  <span class="font-mono text-[10.5px] text-zinc-300 w-12">Chroma</span>
                  <SliderRoot
                    v-model="chroma"
                    :min="0"
                    :max="28"
                    aria-label="OKLCH Chroma"
                    class="relative flex items-center select-none touch-none flex-1 h-4"
                  >
                    <SliderTrack class="relative grow h-1 rounded-full bg-white/20 overflow-hidden">
                      <SliderRange class="absolute h-full bg-white rounded-full" />
                    </SliderTrack>
                    <SliderThumb
                      aria-label="OKLCH Chroma"
                      class="absolute block w-3.5 h-3.5 -translate-x-1/2 rounded-full bg-white shadow-sm focus:outline-none cursor-grab active:cursor-grabbing"
                    />
                  </SliderRoot>
                  <span class="font-mono text-[10.5px] tabular-nums text-zinc-300 w-9 text-right">0.{{ String(chroma[0] ?? 19).padStart(2, '0') }}</span>
                </div>
              </div>
            </ClientOnly>

            <div
              v-if="showCode"
              class="absolute inset-0 p-6 bg-[#101012] flex items-center overflow-x-auto"
            >
              <div
                v-if="highlighted"
                class="w-full text-xs leading-relaxed [&_pre]:m-0 [&_pre]:p-0 [&_pre]:bg-transparent!"
                v-html="highlighted"
              />
            </div>
          </div>

          <!-- Bottom studio bar -->
          <div class="px-4 h-12 border-t border-white/8 bg-[#111113] flex items-center justify-between gap-3">
            <NuxtLink
              to="/primitives/color-picker"
              class="font-mono text-[11.5px] text-zinc-300 hover:text-white transition-colors inline-flex items-center gap-1.5 truncate"
            >
              <span>{{ oklchString }}</span>
              <span class="text-zinc-500">↗</span>
            </NuxtLink>

            <div class="flex items-center gap-3 shrink-0">
              <div class="flex items-center gap-1.5" role="tablist" aria-label="Color preset">
                <button
                  v-for="p in presets"
                  :key="p.name"
                  type="button"
                  role="tab"
                  :aria-label="p.name"
                  :aria-selected="hue[0] === p.h && chroma[0] === p.c"
                  :class="[
                    'w-4.5 h-4.5 rounded-full transition-transform cursor-pointer',
                    hue[0] === p.h && chroma[0] === p.c ? 'ring-2 ring-white scale-110' : 'opacity-70 hover:opacity-100',
                  ]"
                  :style="{ background: p.orb }"
                  @click="hue = [p.h]; chroma = [p.c]; showCode = false"
                />
              </div>

              <button
                type="button"
                class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-white/12 bg-white/6 font-mono text-[11px] text-zinc-200 hover:bg-white/12 transition-colors cursor-pointer"
                @click="showCode = !showCode"
              >
                &lt;/&gt; {{ showCode ? 'Preview' : 'Code' }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
