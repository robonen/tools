<script setup lang="ts">
import {
  DatePickerCalendar,
  DatePickerCell,
  DatePickerCellTrigger,
  DatePickerClose,
  DatePickerContent,
  DatePickerFieldRoot,
  DatePickerFieldSegment,
  DatePickerGrid,
  DatePickerGridBody,
  DatePickerGridHead,
  DatePickerGridRow,
  DatePickerHeadCell,
  DatePickerHeader,
  DatePickerHeading,
  DatePickerNext,
  DatePickerPrev,
  DatePickerRoot,
  DatePickerTrigger,
} from '@robonen/primitives';
import { shallowRef } from 'vue';

const value = shallowRef<Date>();
</script>

<template>
  <div class="flex w-full max-w-xs flex-col gap-2">
    <span id="demo-departure-label" class="text-xs font-medium text-fg-muted">Departure date</span>

    <DatePickerRoot
      v-slot="{ grid, weekDays }"
      v-model="value"
      :close-on-select="true"
    >
      <div class="flex items-stretch gap-1.5">
        <DatePickerFieldRoot
          v-slot="{ segments }"
          aria-labelledby="demo-departure-label"
          class="flex min-w-0 flex-1 items-center gap-0.5 rounded-lg border border-border bg-bg px-3 py-2 text-sm tabular-nums text-fg"
        >
          <DatePickerFieldSegment
            v-for="(seg, idx) in segments"
            :key="idx"
            :part="seg.part"
            :value="seg.value"
            class="rounded px-0.5 outline-none focus-visible:bg-accent focus-visible:text-accent-fg data-[placeholder]:text-fg-subtle"
          />
        </DatePickerFieldRoot>

        <DatePickerTrigger
          aria-label="Open calendar"
          class="inline-flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-bg text-fg-muted transition hover:bg-bg-inset hover:text-fg active:scale-95 cursor-pointer data-[state=open]:bg-bg-inset data-[state=open]:text-fg"
        >
          <svg
            class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            stroke-width="2" stroke-linecap="round" stroke-linejoin="round"
          >
            <rect x="3" y="4" width="18" height="18" rx="2" />
            <path d="M16 2v4M8 2v4M3 10h18" />
          </svg>
        </DatePickerTrigger>
      </div>

      <DatePickerContent
        :side-offset="6"
        class="demo-card z-50 p-3 text-fg shadow-lg data-[state=closed]:opacity-0"
      >
        <DatePickerCalendar>
          <DatePickerHeader class="mb-3 flex items-center justify-between gap-2">
            <DatePickerPrev
              aria-label="Previous month"
              class="inline-flex size-8 items-center justify-center rounded-lg border border-border bg-bg text-fg-muted transition hover:bg-bg-inset hover:text-fg active:scale-95 cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
            >
              ‹
            </DatePickerPrev>
            <DatePickerHeading class="text-sm font-semibold tracking-tight" />
            <DatePickerNext
              aria-label="Next month"
              class="inline-flex size-8 items-center justify-center rounded-lg border border-border bg-bg text-fg-muted transition hover:bg-bg-inset hover:text-fg active:scale-95 cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
            >
              ›
            </DatePickerNext>
          </DatePickerHeader>

          <DatePickerGrid
            v-for="month in grid"
            :key="month.value.getTime()"
            :month="month.value"
            class="w-full border-collapse select-none"
          >
            <DatePickerGridHead>
              <DatePickerGridRow class="mb-1 flex">
                <DatePickerHeadCell
                  v-for="(weekday, i) in weekDays"
                  :key="weekday + i"
                  class="w-9 text-center text-xs font-medium text-fg-subtle"
                >
                  {{ weekday }}
                </DatePickerHeadCell>
              </DatePickerGridRow>
            </DatePickerGridHead>
            <DatePickerGridBody>
              <DatePickerGridRow
                v-for="(week, w) in month.weeks"
                :key="w"
                class="flex w-full"
              >
                <DatePickerCell
                  v-for="day in week"
                  :key="day.getTime()"
                  :date="day"
                  class="p-0.5"
                >
                  <DatePickerCellTrigger
                    :day="day"
                    :month="month.value"
                    class="flex size-8 items-center justify-center rounded-lg text-sm tabular-nums transition outline-none cursor-pointer focus-visible:ring-2 focus-visible:ring-ring hover:bg-bg-inset data-[selected]:bg-accent data-[selected]:font-semibold data-[selected]:text-accent-fg data-[selected]:hover:bg-accent-hover data-[outside-view]:text-fg-subtle data-[outside-view]:opacity-50 data-[disabled]:cursor-not-allowed data-[disabled]:opacity-30"
                  />
                </DatePickerCell>
              </DatePickerGridRow>
            </DatePickerGridBody>
          </DatePickerGrid>
        </DatePickerCalendar>

        <div class="mt-3 flex items-center justify-between border-t border-border pt-3">
          <button
            type="button"
            class="rounded-md px-2 py-1 text-xs font-medium text-fg-muted transition hover:bg-bg-inset hover:text-fg cursor-pointer"
            @click="value = undefined"
          >
            Clear
          </button>
          <DatePickerClose
            class="rounded-md bg-accent px-3 py-1 text-xs font-medium text-accent-fg transition hover:bg-accent-hover active:scale-95 cursor-pointer"
          >
            Done
          </DatePickerClose>
        </div>
      </DatePickerContent>
    </DatePickerRoot>

    <p class="text-xs text-fg-subtle">
      <template v-if="value">
        Selected
        <span class="font-medium text-fg-muted">{{ value.toLocaleDateString('en', { dateStyle: 'medium' }) }}</span>
      </template>
      <template v-else>
        No date selected yet
      </template>
    </p>
  </div>
</template>
