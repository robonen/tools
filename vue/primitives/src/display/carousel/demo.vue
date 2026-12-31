<script setup lang="ts">
import { ref } from 'vue';
import {
  CarouselAutoplayToggle,
  CarouselIndicator,
  CarouselNext,
  CarouselPrev,
  CarouselRoot,
  CarouselSlide,
  CarouselTrack,
  CarouselViewport,
  CarouselVirtualizer,
} from './index';

const active = ref(0);
const virtualActive = ref(0);

const featured = [
  { title: 'Zero-overhead Vapor', tag: 'Vue 3.6', desc: 'Fine-grained DOM updates without VDOM diffing.' },
  { title: 'WAI-ARIA Keyboard', tag: 'A11y', desc: 'Arrow keys, Home/End, RTL & reduced-motion aware.' },
  { title: 'Fenwick Virtualizer', tag: 'O(log N)', desc: 'Dynamic slide sizes across 10,000+ slides.' },
  { title: 'Agent Bridge', tag: 'AI-ready', desc: 'Structured snapshot & programmatic actions.' },
  { title: 'Headless Parts', tag: 'L2', desc: 'Style every slot with any CSS system.' },
];

const hugeItems = Array.from({ length: 10000 }, (_, i) => ({
  id: i,
  title: `Slide #${i + 1}`,
  group: `Batch ${Math.floor(i / 100) + 1}`,
}));
</script>

<template>
  <div class="w-full max-w-2xl space-y-5 text-fg">
    <CarouselRoot
      v-model="active"
      aria-label="Featured cards"
      loop
      :autoplay="{ delay: 4500, pauseOnHover: true }"
      class="demo-card space-y-3 p-4"
      v-slot="{ activeIndex, totalCount, isPlaying }"
    >
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2">
          <span class="demo-label">Loop + autoplay</span>
          <span class="demo-badge font-mono tabular-nums">{{ activeIndex + 1 }} / {{ totalCount }}</span>
        </div>
        <div class="flex flex-wrap items-center gap-1.5">
          <CarouselAutoplayToggle class="demo-btn px-2.5 py-1 text-xs">
            {{ isPlaying ? 'Pause' : 'Play' }}
          </CarouselAutoplayToggle>
          <CarouselPrev class="demo-btn px-2.5 py-1 text-xs disabled:opacity-40">
            Prev
          </CarouselPrev>
          <CarouselNext class="demo-btn px-2.5 py-1 text-xs disabled:opacity-40">
            Next
          </CarouselNext>
        </div>
      </div>

      <CarouselViewport class="rounded-lg border border-border bg-bg-subtle">
        <CarouselTrack class="gap-3 p-3">
          <CarouselSlide
            v-for="(card, idx) in featured"
            :key="card.title"
            class="flex h-32 w-full flex-col justify-between rounded-lg border border-border bg-bg-elevated p-4 transition data-[active]:border-accent data-[active]:ring-2 data-[active]:ring-ring"
          >
            <div class="flex items-center justify-between">
              <span class="demo-badge font-mono text-[11px] text-accent-text">{{ card.tag }}</span>
              <span class="font-mono text-xs text-fg-subtle tabular-nums">0{{ idx + 1 }}</span>
            </div>
            <div>
              <div class="font-semibold text-fg">{{ card.title }}</div>
              <p class="mt-0.5 text-xs text-fg-muted">{{ card.desc }}</p>
            </div>
          </CarouselSlide>
        </CarouselTrack>
      </CarouselViewport>

      <div class="flex justify-center gap-1.5 pt-0.5">
        <CarouselIndicator
          v-for="i in featured.length"
          :key="i"
          :index="i - 1"
          class="h-2 w-2 cursor-pointer rounded-full bg-border-strong transition-all duration-200 hover:bg-fg-subtle data-[active]:w-6 data-[active]:bg-accent"
        />
      </div>
    </CarouselRoot>

    <CarouselRoot
      v-model="virtualActive"
      aria-label="10,000-slide virtualized carousel"
      class="demo-card space-y-3 p-4"
      v-slot="{ activeIndex, totalCount }"
    >
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2">
          <span class="demo-label">Virtualized</span>
          <span class="demo-badge font-mono tabular-nums">#{{ activeIndex + 1 }} / {{ totalCount.toLocaleString() }}</span>
        </div>
        <div class="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            class="demo-btn px-2 py-1 font-mono text-xs"
            @click="virtualActive = 0"
          >
            #1
          </button>
          <button
            type="button"
            class="demo-btn px-2 py-1 font-mono text-xs text-accent-text"
            @click="virtualActive = 4999"
          >
            Jump #5000
          </button>
          <button
            type="button"
            class="demo-btn px-2 py-1 font-mono text-xs"
            @click="virtualActive = 9999"
          >
            #10k
          </button>
          <CarouselPrev class="demo-btn px-2 py-1 text-xs disabled:opacity-40">
            Prev
          </CarouselPrev>
          <CarouselNext class="demo-btn px-2 py-1 text-xs disabled:opacity-40">
            Next
          </CarouselNext>
        </div>
      </div>

      <CarouselViewport style="height: 144px; max-width: 640px" class="h-36 rounded-lg border border-border bg-bg-subtle">
        <CarouselVirtualizer
          :items="hugeItems"
          :estimate-size="220"
          :gap="12"
          :overscan="3"
          :get-item-key="item => item.id"
          v-slot="{ item, isActive }"
        >
          <div
            style="width: 220px; height: 128px"
            class="flex h-32 w-[220px] flex-col justify-between rounded-lg border bg-bg-elevated p-3.5 transition-colors"
            :class="isActive ? 'border-accent ring-2 ring-ring' : 'border-border'"
          >
            <span class="font-mono text-[11px] text-fg-subtle">{{ item.group }}</span>
            <div>
              <div class="font-mono text-sm font-semibold text-fg">{{ item.title }}</div>
              <div class="text-[11px] text-fg-muted">O(log N) Fenwick tree</div>
            </div>
          </div>
        </CarouselVirtualizer>
      </CarouselViewport>
    </CarouselRoot>
  </div>
</template>
