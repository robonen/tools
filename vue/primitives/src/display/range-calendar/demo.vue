<script setup lang="ts">
import type { DateRangeValue } from '../../forms/date-range-field';
import { toIsoDate } from '@robonen/stdlib';
import { computed, ref } from 'vue';
import {
  RangeCalendarCellTrigger,
  RangeCalendarNext,
  RangeCalendarPrev,
  RangeCalendarRoot,
} from './index';

const range = ref<DateRangeValue>({
  start: new Date(2026, 5, 10),
  end: new Date(2026, 5, 16),
});

const nights = computed(() => {
  if (!range.value.start || !range.value.end)
    return 0;
  return Math.max(0, Math.round((range.value.end.getTime() - range.value.start.getTime()) / 86_400_000));
});
</script>

<template>
  <div class="demo-card w-fit space-y-3 p-4 text-fg">
    <RangeCalendarRoot
      v-model="range"
      aria-label="Booking dates"
      :default-placeholder="new Date(2026, 5, 1)"
      v-slot="{ grid, weekDays, heading }"
    >
      <div class="mb-3 flex items-center justify-between gap-2">
        <RangeCalendarPrev class="demo-btn h-7 w-7 p-0 text-sm">
          ‹
        </RangeCalendarPrev>
        <span class="text-sm font-semibold text-fg">{{ heading }}</span>
        <RangeCalendarNext class="demo-btn h-7 w-7 p-0 text-sm">
          ›
        </RangeCalendarNext>
      </div>

      <table v-for="month in grid" :key="month.value.toISOString()" role="grid" class="border-collapse text-center text-xs">
        <thead>
          <tr>
            <th v-for="day in weekDays" :key="day" class="w-8 pb-1.5 font-mono text-[11px] font-normal text-fg-subtle">
              {{ day }}
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(week, wi) in month.weeks" :key="wi">
            <td v-for="day in week" :key="day.toISOString()" class="p-0.5">
              <RangeCalendarCellTrigger
                :date="day"
                :month="month.value"
                class="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md font-mono text-xs text-fg outline-none transition-colors hover:bg-bg-inset focus-visible:ring-2 focus-visible:ring-ring data-[outside-view]:opacity-35 data-[selected]:bg-accent-subtle data-[selected]:text-accent-text data-[highlighted]:bg-accent-subtle/60 data-[selection-start]:bg-accent data-[selection-start]:font-semibold data-[selection-start]:text-accent-fg data-[selection-end]:bg-accent data-[selection-end]:font-semibold data-[selection-end]:text-accent-fg"
              />
            </td>
          </tr>
        </tbody>
      </table>
    </RangeCalendarRoot>

    <div class="flex items-center justify-between gap-3 border-t border-border pt-2.5 font-mono text-xs text-fg-muted">
      <span>{{ range.start ? toIsoDate(range.start) : '—' }} → {{ range.end ? toIsoDate(range.end) : '—' }}</span>
      <span v-if="nights > 0" class="demo-badge tabular-nums">{{ nights }}d</span>
    </div>
  </div>
</template>
