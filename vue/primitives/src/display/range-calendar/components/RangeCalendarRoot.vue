<script lang="ts">
import type { KeymapOverrides } from '@robonen/vue';
import type { Component } from 'vue';
import type { DateRangeValue } from '../../../forms/date-range-field/composables/useDateRangeField';
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { Direction } from '../../../utilities/config-provider';
import type { WeekDayFormat } from '../../calendar/composables/utils';
import type { RangeCalendarKeyAction } from '../composables/useRangeCalendar';

/** Date-range selecting calendar grid built on native `Date` and `Intl`. */
export interface RangeCalendarRootProps extends /* @vue-ignore */ PrimitiveAttributes {
  modelValue?: DateRangeValue | null;
  defaultValue?: DateRangeValue | null;
  placeholder?: Date;
  defaultPlaceholder?: Date;
  minValue?: Date | null;
  maxValue?: Date | null;
  isDateDisabled?: (date: Date) => boolean;
  isDateUnavailable?: (date: Date) => boolean;
  allowNonContiguousRanges?: boolean;
  numberOfMonths?: number;
  fixedWeeks?: boolean;
  weekStartsOn?: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  weekdayFormat?: WeekDayFormat;
  locale?: string;
  dir?: Direction;
  disabled?: boolean;
  readonly?: boolean;
  id?: string;
  keymap?: KeymapOverrides<RangeCalendarKeyAction>;
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { provideRangeCalendarContext } from '../composables/context';
import { useRangeCalendar } from '../composables/useRangeCalendar';

const props = withDefaults(defineProps<RangeCalendarRootProps>(), {
  modelValue: undefined,
  placeholder: undefined,
  minValue: undefined,
  maxValue: undefined,
  isDateDisabled: undefined,
  isDateUnavailable: undefined,
  allowNonContiguousRanges: undefined,
  numberOfMonths: undefined,
  fixedWeeks: undefined,
  weekStartsOn: undefined,
  weekdayFormat: undefined,
  locale: undefined,
  dir: undefined,
  disabled: undefined,
  readonly: undefined,
  id: undefined,
  keymap: undefined,
  as: 'div',
});

const emit = defineEmits<{
  'update:modelValue': [value: DateRangeValue];
  'update:placeholder': [value: Date];
}>();

const api = useRangeCalendar({
  modelValue: () => props.modelValue,
  defaultValue: props.defaultValue,
  placeholder: () => props.placeholder,
  defaultPlaceholder: props.defaultPlaceholder,
  minValue: () => props.minValue,
  maxValue: () => props.maxValue,
  isDateDisabled: props.isDateDisabled,
  isDateUnavailable: props.isDateUnavailable,
  allowNonContiguousRanges: () => props.allowNonContiguousRanges,
  numberOfMonths: () => props.numberOfMonths,
  fixedWeeks: () => props.fixedWeeks,
  weekStartsOn: () => props.weekStartsOn,
  weekdayFormat: () => props.weekdayFormat,
  locale: () => props.locale,
  dir: () => props.dir,
  disabled: () => props.disabled,
  readonly: () => props.readonly,
  id: () => props.id,
  keymap: () => props.keymap,
  onChange: value => emit('update:modelValue', value),
  onPlaceholderChange: value => emit('update:placeholder', value),
});

provideRangeCalendarContext(api);
defineExpose({ element: api.element, value: api.value, setValue: api.setValue, nextPage: api.nextPage, prevPage: api.prevPage });
const { root, liveRegion } = api.parts;
</script>

<template>
  <template v-if="as === 'template'">
    <TemplateMerge :part="root">
      <slot :props="root" :grid="api.grid.value" :week-days="api.weekDays.value" :heading="api.heading.value" :value="api.value.value" />
    </TemplateMerge>
    <span v-bind="liveRegion">{{ api.liveMessage.value }}</span>
  </template>
  <div v-else-if="as === 'div'" v-bind="root" :ref="root.ref">
    <slot :props="root" :grid="api.grid.value" :week-days="api.weekDays.value" :heading="api.heading.value" :value="api.value.value" />
    <span v-bind="liveRegion">{{ api.liveMessage.value }}</span>
  </div>
  <component :is="as" v-else v-bind="root" :ref="root.ref">
    <slot :props="root" :grid="api.grid.value" :week-days="api.weekDays.value" :heading="api.heading.value" :value="api.value.value" />
    <span v-bind="liveRegion">{{ api.liveMessage.value }}</span>
  </component>
</template>
