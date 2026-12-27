<script lang="ts">
import type { KeymapOverrides } from '@robonen/vue';
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';
import type { DateAdapter, Direction } from '../../../utilities/config-provider';
import type { CalendarKeyAction } from '../composables/useCalendar';
import type { CalendarMonth, WeekDayFormat } from '../composables/utils';

export type CalendarModelValue<M extends boolean> = M extends true ? Date[] | undefined : Date | undefined;

/**
 * Headless single- or multiple-date calendar (`role="application"`): owns
 * `v-model` and `v-model:placeholder`, builds localized month grids, and wires
 * single-tabstop roving keyboard navigation.
 */
export interface CalendarRootProps<M extends boolean = false>
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {
  /** Controlled selected date (`Date | undefined`) or dates (`Date[]` when `multiple`). */
  modelValue?: CalendarModelValue<M>;
  /** Uncontrolled initial selected date(s). */
  defaultValue?: Date | Date[];
  /** Controlled displayed-month anchor (`v-model:placeholder`). */
  placeholder?: Date;
  /** Uncontrolled initial displayed-month anchor. */
  defaultPlaceholder?: Date;
  /** Minimum selectable date. */
  minValue?: Date;
  /** Maximum selectable date. */
  maxValue?: Date;
  /** Predicate marking a date as unavailable (not selectable). */
  isDateUnavailable?: (date: Date) => boolean;
  /** Predicate marking a date as disabled. */
  isDateDisabled?: (date: Date) => boolean;
  /** Prev/Next navigate by `numberOfMonths` instead of 1 month. @default false */
  pagedNavigation?: boolean;
  /** First day of week (`0 = Sun … 6 = Sat`); defaults to locale's first day. */
  weekStartsOn?: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  /** Width of localized weekday names. @default 'short' */
  weekdayFormat?: WeekDayFormat;
  /** Always render 6 weeks per month. @default true */
  fixedWeeks?: boolean;
  /** Number of months displayed simultaneously. @default 1 */
  numberOfMonths?: number;
  /** Disable the whole calendar. @default false */
  disabled?: boolean;
  /** Make the calendar read-only. @default false */
  readonly?: boolean;
  /** Auto-focus the active day cell on mount. @default false */
  initialFocus?: boolean;
  /** Locale for `Intl` formatting (inherits from `ConfigProvider`, fallback `'en'`). */
  locale?: string;
  /** Reading direction (`'ltr' | 'rtl'`, inherits from `ConfigProvider`). */
  dir?: Direction;
  /** Override next-page navigation logic. */
  nextPage?: (placeholder: Date) => Date;
  /** Override prev-page navigation logic. */
  prevPage?: (placeholder: Date) => Date;
  /** Calendar accessible label prefix. @default 'Calendar' */
  calendarLabel?: string;
  /** Allow selecting multiple dates (`modelValue` becomes `Date[]`). @default false */
  multiple?: M;
  /** Prevent deselecting an already-selected date on re-click. @default false */
  preventDeselect?: boolean;
  /** Disable adjacent-month padding days outside each grid's month. @default false */
  disableDaysOutsideCurrentView?: boolean;
  /** Pluggable date backend overriding `ConfigProvider`. */
  dateAdapter?: DateAdapter<Date>;
  /** Custom keyboard mapping overriding APG calendar grid defaults. */
  keymap?: KeymapOverrides<CalendarKeyAction>;
}

export interface CalendarRootEmits<M extends boolean = false> {
  'update:modelValue': [date: CalendarModelValue<M>];
  'update:placeholder': [date: Date];
}
</script>

<script setup lang="ts" generic="M extends boolean = false">
import { TemplateMerge } from '../../../core/parts';
import { Primitive } from '../../../core/primitive';
import { provideCalendarContext } from '../composables/context';
import { useCalendar } from '../composables/useCalendar';

