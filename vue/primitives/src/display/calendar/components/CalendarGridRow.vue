<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';

/** `<tr>` table row (`role="row"`) inside `CalendarGridHead` or `CalendarGridBody`. */
export interface CalendarGridRowProps extends PrimitiveProps, /* @vue-ignore */ PrimitiveAttributes {}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { Primitive } from '../../../core/primitive';
import { useCalendarGridRow } from '../composables/useCalendarParts';

withDefaults(defineProps<CalendarGridRowProps>(), {
  as: 'tr',
});

const api = useCalendarGridRow();
const { parts: { row } } = api;

defineExpose({
  $el: api.element,
  element: api.element,
});
</script>

<template>
  <tr
    v-if="as === 'tr'"
    v-bind="row"
    :ref="row.ref"
  >
    <slot :props="row" />
  </tr>
  <TemplateMerge
    v-else-if="as === 'template'"
    :part="row"
  >
    <slot :props="row" />
  </TemplateMerge>
  <Primitive
    v-else
    :as="as"
    v-bind="row"
    :ref="row.ref"
  >
    <slot :props="row" />
  </Primitive>
</template>
