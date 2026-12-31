<script setup lang="ts">
import { computed, ref } from 'vue';
import { useClamp } from './index';

const DOMAIN_MIN = -50;
const DOMAIN_MAX = 150;
const DOMAIN_SPAN = DOMAIN_MAX - DOMAIN_MIN;

const min = ref(20);
const max = ref(80);
const raw = ref(50);

// useClamp returns a WritableComputedRef when given a ref: writing through it
// clamps the underlying value back into [min, max].
const clamped = useClamp(raw, min, max);

function toPct(v: number) {
  return Math.min(100, Math.max(0, ((v - DOMAIN_MIN) / DOMAIN_SPAN) * 100));
}

const rangeStyle = computed(() => {
  const left = toPct(Math.min(min.value, max.value));
  const right = toPct(Math.max(min.value, max.value));
  return { left: `${left}%`, width: `${Math.max(0, right - left)}%` };
});

const thumbLeft = computed(() => `${toPct(clamped.value)}%`);

const presets = [-30, 0, 50, 100, 130];
</script>

<template>
  <div class="demo-stack max-w-sm">
    <div class="demo-card p-4 flex flex-col gap-4">
      <div class="flex items-end justify-between">
        <span class="demo-label">Clamped</span>
        <span class="demo-stat text-3xl">{{ clamped }}</span>
      </div>

      <div class="flex flex-col gap-1.5">
        <div class="flex items-center justify-between font-mono text-xs text-fg-muted">
          <span>min {{ min }}</span>
          <span class="text-fg-subtle">domain [−50, 150]</span>
          <span>max {{ max }}</span>
        </div>
        <div class="relative mx-1.5 h-2 rounded-full bg-bg-inset">
          <div
            class="absolute top-0 h-2 rounded-full bg-fg/20"
            :style="rangeStyle"
          />
          <div
            class="absolute -top-1 size-4 -translate-x-1/2 rounded-full border-2 border-bg-elevated bg-accent shadow-xs transition-[left]"
            :style="{ left: thumbLeft }"
          />
        </div>
      </div>
    </div>

    <div class="demo-card p-4 flex flex-col gap-4">
      <label class="flex flex-col gap-1.5">
        <span class="demo-label">Input value</span>
        <input
          v-model.number="raw"
          type="range"
          min="-50"
          max="150"
          class="w-full accent-accent"
        >
        <span class="font-mono text-sm tabular-nums text-fg-muted">raw = {{ raw }}</span>
      </label>

      <div class="grid grid-cols-2 gap-3">
        <label class="flex flex-col gap-1">
          <span class="demo-label">Min</span>
          <input
            v-model.number="min"
            type="number"
            class="w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm text-fg transition focus:border-accent focus:outline-none focus:ring-2 focus:ring-ring"
          >
        </label>
        <label class="flex flex-col gap-1">
          <span class="demo-label">Max</span>
          <input
            v-model.number="max"
            type="number"
            class="w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm text-fg transition focus:border-accent focus:outline-none focus:ring-2 focus:ring-ring"
          >
        </label>
      </div>

      <div class="flex flex-wrap gap-2">
        <button
          v-for="p in presets"
          :key="p"
          type="button"
          class="demo-btn"
          @click="clamped = p"
        >
          set {{ p }}
        </button>
      </div>
      <p class="text-xs text-fg-subtle">
        The buttons write straight through the clamped ref &mdash; values outside the range snap to the nearest bound.
      </p>
    </div>
  </div>
</template>
