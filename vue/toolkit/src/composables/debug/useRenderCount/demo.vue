<script setup lang="ts">
import { ref } from 'vue';
import { useRenderCount } from './index';

// Increments on mount and on every subsequent re-render of this component.
const renderCount = useRenderCount();

// Reactive state — touching any of these triggers a re-render, bumping the count.
const message = ref('Edit me to force a re-render');
const tint = ref(210);

function nudgeTint() {
  tint.value = (tint.value + 40) % 360;
}
</script>

<template>
  <div class="demo-stack max-w-sm">
    <div class="demo-card flex flex-col items-center gap-2 p-4">
      <span class="demo-label">Render count</span>
      <div class="flex items-center gap-2.5">
        <span
          class="size-3 rounded-full ring-2 ring-border transition-colors"
          :style="{ backgroundColor: `oklch(0.64 0.16 ${tint})` }"
        />
        <span class="demo-stat text-3xl">{{ renderCount }}</span>
      </div>
      <span class="text-xs text-fg-subtle">renders since mount</span>
    </div>

    <label class="flex flex-col gap-1">
      <span class="demo-label">Bound input</span>
      <input
        v-model="message"
        type="text"
        placeholder="Type to re-render…"
        class="demo-input"
      >
    </label>

    <p class="rounded-lg border border-border bg-bg-inset p-3 text-sm text-fg">
      {{ message }}
    </p>

    <button
      type="button"
      class="demo-btn"
      @click="nudgeTint"
    >
      Force re-render (shift color)
    </button>
  </div>
</template>
