<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';

/** `<tbody>` week-row container inside `CalendarGrid`. */
export interface CalendarGridBodyProps extends PrimitiveProps, /* @vue-ignore */ PrimitiveAttributes {}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { Primitive } from '../../../core/primitive';
import { useCalendarGridBody } from '../composables/useCalendarParts';

withDefaults(defineProps<CalendarGridBodyProps>(), {
  as: 'tbody',
});

const api = useCalendarGridBody();
const { parts: { body } } = api;

defineExpose({
  $el: api.element,
  element: api.element,
});
</script>

<template>
  <tbody
    v-if="as === 'tbody'"
    v-bind="body"
    :ref="body.ref"
  >
    <slot :props="body" />
  </tbody>
  <TemplateMerge
    v-else-if="as === 'template'"
    :part="body"
  >
    <slot :props="body" />
  </TemplateMerge>
  <Primitive
    v-else
    :as="as"
    v-bind="body"
    :ref="body.ref"
  >
    <slot :props="body" />
  </Primitive>
</template>
