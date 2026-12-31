<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { DateRangeValue } from '../../../forms/date-range-field/composables/useDateRangeField';
import type { Direction } from '../../../utilities/config-provider';

/** Composite date range field + popup range calendar built on `useDateRangeField` and `useRangeCalendar`. */
export interface DateRangePickerRootProps extends /* @vue-ignore */ PrimitiveAttributes {
  modelValue?: DateRangeValue | null;
  defaultValue?: DateRangeValue | null;
  open?: boolean;
  defaultOpen?: boolean;
  closeOnSelect?: boolean;
  minValue?: Date | null;
  maxValue?: Date | null;
  numberOfMonths?: number;
  locale?: string;
  dir?: Direction;
  disabled?: boolean;
  readonly?: boolean;
  required?: boolean;
  name?: string;
  form?: string;
  id?: string;
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { provideDateRangeFieldContext } from '../../../forms/date-range-field/composables/context';
import { provideRangeCalendarContext } from '../../range-calendar/composables/context';
import { provideDateRangePickerContext } from '../composables/context';
import { useDateRangePicker } from '../composables/useDateRangePicker';

const props = withDefaults(defineProps<DateRangePickerRootProps>(), {
  modelValue: undefined,
  open: undefined,
  closeOnSelect: undefined,
  minValue: undefined,
  maxValue: undefined,
  numberOfMonths: undefined,
  locale: undefined,
  dir: undefined,
  disabled: undefined,
  readonly: undefined,
  required: undefined,
  name: undefined,
  form: undefined,
  id: undefined,
  as: 'div',
});

const emit = defineEmits<{
  'update:modelValue': [value: DateRangeValue];
  'update:open': [open: boolean];
}>();

const api = useDateRangePicker({
  modelValue: () => props.modelValue,
  defaultValue: props.defaultValue,
  open: () => props.open,
  defaultOpen: props.defaultOpen,
  closeOnSelect: () => props.closeOnSelect,
  minValue: () => props.minValue,
  maxValue: () => props.maxValue,
  numberOfMonths: () => props.numberOfMonths,
  locale: () => props.locale,
  dir: () => props.dir,
  disabled: () => props.disabled,
  readonly: () => props.readonly,
  required: () => props.required,
  name: () => props.name,
  form: () => props.form,
  id: () => props.id,
  onChange: value => emit('update:modelValue', value),
  onOpenChange: open => emit('update:open', open),
});

provideDateRangePickerContext(api);
provideDateRangeFieldContext(api.field);
provideRangeCalendarContext(api.calendar);

defineExpose({
  element: api.element,
  value: api.value,
  open: api.open,
  setOpen: api.setOpen,
  setValue: api.setValue,
});

const { root, input } = api.parts;
const { hasInput } = api;
</script>

<template>
  <template v-if="as === 'template'">
    <TemplateMerge :part="root">
      <slot
        :props="root"
        :segments="api.segments.value"
        :value="api.value.value"
        :open="api.open.value"
        :grid="api.calendar.grid.value"
        :week-days="api.calendar.weekDays.value"
        :heading="api.calendar.heading.value"
      />
    </TemplateMerge>
    <input v-if="hasInput" v-bind="input" :ref="input.ref">
  </template>
  <div v-else-if="as === 'div'" v-bind="root" :ref="root.ref">
    <slot
      :props="root"
      :segments="api.segments.value"
      :value="api.value.value"
      :open="api.open.value"
      :grid="api.calendar.grid.value"
      :week-days="api.calendar.weekDays.value"
      :heading="api.calendar.heading.value"
    />
    <input v-if="hasInput" v-bind="input" :ref="input.ref">
  </div>
  <component :is="as" v-else v-bind="root" :ref="root.ref">
    <slot
      :props="root"
      :segments="api.segments.value"
      :value="api.value.value"
      :open="api.open.value"
      :grid="api.calendar.grid.value"
      :week-days="api.calendar.weekDays.value"
      :heading="api.calendar.heading.value"
    />
    <input v-if="hasInput" v-bind="input" :ref="input.ref">
  </component>
</template>
