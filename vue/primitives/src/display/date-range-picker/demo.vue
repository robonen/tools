<script setup lang="ts">
import type { DateRangeValue } from '../../forms/date-range-field';
import { toIsoDate } from '@robonen/stdlib';
import { ref } from 'vue';
import { DateRangeFieldSegment } from '../../forms/date-range-field';
import { RangeCalendarCellTrigger, RangeCalendarNext, RangeCalendarPrev } from '../range-calendar';
import { DateRangePickerContent, DateRangePickerRoot, DateRangePickerTrigger } from './index';

const stay = ref<DateRangeValue>({
  start: new Date(2026, 6, 4),
  end: new Date(2026, 6, 11),
});
</script>

<template>
  <div class="demo-card flex flex-col gap-2.5 p-4 text-fg">
    <span class="demo-label">Stay dates</span>

    <DateRangePickerRoot
      v-model="stay"
      aria-label="Stay dates"
      locale="en-US"
      class="inline-flex items-center gap-1 rounded-lg border border-border bg-bg px-3 py-1.5 font-mono text-sm focus-within:border-accent focus-within:ring-2 focus-within:ring-ring"
      v-slot="{ segments, grid, weekDays, heading }"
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
      <span aria-hidden="true" class="px-1 text-fg-subtle">–</span>
      <DateRangeFieldSegment
        v-for="(seg, i) in segments.end"
        :key="`e-${seg.part}-${i}`"
        type="end"
        :part="seg.part"
        class="rounded px-0.5 tabular-nums outline-none focus:bg-accent focus:text-accent-fg data-[segment=literal]:text-fg-subtle"
      >
        {{ seg.value }}
      </DateRangeFieldSegment>

      <DateRangePickerTrigger class="demo-btn ml-2 px-2 py-0.5 text-xs">
        Calendar
      </DateRangePickerTrigger>

      <DateRangePickerContent class="z-50 rounded-xl border border-border bg-bg-elevated p-3.5 text-fg shadow-xl">
        <div class="mb-2.5 flex items-center justify-between gap-2">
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
              <th v-for="day in weekDays" :key="day" class="w-8 pb-1 font-mono text-[11px] font-normal text-fg-subtle">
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
                  class="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md font-mono text-xs text-fg outline-none transition-colors hover:bg-bg-inset focus-visible:ring-2 focus-visible:ring-ring data-[outside-view]:opacity-35 data-[selected]:bg-accent-subtle data-[selected]:text-accent-text data-[highlighted]:bg-accent-subtle/60 data-[selection-start]:bg-accent data-[selection-start]:font-semibold data-[selection-start]:text-accent-fg data-[selection-end]:bg-accent data-[selection-end]:font-semibold data-[selection-end]:text-accent-fg"
                />
              </td>
            </tr>
          </tbody>
        </table>
      </DateRangePickerContent>
    </DateRangePickerRoot>

    <div class="font-mono text-xs text-fg-subtle">
      {{ stay.start ? toIsoDate(stay.start) : '—' }} → {{ stay.end ? toIsoDate(stay.end) : '—' }}
    </div>
  </div>
</template>
