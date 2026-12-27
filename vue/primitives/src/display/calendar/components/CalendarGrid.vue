<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';

/** `role="grid"` month table providing `month` context to its cells. */
export interface CalendarGridProps extends PrimitiveProps, /* @vue-ignore */ PrimitiveAttributes {
  /** Month rendered by this grid (defaults to `CalendarRoot` placeholder). */
  month?: Date;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { Primitive } from '../../../core/primitive';
import { injectCalendarContext, provideCalendarGridContext } from '../composables/context';
import { useCalendarGrid } from '../composables/useCalendarParts';

const props = withDefaults(defineProps<CalendarGridProps>(), {
  as: 'table',
  month: undefined,
});

const calendar = injectCalendarContext();
const api = useCalendarGrid({
  calendar,
  month: () => props.month,
});

provideCalendarGridContext({ month: api.month });

const { parts: { grid } } = api;

defineExpose({
  $el: api.element,
  element: api.element,
});
</script>

<template>
  <table
    v-if="as === 'table'"
    v-bind="grid"
    :ref="grid.ref"
  >
    <slot :props="grid" />
  </table>
  <TemplateMerge
    v-else-if="as === 'template'"
    :part="grid"
  >
    <slot :props="grid" />
  </TemplateMerge>
  <Primitive
    v-else
    :as="as"
    v-bind="grid"
    :ref="grid.ref"
  >
    <slot :props="grid" />
  </Primitive>
</template>
