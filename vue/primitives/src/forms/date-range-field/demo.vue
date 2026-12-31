<script setup lang="ts">
import type { DateRangeValue } from './index';
import { toIsoDate } from '@robonen/stdlib';
import { ref } from 'vue';
import { DateRangeFieldRoot, DateRangeFieldSegment } from './index';

const trip = ref<DateRangeValue>({
  start: new Date(2026, 6, 10),
  end: new Date(2026, 6, 18),
});
</script>

<template>
  <div class="demo-card flex flex-col gap-2.5 p-5 text-fg">
    <span class="demo-label">Trip dates</span>

    <DateRangeFieldRoot
      v-model="trip"
      aria-label="Trip dates"
      locale="en-US"
      class="inline-flex w-fit items-center gap-1 rounded-lg border border-border bg-bg px-3 py-2 font-mono text-sm focus-within:border-accent focus-within:ring-2 focus-within:ring-ring data-[invalid]:border-red-500"
      v-slot="{ segments, isInvalid }"
    >
      <DateRangeFieldSegment
        v-for="(seg, i) in segments.start"
        :key="`s-${seg.part}-${i}`"
        type="start"
        :part="seg.part"
        class="rounded px-0.5 tabular-nums outline-none focus:bg-accent focus:text-accent-fg data-[segment=literal]:text-fg-subtle"
      >
        {{ seg.value }}
      </DateRangeFieldSegment>
      <span aria-hidden="true" class="px-1.5 text-fg-subtle">→</span>
      <DateRangeFieldSegment
        v-for="(seg, i) in segments.end"
        :key="`e-${seg.part}-${i}`"
        type="end"
        :part="seg.part"
        class="rounded px-0.5 tabular-nums outline-none focus:bg-accent focus:text-accent-fg data-[segment=literal]:text-fg-subtle"
      >
        {{ seg.value }}
      </DateRangeFieldSegment>
      <span v-if="isInvalid" class="ml-2 font-sans text-xs font-medium text-red-600 dark:text-red-400">Invalid range</span>
    </DateRangeFieldRoot>

    <div class="font-mono text-xs text-fg-muted">
      {{ trip.start ? toIsoDate(trip.start) : '—' }} → {{ trip.end ? toIsoDate(trip.end) : '—' }}
    </div>
  </div>
</template>
