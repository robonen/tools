<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';

/** `<thead>` weekday header wrapper (`aria-hidden="true"`). */
export interface CalendarGridHeadProps extends PrimitiveProps, /* @vue-ignore */ PrimitiveAttributes {}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { Primitive } from '../../../core/primitive';
import { useCalendarGridHead } from '../composables/useCalendarParts';

withDefaults(defineProps<CalendarGridHeadProps>(), {
  as: 'thead',
});

const api = useCalendarGridHead();
const { parts: { head } } = api;

defineExpose({
  $el: api.element,
  element: api.element,
});
</script>

<template>
  <thead
    v-if="as === 'thead'"
    v-bind="head"
    :ref="head.ref"
  >
    <slot :props="head" />
  </thead>
  <TemplateMerge
    v-else-if="as === 'template'"
    :part="head"
  >
    <slot :props="head" />
  </TemplateMerge>
  <Primitive
    v-else
    :as="as"
    v-bind="head"
    :ref="head.ref"
  >
    <slot :props="head" />
  </Primitive>
</template>
