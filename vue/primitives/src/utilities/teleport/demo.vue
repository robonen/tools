<script setup lang="ts">
import { Portal } from '@robonen/primitives';
import { ref } from 'vue';

const portaled = ref(true);
const targetEl = ref<HTMLElement | null>(null);
</script>

<template>
  <div class="flex w-full max-w-md flex-col gap-3 text-fg">
    <div class="demo-card space-y-3 p-4">
      <div class="flex items-center justify-between gap-3">
        <span class="text-sm font-semibold">Source container (`overflow-hidden`)</span>
        <button type="button" class="demo-btn text-xs" @click="portaled = !portaled">
          {{ portaled ? 'Render in-place' : 'Teleport to slot' }}
        </button>
      </div>

      <div class="h-14 overflow-hidden rounded-lg border border-border bg-bg-subtle p-2.5 text-xs text-fg-muted">
        <span>Clipped parent box.</span>
        <Portal :to="targetEl" :disabled="!portaled" defer>
          <div class="mt-1 inline-flex items-center gap-2 rounded-md bg-accent px-2.5 py-1 text-xs font-medium text-accent-fg shadow-xs">
            <span>Portaled badge</span>
            <span class="font-mono text-[10px] opacity-75">{{ portaled ? 'teleported' : 'in-place' }}</span>
          </div>
        </Portal>
      </div>
    </div>

    <div
      ref="targetEl"
      class="demo-card flex min-h-14 items-center justify-between gap-3 border-dashed p-4 text-xs text-fg-subtle"
    >
      <span>External portal target</span>
    </div>
  </div>
</template>
