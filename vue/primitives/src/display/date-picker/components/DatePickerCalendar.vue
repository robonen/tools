<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';

/**
 * Structural wrapper for the calendar grid inside `DatePickerContent` carrying
 * `data-primitives-date-picker-calendar`.
 */
export interface DatePickerCalendarProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { Primitive } from '../../../core/primitive';
import { useDatePickerCalendar } from '../composables/useDatePickerParts';

withDefaults(defineProps<DatePickerCalendarProps>(), {
  as: 'div',
});

const api = useDatePickerCalendar();

defineExpose({ $el: api.element, element: api.element });

const { parts: { calendar } } = api;

defineSlots<{
  default?: (props: { props: typeof calendar.value }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="calendar">
    <slot :props="calendar" />
  </TemplateMerge>
  <div
    v-else-if="as === 'div'"
    v-bind="calendar"
    :ref="calendar.ref"
  >
    <slot :props="calendar" />
  </div>
  <Primitive
    v-else
    :as="as"
    v-bind="calendar"
    :ref="calendar.ref"
  >
    <slot :props="calendar" />
  </Primitive>
</template>
