<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/** Focusable day trigger cell inside `RangeCalendarRoot`. */
export interface RangeCalendarCellTriggerProps extends /* @vue-ignore */ PrimitiveAttributes {
  date: Date;
  month: Date;
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectRangeCalendarContext } from '../composables/context';
import { useRangeCalendarCell } from '../composables/useRangeCalendar';

const props = withDefaults(defineProps<RangeCalendarCellTriggerProps>(), { as: 'div' });
const calendar = injectRangeCalendarContext();
const api = useRangeCalendarCell({
  calendar,
  date: () => props.date,
  month: () => props.month,
});

defineExpose({ element: api.element, state: api.state });
const { trigger } = api.parts;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="trigger">
    <slot :props="trigger" :state="api.state.value">{{ api.state.value.label }}</slot>
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="trigger" :ref="trigger.ref">
    <slot :props="trigger" :state="api.state.value">{{ api.state.value.label }}</slot>
  </div>
  <component :is="as" v-else v-bind="trigger" :ref="trigger.ref">
    <slot :props="trigger" :state="api.state.value">{{ api.state.value.label }}</slot>
  </component>
</template>
