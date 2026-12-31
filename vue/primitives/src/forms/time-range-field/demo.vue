<script setup lang="ts">
import type { TimeRangeValue } from './index';
import { formatIsoTime } from '@robonen/stdlib';
import { ref } from 'vue';
import { TimeRangeFieldRoot, TimeRangeFieldSegment } from './index';

const hours = ref<TimeRangeValue>({
  start: { hour: 9, minute: 0 },
  end: { hour: 17, minute: 30 },
});
</script>

<template>
  <div class="demo-card flex flex-col gap-2.5 p-5 text-fg">
    <span class="demo-label">Working hours (24h)</span>

    <TimeRangeFieldRoot
      v-model="hours"
      aria-label="Working hours"
      :hour-cycle="24"
      class="inline-flex w-fit items-center gap-1 rounded-lg border border-border bg-bg px-3 py-2 font-mono text-sm focus-within:border-accent focus-within:ring-2 focus-within:ring-ring data-[invalid]:border-red-500"
      v-slot="{ segments, isInvalid }"
    >
      <TimeRangeFieldSegment
        v-for="(seg, i) in segments.start"
        :key="`s-${seg.part}-${i}`"
        type="start"
        :part="seg.part"
        class="rounded px-0.5 tabular-nums outline-none focus:bg-accent focus:text-accent-fg data-[segment=literal]:text-fg-subtle"
      >
        {{ seg.value }}
      </TimeRangeFieldSegment>
      <span aria-hidden="true" class="px-1.5 text-fg-subtle">→</span>
      <TimeRangeFieldSegment
        v-for="(seg, i) in segments.end"
        :key="`e-${seg.part}-${i}`"
        type="end"
        :part="seg.part"
        class="rounded px-0.5 tabular-nums outline-none focus:bg-accent focus:text-accent-fg data-[segment=literal]:text-fg-subtle"
      >
        {{ seg.value }}
      </TimeRangeFieldSegment>
      <span v-if="isInvalid" class="ml-2 font-sans text-xs font-medium text-red-600 dark:text-red-400">Invalid range</span>
    </TimeRangeFieldRoot>

    <div class="font-mono text-xs text-fg-muted">
      {{ formatIsoTime(hours.start) || '—' }} → {{ formatIsoTime(hours.end) || '—' }}
    </div>
  </div>
</template>
