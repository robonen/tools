<script setup lang="ts">
import type { Direction } from '../../../../utilities/config-provider';
import { computed, shallowRef } from 'vue';
import {
  toIsoDate,
  useCalendar,
  useCalendarGrid,
  useCalendarGridBody,
  useCalendarGridHead,
  useCalendarGridRow,
  useCalendarHeader,
  useCalendarHeading,
  useCalendarNext,
  useCalendarPrev,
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

const cal = useCalendar({
  modelValue: selected,
  onChange: (v) => { selected.value = v; },
  defaultPlaceholder: initialMonth,
  multiple: () => props.multiple,
  fixedWeeks: () => props.fixedWeeks,
  numberOfMonths: () => props.numberOfMonths,
  disabled: () => props.disabled,
  readonly: () => props.readonly,
  dir: () => props.dir,
  locale: () => props.locale,
  isDateDisabled: d => props.disableMidMonth && d.getDate() === 16,
});

const hdr = useCalendarHeader();
const hdg = useCalendarHeading({ calendar: cal });
const prv = useCalendarPrev({ calendar: cal });
const nxt = useCalendarNext({ calendar: cal });
const grd = useCalendarGrid({ calendar: cal });
const gHead = useCalendarGridHead();
const gBody = useCalendarGridBody();
const gRow = useCalendarGridRow();

const {
  grid,
  weekDays,
  fullCalendarLabel,
  parts: { root, srHeadingWrapper, srHeading },
} = cal;
const { parts: { header } } = hdr;
const { headingValue, parts: { heading } } = hdg;
const { parts: { prev } } = prv;
const { parts: { next } } = nxt;
const { parts: { grid: gridPart } } = grd;
const { parts: { head } } = gHead;
const { parts: { body } } = gBody;
const { parts: { row } } = gRow;

const summary = computed(() => {
  const v = selected.value;
  if (Array.isArray(v))
    return v.map(toIsoDate).join(',');
  return v ? toIsoDate(v) : 'none';
});
</script>

<template>
  <div class="cal-fixture">
    <div
      v-bind="root"
      :ref="root.ref"
    >
      <div
        v-bind="header"
        :ref="header.ref"
      >
        <button
          v-bind="prev"
          :ref="prev.ref"
        >
          Previous
        </button>
        <div
          v-bind="heading"
          :ref="heading.ref"
        >
          {{ headingValue }}
        </div>
        <button
          v-bind="next"
          :ref="next.ref"
        >
          Next
        </button>
      </div>

      <table
        v-for="m in grid"
        :key="m.value.getTime()"
        v-bind="gridPart"
      >
        <thead v-bind="head">
          <tr v-bind="row">
            <th
              v-for="(wd, idx) in weekDays"
              :key="idx"
              scope="col"
              data-primitives-calendar-head-cell=""
            >
              {{ wd }}
            </th>
          </tr>
        </thead>
        <tbody v-bind="body">
          <tr
            v-for="(week, wIdx) in m.weeks"
            :key="wIdx"
            v-bind="row"
          >
            <td
              v-for="day in week"
              :key="day.getTime()"
              v-bind="cal.getCellProps(day, m.value)"
            >
              <div v-bind="cal.getCellTriggerProps(day, m.value)">
                {{ cal.getDaySlotProps(day, m.value).dayValue }}
              </div>
            </td>
          </tr>
        </tbody>
      </table>

      <div v-bind="srHeadingWrapper">
        <div v-bind="srHeading">
          {{ fullCalendarLabel }}
        </div>
      </div>
    </div>

    <output data-summary>{{ summary }}</output>
  </div>
</template>
