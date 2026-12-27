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
      v-slot="{ props: rootProps, open, modelValue, grid, weekDays }"
      as="template"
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
      <section v-bind="rootProps" :ref="rootProps.ref" data-custom-root>
        <DatePickerFieldRoot
          v-slot="{ props: fieldProps, segments }"
          as="template"
          label="Departure date"
        >
          <div v-bind="fieldProps" :ref="fieldProps.ref" class="custom-field">
            <DatePickerFieldSegment
              v-for="(seg, idx) in segments"
              :key="idx"
              v-slot="{ props: segProps, value: segText }"
              as="template"
              :part="seg.part"
              :value="seg.value"
            >
              <span v-bind="segProps" :ref="segProps.ref">{{ segText }}</span>
            </DatePickerFieldSegment>
          </div>
        </DatePickerFieldRoot>

        <DatePickerTrigger v-slot="{ props: triggerProps }" as="template">
          <button v-bind="triggerProps" :ref="triggerProps.ref" class="mine">
            Open calendar
          </button>
        </DatePickerTrigger>

        <DatePickerAnchor
          v-if="anchored"
          v-slot="{ props: anchorProps }"
          as="template"
        >
          <div
            v-bind="anchorProps"
            :ref="anchorProps.ref"
            class="anchor"
            style="margin-top: 60px; height: 20px"
          >
            Anchor
          </div>
        </DatePickerAnchor>

        <DatePickerContent
          v-slot="{ props: contentProps }"
          as="template"
          class="content"
        >
          <section v-bind="contentProps" :ref="contentProps.ref">
            <DatePickerCalendar v-slot="{ props: calProps }" as="template">
              <div v-bind="calProps" :ref="calProps.ref">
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
              </div>
            </DatePickerCalendar>

            <DatePickerClose v-slot="{ props: closeProps }" as="template">
              <button v-bind="closeProps" :ref="closeProps.ref">
                Done
              </button>
            </DatePickerClose>
            <DatePickerArrow />
          </section>
        </DatePickerContent>

        <output data-open>{{ open }}</output>
        <output data-val>{{ formatVal(modelValue) }}</output>
      </section>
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
