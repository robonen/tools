<script setup lang="ts">
import type { DateStep, Granularity, HourCycle } from '../../index';
import { shallowRef } from 'vue';
import {
  DatePickerAnchor,
  DatePickerArrow,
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
} from '../../index';

const props = withDefaults(defineProps<{
  defaultValue?: Date;
  defaultPlaceholder?: Date;
  defaultOpen?: boolean;
  modal?: boolean;
  anchored?: boolean;
  disabled?: boolean;
  readonly?: boolean;
  required?: boolean;
  closeOnSelect?: boolean;
  preventDeselect?: boolean;
  granularity?: Granularity;
  hourCycle?: HourCycle;
  step?: DateStep;
  minValue?: Date;
  maxValue?: Date;
  name?: string;
  locale?: string;
  dir?: 'ltr' | 'rtl';
}>(), {
  defaultPlaceholder: () => new Date(2026, 5, 1),
  defaultOpen: false,
  modal: false,
  anchored: false,
  disabled: undefined,
  readonly: undefined,
  required: undefined,
  closeOnSelect: true,
  preventDeselect: undefined,
  locale: 'en-US',
});

const submitted = shallowRef<string>('');
function onSubmit(event: Event) {
  const data = new FormData(event.target as HTMLFormElement);
  submitted.value = props.name ? String(data.get(props.name) ?? '') : '';
}

function formatVal(d: Date | undefined): string {
  if (!d)
    return '';
  const pad = (n: number, len = 2) => String(n).padStart(len, '0');
  const ymd = `${pad(d.getFullYear(), 4)}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  if (props.granularity && props.granularity !== 'day')
    return d.toISOString();
  return ymd;
}
</script>

<template>
  <form data-form @submit.prevent="onSubmit">
    <button type="button" class="outside" style="display: block; margin-bottom: 12px;">
      Outside
    </button>

    <DatePickerRoot
      v-slot="{ open, modelValue, grid, weekDays }"
      :default-value="defaultValue"
      :default-placeholder="defaultPlaceholder"
      :default-open="defaultOpen"
      :modal="modal"
      :disabled="disabled"
      :readonly="readonly"
      :required="required"
      :close-on-select="closeOnSelect"
      :prevent-deselect="preventDeselect"
      :granularity="granularity"
      :hour-cycle="hourCycle"
      :step="step"
      :min-value="minValue"
      :max-value="maxValue"
      :name="name"
      :locale="locale"
      :dir="dir"
    >
      <DatePickerFieldRoot v-slot="{ segments }" label="Departure date">
        <DatePickerFieldSegment
          v-for="(seg, idx) in segments"
          :key="idx"
          :part="seg.part"
          :value="seg.value"
        />
      </DatePickerFieldRoot>

      <DatePickerTrigger>Open calendar</DatePickerTrigger>

      <DatePickerAnchor
        v-if="anchored"
        class="anchor"
        style="margin-top: 60px; height: 20px"
      >
        Anchor
      </DatePickerAnchor>

      <DatePickerContent class="content">
        <DatePickerCalendar>
          <DatePickerHeader>
            <DatePickerPrev>‹</DatePickerPrev>
            <DatePickerHeading />
            <DatePickerNext>›</DatePickerNext>
          </DatePickerHeader>

          <DatePickerGrid
            v-for="m in grid"
            :key="m.value.getTime()"
            :month="m.value"
          >
            <DatePickerGridHead>
              <DatePickerGridRow>
                <DatePickerHeadCell
                  v-for="(wd, idx) in weekDays"
                  :key="idx"
                >
                  {{ wd }}
                </DatePickerHeadCell>
              </DatePickerGridRow>
            </DatePickerGridHead>
            <DatePickerGridBody>
              <DatePickerGridRow
                v-for="(week, wIdx) in m.weeks"
                :key="wIdx"
              >
                <DatePickerCell
                  v-for="d in week"
                  :key="d.getTime()"
                  :date="d"
                >
                  <DatePickerCellTrigger :day="d" :month="m.value" />
                </DatePickerCell>
              </DatePickerGridRow>
            </DatePickerGridBody>
          </DatePickerGrid>
        </DatePickerCalendar>

        <DatePickerClose>Done</DatePickerClose>
        <DatePickerArrow />
      </DatePickerContent>

      <output data-open>{{ open }}</output>
      <output data-val>{{ formatVal(modelValue) }}</output>
    </DatePickerRoot>

    <button type="submit" data-submit>
      Submit
    </button>
    <button type="reset" data-reset>
      Reset
    </button>
    <output data-submitted>{{ submitted }}</output>
  </form>
</template>
