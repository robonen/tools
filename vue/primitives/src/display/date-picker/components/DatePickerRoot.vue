<script lang="ts">
import type { CalendarMonth, CalendarRootProps } from '../../calendar';
import type { DateStep, Granularity, HourCycle } from '../composables/dateField';

/**
 * Single-date & datetime picker composing a popover-anchored calendar with a
 * segmented spinbutton field or plain text input, optional trigger/anchor, and
 * native `<form>` submission & constraint validation (`required`, `minValue`,
 * `maxValue`, `form.reset()`). Provides both `DatePickerContext` and
 * `CalendarContext` to descendant parts.
 */
export interface DatePickerRootProps extends Omit<CalendarRootProps, 'modelValue' | 'defaultValue' | 'multiple'> {
  /** Controlled selected date (`v-model`). */
  modelValue?: Date;
  /** Uncontrolled initial selected date. */
  defaultValue?: Date;
  /** Controlled popover open state (`v-model:open`). */
  open?: boolean;
  /** Uncontrolled initial open state. @default false */
  defaultOpen?: boolean;
  /** Modal popover (traps focus, blocks outside pointer, locks body scroll, hides background from AT). @default false */
  modal?: boolean;
  /** Hidden `<form>` input name for submission. */
  name?: string;
  /** External `<form>` id to associate form inputs with. */
  form?: string;
  /** Explicit id forwarded to the validation control / field. */
  id?: string;
  /** Require a committed date for native form constraint validation. @default false */
  required?: boolean;
  /** Format serializing the hidden input value (`'iso'` or custom function). @default 'iso' */
  valueFormat?: 'iso' | ((d: Date) => string);
  /** Close the popover automatically when a complete date is committed. @default true */
  closeOnSelect?: boolean;
  /** Keep the selected date when clicked again instead of clearing it. @default false */
  preventDeselect?: boolean;
  /** Smallest editable unit (`'day' | 'hour' | 'minute' | 'second'`). @default 'day' */
  granularity?: Granularity;
  /** Hour cycle (`12 | 24`) for time segments; inferred from `locale` when omitted. */
  hourCycle?: HourCycle;
  /** Per-segment increment step (`{ year?, month?, day?, hour?, minute?, second? }`). */
  step?: DateStep;
  /** Hide time-zone suffix in time-granular displays. @default false */
  hideTimeZone?: boolean;
}

export interface DatePickerRootEmits {
  'update:modelValue': [date: Date | undefined];
  'update:placeholder': [date: Date];
  'update:open': [open: boolean];
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { Primitive } from '../../../core/primitive';
import { provideCalendarContext } from '../../calendar/composables/context';
import { provideDatePickerContext } from '../composables/context';
import { useDatePicker } from '../composables/useDatePicker';

const props = withDefaults(defineProps<DatePickerRootProps>(), {
  as: 'div',
  modelValue: undefined,
  placeholder: undefined,
  open: undefined,
  defaultOpen: false,
  modal: undefined,
  required: undefined,
  closeOnSelect: true,
  preventDeselect: undefined,
  hideTimeZone: undefined,
  pagedNavigation: undefined,
  fixedWeeks: true,
  disabled: undefined,
  readonly: undefined,
  initialFocus: undefined,
  disableDaysOutsideCurrentView: undefined,
});

const emit = defineEmits<DatePickerRootEmits>();

const api = useDatePicker({
  modelValue: () => props.modelValue,
  defaultValue: props.defaultValue,
  placeholder: () => props.placeholder,
  defaultPlaceholder: props.defaultPlaceholder,
  open: () => props.open,
  defaultOpen: props.defaultOpen,
  modal: () => props.modal,
  name: () => props.name,
  form: () => props.form,
  id: () => props.id,
  required: () => props.required,
  valueFormat: () => props.valueFormat,
  closeOnSelect: () => props.closeOnSelect,
  preventDeselect: () => props.preventDeselect,
  granularity: () => props.granularity,
  hourCycle: () => props.hourCycle,
  step: () => props.step,
  hideTimeZone: () => props.hideTimeZone,
  minValue: () => props.minValue,
  maxValue: () => props.maxValue,
  isDateUnavailable: props.isDateUnavailable,
  isDateDisabled: props.isDateDisabled,
  pagedNavigation: () => props.pagedNavigation,
  weekStartsOn: () => props.weekStartsOn,
  weekdayFormat: () => props.weekdayFormat,
  fixedWeeks: () => props.fixedWeeks,
  numberOfMonths: () => props.numberOfMonths,
  disabled: () => props.disabled,
  readonly: () => props.readonly,
  initialFocus: () => props.initialFocus,
  locale: () => props.locale,
  dir: () => props.dir,
  nextPage: props.nextPage,
  prevPage: props.prevPage,
  calendarLabel: () => props.calendarLabel,
  disableDaysOutsideCurrentView: () => props.disableDaysOutsideCurrentView,
  dateAdapter: () => props.dateAdapter,
  keymap: () => props.keymap,
  onChange: val => emit('update:modelValue', val),
  onPlaceholderChange: val => emit('update:placeholder', val),
  onOpenChange: val => emit('update:open', val),
});

provideDatePickerContext(api);
provideCalendarContext(api.calendar);

defineExpose({
  $el: api.element,
  element: api.element,
  open: api.open,
  modelValue: api.modelValue,
  placeholder: api.placeholder,
  isInvalid: api.isInvalid,
  setOpen: api.setOpen,
  toggleOpen: api.toggleOpen,
  commitDate: api.commitDate,
});

const {
  open: isOpen,
  modelValue: currentValue,
  placeholder: currentPlaceholder,
  name: fieldName,
  hasValidationInput,
  isInvalid,
  parts: { root, hiddenInput, validationInput },
} = api;

const {
  grid,
  weekDays,
  weekStartsOn: resolvedWeekStartsOn,
  locale: resolvedLocale,
} = api.calendar;

defineSlots<{
  default?: (props: {
    props: typeof root.value;
    open: boolean;
    modelValue: Date | undefined;
    date: Date;
    grid: CalendarMonth[];
    weekDays: string[];
    weekStartsOn: number;
    locale: string;
    isInvalid: boolean;
  }) => unknown;
}>();
</script>

<template>
  <template v-if="as === 'template'">
    <TemplateMerge :part="root">
      <slot
        :props="root"
        :open="isOpen"
        :model-value="currentValue"
        :date="currentPlaceholder"
        :grid="grid"
        :week-days="weekDays"
        :week-starts-on="resolvedWeekStartsOn"
        :locale="resolvedLocale"
        :is-invalid="isInvalid"
      />
    </TemplateMerge>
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
  </template>
  <div
    v-else-if="as === 'div'"
    v-bind="root"
    :ref="root.ref"
  >
    <slot
      :props="root"
      :open="isOpen"
      :model-value="currentValue"
      :date="currentPlaceholder"
      :grid="grid"
      :week-days="weekDays"
      :week-starts-on="resolvedWeekStartsOn"
      :locale="resolvedLocale"
      :is-invalid="isInvalid"
    />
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
  </div>
  <Primitive
    v-else
    :as="as"
    v-bind="root"
    :ref="root.ref"
  >
    <slot
      :props="root"
      :open="isOpen"
      :model-value="currentValue"
      :date="currentPlaceholder"
      :grid="grid"
      :week-days="weekDays"
      :week-starts-on="resolvedWeekStartsOn"
      :locale="resolvedLocale"
      :is-invalid="isInvalid"
    />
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
  </Primitive>
</template>
