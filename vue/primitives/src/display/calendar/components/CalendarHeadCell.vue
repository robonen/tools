<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';

/** `<th scope="col">` weekday column header cell. */
export interface CalendarHeadCellProps extends PrimitiveProps, /* @vue-ignore */ PrimitiveAttributes {
  /** Optional `Date` used to format a full localized weekday `aria-label`. */
  day?: Date;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { Primitive } from '../../../core/primitive';
import { injectCalendarContext } from '../composables/context';
import { useCalendarHeadCell } from '../composables/useCalendarParts';

const props = withDefaults(defineProps<CalendarHeadCellProps>(), {
  as: 'th',
  day: undefined,
});

const calendar = injectCalendarContext();
const api = useCalendarHeadCell({
  calendar,
  day: () => props.day,
});

const { parts: { headCell } } = api;

defineExpose({
  $el: api.element,
  element: api.element,
});
</script>

<template>
  <th
    v-if="as === 'th'"
    v-bind="headCell"
    :ref="headCell.ref"
  >
    <slot :props="headCell" />
  </th>
  <TemplateMerge
    v-else-if="as === 'template'"
    :part="headCell"
  >
    <slot :props="headCell" />
  </TemplateMerge>
  <Primitive
    v-else
    :as="as"
    v-bind="headCell"
    :ref="headCell.ref"
  >
    <slot :props="headCell" />
  </Primitive>
</template>
