<script lang="ts">
import type { ButtonHTMLAttributes } from 'vue';
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';

/**
 * Button toggling the date-picker popover (`aria-haspopup="dialog"`,
 * `aria-expanded`, conditional `aria-controls`). Serves as the popper anchor
 * unless a `DatePickerAnchor` is mounted.
 */
export interface DatePickerTriggerProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes,
  /* @vue-ignore */ Pick<ButtonHTMLAttributes, 'disabled'> {
  /** Disable the trigger independently of the root picker. */
  disabled?: boolean;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { Primitive } from '../../../core/primitive';
import { injectDatePickerContext } from '../composables/context';
import { useDatePickerTrigger } from '../composables/useDatePickerParts';

const props = withDefaults(defineProps<DatePickerTriggerProps>(), {
  as: 'button',
  disabled: undefined,
});

const picker = injectDatePickerContext();
const api = useDatePickerTrigger({
  picker,
  disabled: () => props.disabled,
  nativeButton: () => props.as === 'button',
});

defineExpose({ $el: api.element, element: api.element });

const { parts: { trigger } } = api;

defineSlots<{
  default?: (props: { props: typeof trigger.value }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="trigger">
    <slot :props="trigger" />
  </TemplateMerge>
  <button
    v-else-if="as === 'button'"
    v-bind="trigger"
    :ref="trigger.ref"
  >
    <slot :props="trigger" />
  </button>
  <Primitive
    v-else
    :as="as"
    v-bind="trigger"
    :ref="trigger.ref"
  >
    <slot :props="trigger" />
  </Primitive>
</template>