const props = withDefaults(defineProps<CalendarRootProps<M>>(), {
  as: 'div',
  modelValue: undefined,
  placeholder: undefined,
  pagedNavigation: undefined,
  fixedWeeks: true,
  disabled: undefined,
  readonly: undefined,
  initialFocus: undefined,
  multiple: undefined,
  preventDeselect: undefined,
  disableDaysOutsideCurrentView: undefined,
});

const emit = defineEmits<CalendarRootEmits<M>>();

const api = useCalendar({
  modelValue: () => props.modelValue as Date | Date[] | undefined,
  defaultValue: props.defaultValue,
  placeholder: () => props.placeholder,
  defaultPlaceholder: props.defaultPlaceholder,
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
  multiple: () => props.multiple === true || (props.multiple as unknown) === '',
  preventDeselect: () => props.preventDeselect,
  disableDaysOutsideCurrentView: () => props.disableDaysOutsideCurrentView,
  dateAdapter: () => props.dateAdapter,
  keymap: () => props.keymap,
  onChange: val => emit('update:modelValue', val as never),
  onPlaceholderChange: val => emit('update:placeholder', val),
});

provideCalendarContext(api);

defineExpose({
  $el: api.element,
  element: api.element,
  modelValue: api.modelValue,
  placeholder: api.placeholder,
  grid: api.grid,
  weekDays: api.weekDays,
  headingValue: api.headingValue,
  setDate: api.setDate,
  clear: api.clear,
  setPlaceholder: api.setPlaceholder,
  nextPage: api.nextPage,
  prevPage: api.prevPage,
  nextYear: api.nextYear,
  prevYear: api.prevYear,
});

const {
  placeholder: currentPlaceholder,
  grid,
  weekDays,
  weekStartsOn: resolvedWeekStartsOn,
  locale: resolvedLocale,
  modelValue: currentModelValue,
  fullCalendarLabel,
  parts: { root, srHeadingWrapper, srHeading },
} = api;

defineSlots<{
  default?: (props: {
    props: typeof root.value;
    date: Date;
    grid: CalendarMonth[];
    weekDays: string[];
    weekStartsOn: number;
    locale: string;
    modelValue: CalendarModelValue<M>;
  }) => unknown;
}>();
</script>

<template>
  <template v-if="as === 'template'">
    <TemplateMerge :part="root">
      <slot
        :props="root"
        :date="currentPlaceholder"
        :grid="grid"
        :week-days="weekDays"
        :week-starts-on="resolvedWeekStartsOn"
        :locale="resolvedLocale"
        :model-value="(currentModelValue as CalendarModelValue<M>)"
      />
    </TemplateMerge>
    <div v-bind="srHeadingWrapper">
      <div v-bind="srHeading">
        {{ fullCalendarLabel }}
      </div>
    </div>
  </template>
  <div
    v-else-if="as === 'div'"
    v-bind="root"
    :ref="root.ref"
  >
    <slot
      :props="root"
      :date="currentPlaceholder"
      :grid="grid"
      :week-days="weekDays"
      :week-starts-on="resolvedWeekStartsOn"
      :locale="resolvedLocale"
      :model-value="(currentModelValue as CalendarModelValue<M>)"
    />
    <div v-bind="srHeadingWrapper">
      <div v-bind="srHeading">
        {{ fullCalendarLabel }}
      </div>
    </div>
  </div>
  <Primitive
    v-else
    :as="as"
    v-bind="root"
    :ref="root.ref"
  >
    <slot
      :props="root"
      :date="currentPlaceholder"
      :grid="grid"
      :week-days="weekDays"
      :week-starts-on="resolvedWeekStartsOn"
      :locale="resolvedLocale"
      :model-value="(currentModelValue as CalendarModelValue<M>)"
    />
    <div v-bind="srHeadingWrapper">
      <div v-bind="srHeading">
        {{ fullCalendarLabel }}
      </div>
    </div>
  </Primitive>
</template>
