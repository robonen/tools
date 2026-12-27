<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';
import type { SegmentContent } from '../composables/dateField';

/**
 * Segmented `role="group"` date/time field managing locale-ordered
 * `role="spinbutton"` segments (`DatePickerFieldSegment`) with Arrow
 * increment/decrement, numeric type-ahead + auto-advance, Backspace, `a`/`p`
 * AM/PM, and RTL-aware `ArrowLeft`/`ArrowRight` focus movement.
 */
export interface DatePickerFieldRootProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {
  /** Accessible label for the `role="group"` container. */
  label?: string;
}

export interface DatePickerFieldRootSlot {
  default?: (props: {
    props: Record<string, unknown>;
    segments: SegmentContent[];
    modelValue: Date | undefined;
    isInvalid: boolean;
  }) => unknown;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { Primitive } from '../../../core/primitive';
import { injectDatePickerContext, provideDatePickerFieldContext } from '../composables/context';
import { useDatePickerField } from '../composables/useDatePickerParts';

const props = withDefaults(defineProps<DatePickerFieldRootProps>(), {
  as: 'div',
});

defineSlots<DatePickerFieldRootSlot>();

const picker = injectDatePickerContext();
const api = useDatePickerField({
  picker,
  label: () => props.label,
});

provideDatePickerFieldContext(api);

defineExpose({
  $el: api.element,
  element: api.element,
  segmentValues: api.segmentValues,
  segmentContents: api.segmentContents,
  commit: api.commit,
});

const { segmentContents, isInvalid, parts: { field } } = api;
const { modelValue } = picker;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="field">
    <slot
      :props="field"
      :segments="segmentContents"
      :model-value="modelValue"
      :is-invalid="isInvalid"
    />
  </TemplateMerge>
  <div
    v-else-if="as === 'div'"
    v-bind="field"
    :ref="field.ref"
  >
    <slot
      :props="field"
      :segments="segmentContents"
      :model-value="modelValue"
      :is-invalid="isInvalid"
    />
  </div>
  <Primitive
    v-else
    :as="as"
    v-bind="field"
    :ref="field.ref"
  >
    <slot
      :props="field"
      :segments="segmentContents"
      :model-value="modelValue"
      :is-invalid="isInvalid"
    />
  </Primitive>
</template>
