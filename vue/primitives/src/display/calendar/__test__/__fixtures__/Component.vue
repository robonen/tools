<script setup lang="ts">
import type { Direction } from '../../../../utilities/config-provider';
import { computed, shallowRef } from 'vue';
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
  toIsoDate,
} from '../../index';

const props = withDefaults(defineProps<{
  multiple?: boolean;
  fixedWeeks?: boolean;
  numberOfMonths?: number;
  disabled?: boolean;
  readonly?: boolean;
  dir?: Direction;
  locale?: string;
  monthIndex?: number;
  disableMidMonth?: boolean;
  unselected?: boolean;
}>(), {
  multiple: false,
  fixedWeeks: true,
  numberOfMonths: 1,
  disabled: false,
  readonly: false,
  dir: 'ltr',
  locale: 'en-US',
  monthIndex: 5,
  disableMidMonth: false,
  unselected: false,
});

const initialMonth = new Date(2026, props.monthIndex, 1);
const initialValue = props.unselected
  ? undefined
  : (props.multiple
      ? [new Date(2026, props.monthIndex, 10), new Date(2026, props.monthIndex, 15)]
      : new Date(2026, props.monthIndex, 15));

const selected = shallowRef<Date | Date[] | undefined>(initialValue);

function isDisabledDay(d: Date): boolean {
  return props.disableMidMonth && d.getDate() === 16;
}

const summary = computed(() => {
  const v = selected.value;
  if (Array.isArray(v))
    return v.map(toIsoDate).join(',');
  return v ? toIsoDate(v) : 'none';
});
</script>

<template>
  <div class="cal-fixture">
    <CalendarRoot
      v-slot="{ grid, weekDays }"
      :model-value="(selected as never)"
      :default-placeholder="initialMonth"
      :multiple="multiple"
      :fixed-weeks="fixedWeeks"
      :number-of-months="numberOfMonths"
      :disabled="disabled"
      :readonly="readonly"
      :dir="dir"
      :locale="locale"
      :is-date-disabled="isDisabledDay"
      @update:model-value="(v) => { selected = v; }"
    >
      <CalendarHeader>
        <CalendarPrev />
        <CalendarHeading />
        <CalendarNext />
      </CalendarHeader>

      <CalendarGrid
        v-for="m in grid"
        :key="m.value.getTime()"
        :month="m.value"
      >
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
          <CalendarGridRow
            v-for="(week, wIdx) in m.weeks"
            :key="wIdx"
          >
            <CalendarCell
              v-for="day in week"
              :key="day.getTime()"
              :date="day"
            >
              <CalendarCellTrigger
                :day="day"
                :month="m.value"
              />
            </CalendarCell>
          </CalendarGridRow>
        </CalendarGridBody>
      </CalendarGrid>
    </CalendarRoot>

    <output data-summary>{{ summary }}</output>
  </div>
</template>
