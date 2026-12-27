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
      v-slot="{ props: rootProps, grid, weekDays }"
      as="template"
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
      <section
        v-bind="rootProps"
        :ref="rootProps.ref"
        class="custom-cal-root"
      >
        <CalendarHeader
          v-slot="{ props: hdrProps }"
          as="template"
        >
          <div
            v-bind="hdrProps"
            :ref="hdrProps.ref"
            class="custom-cal-header"
          >
            <CalendarPrev
              v-slot="{ props: prevProps }"
              as="template"
            >
              <button
                v-bind="prevProps"
                :ref="prevProps.ref"
                class="custom-cal-prev"
              >
                Previous
              </button>
            </CalendarPrev>

            <CalendarHeading
              v-slot="{ props: hdgProps, headingValue }"
              as="template"
            >
              <div
                v-bind="hdgProps"
                :ref="hdgProps.ref"
                class="custom-cal-heading"
              >
                {{ headingValue }}
              </div>
            </CalendarHeading>

            <CalendarNext
              v-slot="{ props: nextProps }"
              as="template"
            >
              <button
                v-bind="nextProps"
                :ref="nextProps.ref"
                class="custom-cal-next"
              >
                Next
              </button>
            </CalendarNext>
          </div>
        </CalendarHeader>

        <CalendarGrid
          v-for="m in grid"
          :key="m.value.getTime()"
          v-slot="{ props: gridProps }"
          as="template"
          :month="m.value"
        >
          <table
            v-bind="gridProps"
            :ref="gridProps.ref"
            class="custom-cal-grid"
          >
            <CalendarGridHead
              v-slot="{ props: headProps }"
              as="template"
            >
              <thead
                v-bind="headProps"
                :ref="headProps.ref"
                class="custom-cal-head"
              >
                <CalendarGridRow
                  v-slot="{ props: hRowProps }"
                  as="template"
                >
                  <tr
                    v-bind="hRowProps"
                    :ref="hRowProps.ref"
                    class="custom-cal-row"
                  >
                    <CalendarHeadCell
                      v-for="(wd, idx) in weekDays"
                      :key="idx"
                      v-slot="{ props: hcProps }"
                      as="template"
                    >
                      <th
                        v-bind="hcProps"
                        :ref="hcProps.ref"
                        class="custom-cal-head-cell"
                      >
                        {{ wd }}
                      </th>
                    </CalendarHeadCell>
                  </tr>
                </CalendarGridRow>
              </thead>
            </CalendarGridHead>

            <CalendarGridBody
              v-slot="{ props: bodyProps }"
              as="template"
            >
              <tbody
                v-bind="bodyProps"
                :ref="bodyProps.ref"
                class="custom-cal-body"
              >
                <CalendarGridRow
                  v-for="(week, wIdx) in m.weeks"
                  :key="wIdx"
                  v-slot="{ props: bRowProps }"
                  as="template"
                >
                  <tr
                    v-bind="bRowProps"
                    :ref="bRowProps.ref"
                    class="custom-cal-row"
                  >
                    <CalendarCell
                      v-for="day in week"
                      :key="day.getTime()"
                      v-slot="{ props: cellProps }"
                      as="template"
                      :date="day"
                    >
                      <td
                        v-bind="cellProps"
                        :ref="cellProps.ref"
                        class="custom-cal-cell"
                      >
                        <CalendarCellTrigger
                          v-slot="{ props: trigProps, dayValue }"
                          as="template"
                          :day="day"
                          :month="m.value"
                        >
                          <div
                            v-bind="trigProps"
                            :ref="trigProps.ref"
                            class="custom-cal-trigger"
                          >
                            {{ dayValue }}
                          </div>
                        </CalendarCellTrigger>
                      </td>
                    </CalendarCell>
                  </tr>
                </CalendarGridRow>
              </tbody>
            </CalendarGridBody>
          </table>
        </CalendarGrid>
      </section>
    </CalendarRoot>

    <output data-summary>{{ summary }}</output>
  </div>
</template>
