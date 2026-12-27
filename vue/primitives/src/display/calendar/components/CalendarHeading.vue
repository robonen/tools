<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';

/** Visible month/year heading (`aria-hidden="true"` because SR reads the live heading). */
export interface CalendarHeadingProps extends PrimitiveProps, /* @vue-ignore */ PrimitiveAttributes {}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { Primitive } from '../../../core/primitive';
import { injectCalendarContext } from '../composables/context';
import { useCalendarHeading } from '../composables/useCalendarParts';

withDefaults(defineProps<CalendarHeadingProps>(), {
  as: 'div',
});

const calendar = injectCalendarContext();
const api = useCalendarHeading({ calendar });
const { headingValue, parts: { heading } } = api;

defineExpose({
  $el: api.element,
  element: api.element,
});

defineSlots<{
  default?: (props: { props: typeof heading.value; headingValue: string }) => unknown;
}>();
</script>

<template>
  <div
    v-if="as === 'div'"
    v-bind="heading"
    :ref="heading.ref"
  >
    <slot
      :props="heading"
      :heading-value="headingValue"
    >
      {{ headingValue }}
    </slot>
  </div>
  <TemplateMerge
    v-else-if="as === 'template'"
    :part="heading"
  >
    <slot
      :props="heading"
      :heading-value="headingValue"
    />
  </TemplateMerge>
  <Primitive
    v-else
    :as="as"
    v-bind="heading"
    :ref="heading.ref"
  >
    <slot
      :props="heading"
      :heading-value="headingValue"
    >
      {{ headingValue }}
    </slot>
  </Primitive>
</template>
