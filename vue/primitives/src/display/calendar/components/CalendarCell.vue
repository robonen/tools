<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';

/** `<td role="gridcell">` day cell wrapping `CalendarCellTrigger`. */
export interface CalendarCellProps extends PrimitiveProps, /* @vue-ignore */ PrimitiveAttributes {
  /** Date represented by this grid cell. */
  date: Date;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { Primitive } from '../../../core/primitive';
import { injectCalendarContext, injectCalendarGridContext } from '../composables/context';
import { useCalendarCell } from '../composables/useCalendarParts';

const props = withDefaults(defineProps<CalendarCellProps>(), {
  as: 'td',
});

const calendar = injectCalendarContext();
const grid = injectCalendarGridContext();
if (!grid)
  throw new Error('[CalendarCell] Must be used inside CalendarGrid.');

const api = useCalendarCell({
  calendar,
  grid,
  date: () => props.date,
});

const { parts: { cell } } = api;

defineExpose({
  $el: api.element,
  element: api.element,
});
</script>

<template>
  <td
    v-if="as === 'td'"
    v-bind="cell"
    :ref="cell.ref"
  >
    <slot :props="cell" />
  </td>
  <TemplateMerge
    v-else-if="as === 'template'"
    :part="cell"
  >
    <slot :props="cell" />
  </TemplateMerge>
  <Primitive
    v-else
    :as="as"
    v-bind="cell"
    :ref="cell.ref"
  >
    <slot :props="cell" />
  </Primitive>
</template>
