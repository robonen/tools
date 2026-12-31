<script setup lang="ts">
import { ref } from 'vue';
import { SliderAreaRoot, SliderAreaThumb } from './index';

const pos = ref({ x: 50, y: 50 });
</script>

<template>
  <div class="demo-card flex w-full max-w-xs flex-col gap-3 p-4 text-fg">
    <div class="flex items-center justify-between">
      <span class="demo-label">Focal point</span>
      <span class="demo-badge font-mono tabular-nums">{{ pos.x }}%, {{ pos.y }}%</span>
    </div>

    <SliderAreaRoot
      v-model="pos"
      :min-x="0"
      :max-x="100"
      :min-y="0"
      :max-y="100"
      class="relative h-44 w-full cursor-crosshair rounded-lg border border-border bg-bg-subtle"
      :style="{
        backgroundImage: `radial-gradient(circle at ${pos.x}% ${pos.y}%, color-mix(in oklch, var(--accent) 28%, transparent), transparent 65%)`,
      }"
    >
      <SliderAreaThumb
        aria-label="Focal point"
        class="h-4.5 w-4.5 cursor-grab rounded-full border-2 border-accent bg-bg-elevated shadow-md outline-none focus-visible:ring-2 focus-visible:ring-ring data-[dragging]:scale-110 data-[dragging]:cursor-grabbing"
      />
    </SliderAreaRoot>

    <div class="flex items-center justify-between text-xs text-fg-subtle">
      <span>Drag or use Arrow keys</span>
      <span class="font-mono">Shift = ×10</span>
    </div>
  </div>
</template>
