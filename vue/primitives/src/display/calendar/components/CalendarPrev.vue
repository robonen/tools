<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';

/** Button paging the calendar backward; auto-disables at `minValue` or `disabled`. */
export interface CalendarPrevProps extends PrimitiveProps, /* @vue-ignore */ PrimitiveAttributes {
  /** Override `prevPage` step for this button. */
  prevPage?: (placeholder: Date) => Date;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { Primitive } from '../../../core/primitive';
import { injectCalendarContext } from '../composables/context';
import { useCalendarPrev } from '../composables/useCalendarParts';

const props = withDefaults(defineProps<CalendarPrevProps>(), {
  as: 'button',
});

const calendar = injectCalendarContext();
const api = useCalendarPrev({
  calendar,
  prevPage: props.prevPage,
  nativeButton: () => props.as === 'button',
});

const { disabled, parts: { prev } } = api;

defineExpose({
  $el: api.element,
  element: api.element,
});

defineSlots<{
  default?: (props: { props: typeof prev.value; disabled: boolean }) => unknown;
}>();
</script>

<template>
  <button
    v-if="as === 'button'"
    v-bind="prev"
    :ref="prev.ref"
  >
    <slot
      :props="prev"
      :disabled="disabled"
    >
      Previous
    </slot>
  </button>
  <TemplateMerge
    v-else-if="as === 'template'"
    :part="prev"
  >
    <slot
      :props="prev"
      :disabled="disabled"
    />
  </TemplateMerge>
  <Primitive
    v-else
    :as="as"
    v-bind="prev"
    :ref="prev.ref"
  >
    <slot
      :props="prev"
      :disabled="disabled"
    >
      Previous
    </slot>
  </Primitive>
</template>
