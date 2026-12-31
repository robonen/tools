<script setup lang="ts">
import { effectScope, onScopeDispose, ref, watchEffect } from 'vue';
import { useElementSize } from './index';

const target = ref<HTMLElement>();
const padding = ref(16);
const observing = ref(true);

const width = ref(0);
const height = ref(0);

let scope: ReturnType<typeof effectScope> | undefined;

function startObserver() {
  scope?.stop();
  scope = effectScope();
  scope.run(() => {
    const size = useElementSize(target, { width: width.value, height: height.value }, { box: 'border-box' });
    watchEffect(() => {
      width.value = size.width.value;
      height.value = size.height.value;
    });
  });
  observing.value = true;
}

startObserver();

function toggleObserver() {
  if (observing.value) {
    scope?.stop();
    scope = undefined;
    observing.value = false;
  }
  else {
    startObserver();
  }
}

onScopeDispose(() => scope?.stop());

function fmt(n: number) {
  return n.toFixed(0);
}
</script>

<template>
  <div class="demo-stack max-w-md">
    <div class="demo-card p-4 flex flex-col gap-4">
      <div class="flex items-center justify-between">
        <span class="demo-label">ResizeObserver</span>
        <span class="demo-badge">
          <span class="size-1.5 rounded-full" :class="observing ? 'bg-emerald-500' : 'bg-fg-subtle'" />
          {{ observing ? 'Observing' : 'Stopped' }}
        </span>
      </div>

      <!-- Native textarea resize handle makes the element user-resizable. -->
      <textarea
        ref="target"
        readonly
        :style="{ padding: `${padding}px` }"
        class="w-full min-h-24 resize rounded-lg border border-border-strong bg-bg-inset text-sm leading-relaxed text-fg-muted focus:outline-none focus:ring-2 focus:ring-ring"
      >Drag the bottom-right corner to resize me. The width and height update live as the ResizeObserver fires. Border-box sizing includes the padding below.</textarea>

      <div class="grid grid-cols-2 gap-3">
        <div class="rounded-lg border border-border bg-bg-inset p-3 text-center">
          <div class="demo-stat text-3xl">{{ fmt(width) }}</div>
          <div class="text-[10px] uppercase tracking-wide text-fg-subtle">width px</div>
        </div>
        <div class="rounded-lg border border-border bg-bg-inset p-3 text-center">
          <div class="demo-stat text-3xl">{{ fmt(height) }}</div>
          <div class="text-[10px] uppercase tracking-wide text-fg-subtle">height px</div>
        </div>
      </div>
    </div>

    <div class="flex flex-col gap-2">
      <div class="flex items-center justify-between">
        <label class="demo-label" for="size-padding">Padding (border-box)</label>
        <span class="font-mono text-xs tabular-nums text-fg-muted">{{ padding }}px</span>
      </div>
      <input
        id="size-padding"
        v-model.number="padding"
        type="range"
        min="0"
        max="40"
        step="2"
        class="w-full accent-accent cursor-pointer"
      >
    </div>

    <button
      type="button"
      class="demo-btn"
      @click="toggleObserver"
    >
      {{ observing ? 'Pause observer' : 'Resume observer' }}
    </button>

    <p class="text-xs text-fg-subtle">
      With <span class="font-mono">box: 'border-box'</span> the reported size includes padding, so the slider changes the numbers without resizing the element.
    </p>
  </div>
</template>
