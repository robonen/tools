<script setup lang="ts">
import {
  AccordionContent,
  AccordionHeader,
  AccordionItem,
  AccordionRoot,
  AccordionTrigger,
  SliderRange,
  SliderRoot,
  SliderThumb,
  SliderTrack,
  SwitchRoot,
  SwitchThumb,
  TabsContent,
  TabsList,
  TabsRoot,
  TabsTrigger,
} from '@robonen/primitives';

// Card 1: Live Signal Mixer
const mixerActive = ref(true);
const drive = ref([72]);
const spread = ref([48]);

const bars = computed(() => {
  const d = (drive.value[0] ?? 70) / 100;
  const s = (spread.value[0] ?? 50) / 100;
  return Array.from({ length: 18 }, (_, i) => {
    if (!mixerActive.value) return 14;
    const norm = (i - 8.5) / 8.5;
    const bell = Math.exp(-(norm * norm) / Math.max(0.14, s * 0.9));
    const ripple = 0.82 + 0.18 * Math.cos(i * 1.3);
    return Math.round(16 + 80 * d * bell * ripple);
  });
});

// Card 2: Live Render Layer Tabs
const layerTab = ref('vapor');

// Card 3: Live Accordion
const openAcc = ref<string | undefined>('fenwick');
const accItems = [
  {
    id: 'fenwick',
    title: '10,000-slide Fenwick Carousel',
    body: 'O(log N) prefix-sum virtualizer with dynamic slide heights and RTL.',
  },
  {
    id: 'agent',
    title: 'AI Agent Bridge',
    body: 'Semantic action discovery and transactional DOM observation for LLMs.',
  },
  {
    id: 'verify',
    title: 'BFS Invariant Model Checker',
    body: 'Exhaustive roving-tabindex, selection, and reactivity fanout proofs.',
  },
];
</script>

