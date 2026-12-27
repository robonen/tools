<script setup lang="ts">
import { shallowRef } from 'vue';
import {
  CalendarCell,
  CalendarCellTrigger,
  CalendarGrid,
  CalendarGridBody,
  CalendarGridHead,
  CalendarGridRow,
  CalendarHeadCell,
  CalendarHeader,
  CalendarHeading,
  CalendarNext,
  CalendarPrev,
  CalendarRoot,
} from '../../index';

const { n = 1 } = defineProps<{ n?: number }>();

const anchor = new Date(2026, 5, 1);
const days = Array.from({ length: n }, (_, i) => new Date(2026, 5, i + 1));
const selected = shallowRef<Date>(days[0]!);
</script>

<template>
  <div>
    <button
      type="button"
      data-flip
      @click="selected = selected === days[0] ? days.at(-1)! : days[0]!"
    >
      Flip
    </button>
    <CalendarRoot
      v-slot="{ weekDays }"
      :model-value="selected"
      :default-placeholder="anchor"
    >
      <CalendarHeader>
        <CalendarPrev />
        <CalendarHeading />
        <CalendarNext />
      </CalendarHeader>
      <CalendarGrid :month="anchor">
        <CalendarGridHead>
          <CalendarGridRow>
            <CalendarHeadCell
              v-for="(wd, idx) in weekDays"
              :key="idx"
            >
              {{ wd }}
            </CalendarHeadCell>
          </CalendarGridRow>
        </CalendarGridHead>
        <CalendarGridBody>
          <CalendarGridRow>
            <CalendarCell
              v-for="day in days"
              :key="day.getTime()"
              :date="day"
            >
              <CalendarCellTrigger
                :day="day"
                :month="anchor"
              />
            </CalendarCell>
          </CalendarGridRow>
        </CalendarGridBody>
      </CalendarGrid>
    </CalendarRoot>
  </div>
</template>
