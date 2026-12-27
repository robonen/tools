<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/**
 * Clear button (`aria-label="Clear"`) that resets `searchTerm` (and `modelValue`
 * when `resetModelValueOnClear` is enabled) and focuses `ComboboxInput`.
 */
export interface ComboboxCancelProps extends /* @vue-ignore */ PrimitiveAttributes {
  /** Disable the clear button independently of the root. @default false */
  disabled?: boolean;
  /** Element or component to render, or `'template'` to merge onto child. @default 'button' */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { Primitive } from '../../../core/primitive';
import { injectComboboxContext } from '../composables/context';
import { useComboboxCancel } from '../composables/useComboboxInput';

const props = withDefaults(defineProps<ComboboxCancelProps>(), {
  disabled: undefined,
});

const combobox = injectComboboxContext();
const api = useComboboxCancel({
  combobox,
  disabled: () => props.disabled,
});

defineExpose({ element: api.element });

const { disabled: isDisabled } = api;
const { cancel } = api.parts;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="cancel">
    <slot :props="cancel" :disabled="isDisabled" />
  </TemplateMerge>
  <button v-else-if="!as || as === 'button'" v-bind="cancel" :ref="cancel.ref">
    <slot :disabled="isDisabled" />
  </button>
  <Primitive v-else :as="as" v-bind="cancel" :ref="cancel.ref">
    <slot :disabled="isDisabled" />
  </Primitive>
</template>
