<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/**
 * Clear/reset button for a command palette: empties `searchTerm`, refocuses
 * `CommandInput`, and — when `resetValue` is set — also clears `modelValue`.
 */
export interface CommandCancelProps extends /* @vue-ignore */ PrimitiveAttributes {
  /** Also clear the committed `modelValue` in addition to `searchTerm`. */
  resetValue?: boolean;
  /** Accessible label for the control. @default 'Clear search' */
  label?: string;
  /** Disable the clear button. */
  disabled?: boolean;
  /**
   * Element to render: a tag, a component, or `'template'` to merge onto your
   * own element via slot `props`.
   *
   * @default 'button'
   */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectCommandContext } from '../composables/context';
import { useCommandCancel } from '../composables/useCommandStates';

const props = withDefaults(defineProps<CommandCancelProps>(), {
  resetValue: undefined,
  disabled: undefined,
  as: 'button',
});

const api = useCommandCancel({
  command: injectCommandContext(),
  resetValue: () => props.resetValue,
  label: () => props.label,
  disabled: () => props.disabled,
  nativeButton: () => props.as === 'button',
});

defineExpose({ element: api.element });
const { parts: { cancel } } = api;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="cancel">
    <slot :props="cancel" />
  </TemplateMerge>
  <button v-else-if="as === 'button'" v-bind="cancel" :ref="cancel.ref">
    <slot :props="cancel" />
  </button>
  <component :is="as" v-else v-bind="cancel" :ref="cancel.ref">
    <slot :props="cancel" />
  </component>
</template>