<template>
  <section class="mx-auto max-w-6xl px-4 sm:px-6 pb-24">
    <div class="flex items-center justify-between gap-4 mb-8 flex-wrap">
      <h2 class="text-2xl sm:text-3xl font-semibold tracking-[-0.03em] text-fg">
        See them in action
      </h2>

      <NuxtLink
        to="/primitives"
        class="inline-flex items-center gap-1.5 h-9 px-4 rounded-full border border-border bg-bg-elevated text-xs font-medium text-fg hover:border-border-strong hover:bg-bg-inset transition-colors"
      >
        Browse all 91 primitives
        <span aria-hidden="true">→</span>
      </NuxtLink>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <!-- Live Card 1: Switch + Dual Slider Equalizer -->
      <div class="bento-card rounded-2xl border border-border p-5 flex flex-col justify-between gap-5">
        <ClientOnly>
          <div class="space-y-4">
            <!-- Visualizer stage -->
            <div class="h-24 px-4 rounded-xl border border-border bg-bg-subtle flex items-end justify-between gap-1 py-3">
              <span
                v-for="(h, idx) in bars"
                :key="idx"
                class="flex-1 rounded-full bg-fg transition-[height,opacity] duration-150"
                :style="{ height: `${h}%`, opacity: mixerActive ? 0.25 + (h / 135) : 0.18 }"
              />
            </div>

            <div class="flex items-center justify-between">
              <span class="text-xs font-medium text-fg-muted">Bypass / Active</span>
              <SwitchRoot
                v-model="mixerActive"
                aria-label="Toggle signal mixer"
                class="w-9 h-5 rounded-full bg-bg-inset border border-border p-0.5 transition-colors data-[state=checked]:bg-accent data-[state=checked]:border-accent cursor-pointer"
              >
                <SwitchThumb class="block w-3.5 h-3.5 rounded-full bg-bg shadow-2xs transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] data-[state=checked]:translate-x-4 data-[state=checked]:bg-accent-fg" />
              </SwitchRoot>
            </div>

            <div class="space-y-2.5">
              <div class="flex items-center gap-3">
                <span class="w-12 font-mono text-[11px] text-fg-subtle">Drive</span>
                <SliderRoot
                  v-model="drive"
                  :disabled="!mixerActive"
                  aria-label="Drive"
                  class="relative flex items-center select-none touch-none flex-1 h-5 data-[disabled]:opacity-35"
                >
                  <SliderTrack class="relative grow h-1 rounded-full bg-bg-inset overflow-hidden">
                    <SliderRange class="absolute h-full bg-accent rounded-full" />
                  </SliderTrack>
                  <SliderThumb
                    aria-label="Drive"
                    class="absolute block w-3.5 h-3.5 -translate-x-1/2 rounded-full bg-accent border border-bg shadow-xs focus:outline-none focus:ring-2 focus:ring-ring cursor-grab active:cursor-grabbing"
                  />
                </SliderRoot>
                <span class="w-8 text-right font-mono text-[11px] tabular-nums text-fg-muted">{{ drive[0] }}</span>
              </div>

              <div class="flex items-center gap-3">
                <span class="w-12 font-mono text-[11px] text-fg-subtle">Spread</span>
                <SliderRoot
                  v-model="spread"
                  :disabled="!mixerActive"
                  aria-label="Spread"
                  class="relative flex items-center select-none touch-none flex-1 h-5 data-[disabled]:opacity-35"
                >
                  <SliderTrack class="relative grow h-1 rounded-full bg-bg-inset overflow-hidden">
                    <SliderRange class="absolute h-full bg-accent rounded-full" />
                  </SliderTrack>
                  <SliderThumb
                    aria-label="Spread"
                    class="absolute block w-3.5 h-3.5 -translate-x-1/2 rounded-full bg-accent border border-bg shadow-xs focus:outline-none focus:ring-2 focus:ring-ring cursor-grab active:cursor-grabbing"
                  />
                </SliderRoot>
                <span class="w-8 text-right font-mono text-[11px] tabular-nums text-fg-muted">{{ spread[0] }}</span>
              </div>
            </div>
          </div>
        </ClientOnly>

        <div class="flex items-center justify-between pt-3 border-t border-border text-xs">
          <span class="font-medium text-fg">Slider &amp; Switch</span>
          <NuxtLink to="/primitives/slider" class="font-mono text-[11px] text-fg-subtle hover:text-fg transition-colors">
            /primitives/slider →
          </NuxtLink>
        </div>
      </div>

      <!-- Live Card 2: Roving-Tabindex Tabs across SFC / Vapor / L2 -->
      <div class="bento-card rounded-2xl border border-border p-5 flex flex-col justify-between gap-5">
        <ClientOnly>
          <TabsRoot v-model="layerTab" class="space-y-3.5">
            <TabsList
              aria-label="Architecture layer"
              class="grid grid-cols-3 p-1 rounded-xl bg-bg-subtle border border-border text-xs"
            >
              <TabsTrigger
                value="vapor"
                class="py-1.5 rounded-lg font-medium text-fg-muted data-[state=active]:bg-bg-elevated data-[state=active]:text-fg data-[state=active]:shadow-2xs transition-colors cursor-pointer"
              >
                Vapor 3.6
              </TabsTrigger>
              <TabsTrigger
                value="sfc"
                class="py-1.5 rounded-lg font-medium text-fg-muted data-[state=active]:bg-bg-elevated data-[state=active]:text-fg data-[state=active]:shadow-2xs transition-colors cursor-pointer"
              >
                VDOM SFC
              </TabsTrigger>
              <TabsTrigger
                value="l2"
                class="py-1.5 rounded-lg font-medium text-fg-muted data-[state=active]:bg-bg-elevated data-[state=active]:text-fg data-[state=active]:shadow-2xs transition-colors cursor-pointer"
              >
                L2 Hook
              </TabsTrigger>
            </TabsList>

            <TabsContent value="vapor" class="rounded-xl border border-border bg-bg-subtle p-3.5 font-mono text-[11.5px] leading-relaxed text-fg-muted">
              <div class="text-fg mb-1.5">import from '@robonen/primitives/vapor'</div>
              <div class="text-fg-subtle">Direct RenderEffect DOM bindings — zero Virtual DOM diffing overhead.</div>
            </TabsContent>

            <TabsContent value="sfc" class="rounded-xl border border-border bg-bg-subtle p-3.5 font-mono text-[11.5px] leading-relaxed text-fg-muted">
              <div class="text-fg mb-1.5">import from '@robonen/primitives'</div>
              <div class="text-fg-subtle">Polymorphic Primitive parts with as="template" slot merging.</div>
            </TabsContent>

            <TabsContent value="l2" class="rounded-xl border border-border bg-bg-subtle p-3.5 font-mono text-[11.5px] leading-relaxed text-fg-muted">
              <div class="text-fg mb-1.5">const &#123; parts &#125; = useTabs(options)</div>
              <div class="text-fg-subtle">328 headless attribute-bag composables with zero wrapper nodes.</div>
            </TabsContent>
          </TabsRoot>
        </ClientOnly>

        <div class="flex items-center justify-between pt-3 border-t border-border text-xs">
          <span class="font-medium text-fg">Roving Tabs</span>
          <NuxtLink to="/primitives/tabs" class="font-mono text-[11px] text-fg-subtle hover:text-fg transition-colors">
            /primitives/tabs →
          </NuxtLink>
        </div>
      </div>

      <!-- Live Card 3: WAI-ARIA Accordion -->
      <div class="bento-card rounded-2xl border border-border p-5 flex flex-col justify-between gap-5">
        <ClientOnly>
          <AccordionRoot
            v-model="openAcc"
            type="single"
            collapsible
            class="rounded-xl border border-border bg-bg-subtle divide-y divide-border overflow-hidden"
          >
            <AccordionItem
              v-for="item in accItems"
              :key="item.id"
              :value="item.id"
            >
              <AccordionHeader class="m-0">
                <AccordionTrigger class="group w-full flex items-center justify-between gap-2 px-3.5 py-2.5 text-left text-xs font-medium text-fg hover:bg-bg-inset/60 transition-colors cursor-pointer">
                  <span>{{ item.title }}</span>
                  <span class="font-mono text-fg-subtle transition-transform duration-150 group-data-[state=open]:rotate-45">+</span>
                </AccordionTrigger>
              </AccordionHeader>
              <AccordionContent class="px-3.5 pb-3 text-xs text-fg-muted leading-relaxed">
                {{ item.body }}
              </AccordionContent>
            </AccordionItem>
          </AccordionRoot>
        </ClientOnly>

        <div class="flex items-center justify-between pt-3 border-t border-border text-xs">
          <span class="font-medium text-fg">Disclosure &amp; Accordion</span>
          <NuxtLink to="/primitives/accordion" class="font-mono text-[11px] text-fg-subtle hover:text-fg transition-colors">
            /primitives/accordion →
          </NuxtLink>
        </div>
      </div>
    </div>
  </section>
</template>
