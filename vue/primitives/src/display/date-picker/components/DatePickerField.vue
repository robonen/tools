<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';

/**
 * Plain `<input>` displaying the formatted date. When `editable`, parses
 * localized digit sequences or ISO/adapter strings on `Enter` and `blur` and
 * commits them back to `DatePickerRoot`.
 */
export interface DatePickerFieldProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {
  /** Allow typing into the input. @default false */
  editable?: boolean;
  /** `Intl.DateTimeFormatOptions` for display and localized numeric parsing. */
  format?: Intl.DateTimeFormatOptions;
  /** Placeholder text when no date is selected. */
  placeholderText?: string;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { Primitive } from '../../../core/primitive';
import { injectDatePickerContext } from '../composables/context';
import { useDatePickerPlainField } from '../composables/useDatePickerParts';

const props = withDefaults(defineProps<DatePickerFieldProps>(), {
  as: 'input',
  editable: undefined,
});

const picker = injectDatePickerContext();
const api = useDatePickerPlainField({
  picker,
  editable: () => props.editable,
  format: () => props.format,
  placeholderText: () => props.placeholderText,
});

defineExpose({
  $el: api.element,
  element: api.element,
  displayValue: api.displayValue,
  commit: api.commit,
});

const { parts: { input } } = api;

defineSlots<{
  default?: (props: { props: typeof input.value }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="input">
    <slot :props="input" />
  </TemplateMerge>
  <input
    v-else-if="as === 'input'"
    v-bind="input"
    :ref="input.ref"
  >
  <Primitive
    v-else
    :as="as"
    v-bind="input"
    :ref="input.ref"
  >
    <slot :props="input" />
  </Primitive>
</template>
