<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';

/** Button paging the calendar forward; auto-disables at `maxValue` or `disabled`. */
export interface CalendarNextProps extends PrimitiveProps, /* @vue-ignore */ PrimitiveAttributes {
  /** Override `nextPage` step for this button. */
  nextPage?: (placeholder: Date) => Date;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { Primitive } from '../../../core/primitive';
import { injectCalendarContext } from '../composables/context';
import { useCalendarNext } from '../composables/useCalendarParts';

const props = withDefaults(defineProps<CalendarNextProps>(), {
  as: 'button',
});

const calendar = injectCalendarContext();
const api = useCalendarNext({
  calendar,
  nextPage: props.nextPage,
  nativeButton: () => props.as === 'button',
});

const { disabled, parts: { next } } = api;

defineExpose({
  $el: api.element,
  element: api.element,
});

defineSlots<{
  default?: (props: { props: typeof next.value; disabled: boolean }) => unknown;
}>();
</script>

<template>
  <button
    v-if="as === 'button'"
    v-bind="next"
    :ref="next.ref"
  >
    <slot
      :props="next"
      :disabled="disabled"
    >
      Next
    </slot>
  </button>
  <TemplateMerge
    v-else-if="as === 'template'"
    :part="next"
  >
    <slot
      :props="next"
      :disabled="disabled"
    />
  </TemplateMerge>
  <Primitive
    v-else
    :as="as"
    v-bind="next"
    :ref="next.ref"
  >
    <slot
      :props="next"
      :disabled="disabled"
    >
      Next
    </slot>
  </Primitive>
</template>
