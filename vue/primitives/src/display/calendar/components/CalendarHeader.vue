<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';

/** Layout bar holding `CalendarPrev`, `CalendarHeading`, and `CalendarNext`. */
export interface CalendarHeaderProps extends PrimitiveProps, /* @vue-ignore */ PrimitiveAttributes {}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { Primitive } from '../../../core/primitive';
import { useCalendarHeader } from '../composables/useCalendarParts';

withDefaults(defineProps<CalendarHeaderProps>(), {
  as: 'div',
});

const api = useCalendarHeader();
const { parts: { header } } = api;

defineExpose({
  $el: api.element,
  element: api.element,
});
</script>

<template>
  <div
    v-if="as === 'div'"
    v-bind="header"
    :ref="header.ref"
  >
    <slot :props="header" />
  </div>
  <TemplateMerge
    v-else-if="as === 'template'"
    :part="header"
  >
    <slot :props="header" />
  </TemplateMerge>
  <Primitive
    v-else
    :as="as"
    v-bind="header"
    :ref="header.ref"
  >
    <slot :props="header" />
  </Primitive>
</template>
