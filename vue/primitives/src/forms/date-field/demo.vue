<script setup lang="ts">
import { toIsoDate } from '@robonen/stdlib';
import { ref } from 'vue';
import { DateFieldRoot, DateFieldSegment } from './index';

const date = ref<Date | null>(new Date(2026, 5, 15));
</script>

<template>
  <div class="demo-card flex flex-col gap-2.5 p-5 text-fg">
    <span class="demo-label">Birthday (en-US)</span>

    <DateFieldRoot
      v-model="date"
      aria-label="Birthday"
      locale="en-US"
      class="inline-flex w-fit items-center rounded-lg border border-border bg-bg px-3 py-2 font-mono text-sm focus-within:border-accent focus-within:ring-2 focus-within:ring-ring"
      v-slot="{ segments }"
    >
      <DateFieldSegment
        v-for="(seg, i) in segments"
        :key="`${seg.part}-${i}`"
        :part="seg.part"
        class="rounded px-0.5 tabular-nums outline-none focus:bg-accent focus:text-accent-fg data-[placeholder]:text-fg-subtle data-[segment=literal]:text-fg-subtle"
      >
        {{ seg.value }}
      </DateFieldSegment>
    </DateFieldRoot>

    <div class="flex items-center justify-between gap-4 font-mono text-xs text-fg-muted">
      <span>ISO: {{ date ? toIsoDate(date) : 'empty' }}</span>
      <span class="text-fg-subtle">↑↓ or type digits</span>
    </div>
  </div>
</template>
