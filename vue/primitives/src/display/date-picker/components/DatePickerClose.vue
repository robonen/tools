<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';

/**
 * Button inside `DatePickerContent` that closes the popover and returns focus
 * to the trigger.
 */
export interface DatePickerCloseProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { Primitive } from '../../../core/primitive';
import { injectDatePickerContext } from '../composables/context';
import { useDatePickerClose } from '../composables/useDatePickerParts';

const props = withDefaults(defineProps<DatePickerCloseProps>(), {
  as: 'button',
});

const picker = injectDatePickerContext();
const api = useDatePickerClose({
  picker,
  nativeButton: () => props.as === 'button',
});

defineExpose({ $el: api.element, element: api.element });

const { parts: { close } } = api;

defineSlots<{
  default?: (props: { props: typeof close.value }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="close">
    <slot :props="close" />
  </TemplateMerge>
  <button
    v-else-if="as === 'button'"
    v-bind="close"
    :ref="close.ref"
  >
    <slot :props="close" />
  </button>
  <Primitive
    v-else
    :as="as"
    v-bind="close"
    :ref="close.ref"
  >
    <slot :props="close" />
  </Primitive>
</template>
