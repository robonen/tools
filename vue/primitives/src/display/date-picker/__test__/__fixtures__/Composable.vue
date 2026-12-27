<script setup lang="ts">
import type { DateStep, Granularity, HourCycle } from '../../index';
import { computed, shallowRef } from 'vue';
import { providePopperContentContext } from '../../../../overlays/popper/composables/context';
import {
  useCalendarGrid,
  useCalendarGridBody,
  useCalendarGridHead,
  useCalendarGridRow,
  useCalendarHeadCell,
  useCalendarHeader,
  useCalendarHeading,
  useCalendarNext,
  useCalendarPrev,
} from '../../../calendar';
import {
  DatePickerArrow,
  useDatePicker,
  useDatePickerAnchor,
  useDatePickerCalendar,
  useDatePickerClose,
  useDatePickerContent,
  useDatePickerField,
  useDatePickerTrigger,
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

const picker = useDatePicker({
  defaultValue: props.defaultValue,
  defaultPlaceholder: props.defaultPlaceholder,
  defaultOpen: props.defaultOpen,
  modal: () => props.modal,
  disabled: () => props.disabled,
  readonly: () => props.readonly,
  required: () => props.required,
  closeOnSelect: () => props.closeOnSelect,
  preventDeselect: () => props.preventDeselect,
  granularity: () => props.granularity,
  hourCycle: () => props.hourCycle,
  step: () => props.step,
  minValue: () => props.minValue,
  maxValue: () => props.maxValue,
  name: () => props.name,
  locale: () => props.locale,
  dir: () => props.dir,
});

const fieldApi = useDatePickerField({
  picker,
  label: 'Departure date',
});

const triggerApi = useDatePickerTrigger({ picker });
const anchor = props.anchored ? useDatePickerAnchor({ picker }).parts.anchor : undefined;
const contentApi = useDatePickerContent({ picker });
providePopperContentContext(contentApi.popper);

const calWrapperApi = useDatePickerCalendar();
const closeApi = useDatePickerClose({ picker });

const { parts: { header } } = useCalendarHeader({ calendar: picker.calendar });
const { parts: { heading } } = useCalendarHeading({ calendar: picker.calendar });
const { parts: { prev } } = useCalendarPrev({ calendar: picker.calendar });
const { parts: { next } } = useCalendarNext({ calendar: picker.calendar });
const { parts: { grid: gridPart } } = useCalendarGrid({ calendar: picker.calendar });
const { parts: { head } } = useCalendarGridHead();
const { parts: { body } } = useCalendarGridBody();
const { parts: { row } } = useCalendarGridRow();
const { parts: { headCell } } = useCalendarHeadCell({ calendar: picker.calendar });

const submitted = shallowRef<string>('');
function onSubmit(event: Event) {
  const data = new FormData(event.target as HTMLFormElement);
  submitted.value = props.name ? String(data.get(props.name) ?? '') : '';
}

const formattedValue = computed(() => picker.hiddenValue.value);

const {
  open,
  name: fieldName,
  hasValidationInput,
  parts: { root, hiddenInput, validationInput },
} = picker;
const { grid, weekDays, headingValue } = picker.calendar;
const { segmentContents, parts: { field } } = fieldApi;
const { parts: { trigger } } = triggerApi;
const { rendered, parts: { wrapper, content } } = contentApi;
const { parts: { calendar: calPart } } = calWrapperApi;
const { parts: { close } } = closeApi;
</script>

<template>
  <form data-form @submit.prevent="onSubmit">
    <button type="button" class="outside" style="display: block; margin-bottom: 12px;">
      Outside
    </button>

    <div v-bind="root" :ref="root.ref">
      <div v-bind="field" :ref="field.ref">
        <span
          v-for="(seg, idx) in segmentContents"
          :key="idx"
          v-bind="fieldApi.getSegmentProps(seg.part)"
        >{{ seg.value }}</span>
      </div>

      <button v-bind="trigger" :ref="trigger.ref">
        Open calendar
      </button>

      <div
        v-if="anchor"
        v-bind="anchor"
        :ref="anchor.ref"
        class="anchor"
        style="margin-top: 60px; height: 20px"
      >
        Anchor
      </div>

      <input
        v-if="fieldName"
        v-bind="hiddenInput"
        :ref="hiddenInput.ref"
      >
      <input
        v-if="hasValidationInput"
        v-bind="validationInput"
        :ref="validationInput.ref"
      >

      <Teleport v-if="rendered" to="body">
        <div v-bind="wrapper" :ref="wrapper.ref">
          <div v-bind="content" :ref="content.ref" class="content">
            <div v-bind="calPart" :ref="calPart.ref">
              <div v-bind="header" :ref="header.ref">
                <button v-bind="prev" :ref="prev.ref">
                  ‹
                </button>
                <div v-bind="heading" :ref="heading.ref">
                  {{ headingValue }}
                </div>
                <button v-bind="next" :ref="next.ref">
                  ›
                </button>
              </div>

              <table
                v-for="m in grid"
                :key="m.value.getTime()"
                v-bind="gridPart"
                :ref="gridPart.ref"
              >
                <thead v-bind="head">
                  <tr v-bind="row">
                    <th
                      v-for="(wd, idx) in weekDays"
                      :key="idx"
                      v-bind="headCell"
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
                      v-for="d in week"
                      :key="d.getTime()"
                      v-bind="picker.calendar.getCellProps(d, m.value)"
                    >
                      <div v-bind="picker.calendar.getCellTriggerProps(d, m.value)">
                        {{ d.getDate() }}
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <button v-bind="close" :ref="close.ref">
              Done
            </button>
            <DatePickerArrow />
          </div>
        </div>
      </Teleport>
    </div>

    <button type="submit" data-submit>
      Submit
    </button>
    <button type="reset" data-reset>
      Reset
    </button>
    <output data-open>{{ open }}</output>
    <output data-val>{{ formattedValue }}</output>
    <output data-submitted>{{ submitted }}</output>
  </form>
</template>
