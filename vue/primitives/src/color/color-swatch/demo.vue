<script setup lang="ts">
import { ColorSwatch } from './index';

const samples = [
  { label: 'Signal', value: '#e05d28' },
  { label: 'Amber', value: '#f59e0b' },
  { label: 'Emerald', value: '#10b981' },
  { label: 'Cobalt', value: '#3b82f6' },
  { label: '55% Alpha', value: 'rgba(99, 102, 241, 0.55)' },
];
</script>

<template>
  <div class="demo-card flex flex-wrap items-center gap-4 p-4 text-fg">
    <div v-for="sample in samples" :key="sample.label" class="flex flex-col items-center gap-1.5">
      <ColorSwatch
        :value="sample.value"
        class="inline-block h-10 w-10 rounded-lg border border-border shadow-xs"
      />
      <span class="font-mono text-[11px] text-fg-subtle">{{ sample.label }}</span>
    </div>
  </div>
</template>
