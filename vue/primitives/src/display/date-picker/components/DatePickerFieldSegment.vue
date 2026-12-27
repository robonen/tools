<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';
import type { SegmentPart } from '../composables/dateField';

/**
 * Single segment inside `DatePickerFieldRoot`. Editable parts (`day`, `month`,
 * `year`, `hour`, `minute`, `second`, `dayPeriod`) render as focusable
 * `role="spinbutton"` controls; `'literal'` renders as an `aria-hidden="true"`
 * separator.
 */
export interface DatePickerFieldSegmentProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {
  /** Date/time part edited by this segment. */
  part: SegmentPart;
  /** Optional explicit text override (useful for repeated `'literal'` separators). */
  value?: string;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { Primitive } from '../../../core/primitive';
import { injectDatePickerFieldContext } from '../composables/context';
import { useDatePickerSegment } from '../composables/useDatePickerParts';

const props = withDefaults(defineProps<DatePickerFieldSegmentProps>(), {
  as: 'div',
});

const field = injectDatePickerFieldContext();
const api = useDatePickerSegment({
  field,
  part: () => props.part,
  value: () => props.value,
});

defineExpose({
  $el: api.element,
  element: api.element,
  displayValue: api.displayValue,
  isLiteral: api.isLiteral,
});

const { displayValue, parts: { segment } } = api;

defineSlots<{
  default?: (props: {
    props: typeof segment.value;
    value: string;
  }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="segment">
    <slot :props="segment" :value="displayValue">
      {{ displayValue }}
    </slot>
  </TemplateMerge>
  <div
    v-else-if="as === 'div'"
    v-bind="segment"
    :ref="segment.ref"
  >
    <slot :props="segment" :value="displayValue">
      {{ displayValue }}
    </slot>
  </div>
  <Primitive
    v-else
    :as="as"
    v-bind="segment"
    :ref="segment.ref"
  >
    <slot :props="segment" :value="displayValue">
      {{ displayValue }}
    </slot>
  </Primitive>
</template>
