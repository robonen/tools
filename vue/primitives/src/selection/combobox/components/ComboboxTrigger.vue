<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/**
 * Secondary toggle button (chevron) beside `ComboboxInput` that opens or closes
 * the popup without entering the tab order (`tabindex="-1"`).
 */
export interface ComboboxTriggerProps extends /* @vue-ignore */ PrimitiveAttributes {
  /** Disable the trigger independently of the root. @default false */
  disabled?: boolean;
  /** Element or component to render, or `'template'` to merge onto child. @default 'button' */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { Primitive } from '../../../core/primitive';
import { injectComboboxContext } from '../composables/context';
import { useComboboxTrigger } from '../composables/useComboboxInput';

const props = withDefaults(defineProps<ComboboxTriggerProps>(), {
  disabled: undefined,
});

const combobox = injectComboboxContext();
const api = useComboboxTrigger({
  combobox,
  disabled: () => props.disabled,
});

defineExpose({ element: api.element });

const { open: isOpen } = combobox;
const { disabled: isDisabled } = api;
const { trigger } = api.parts;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="trigger">
    <slot :props="trigger" :open="isOpen" :disabled="isDisabled" />
  </TemplateMerge>
  <button v-else-if="!as || as === 'button'" v-bind="trigger" :ref="trigger.ref">
    <slot :open="isOpen" :disabled="isDisabled" />
  </button>
  <Primitive v-else :as="as" v-bind="trigger" :ref="trigger.ref">
    <slot :open="isOpen" :disabled="isDisabled" />
  </Primitive>
</template>
