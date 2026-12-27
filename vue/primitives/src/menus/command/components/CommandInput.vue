<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/**
 * Search box (`role="combobox"`) that drives the command palette: typing
 * updates `searchTerm`, while `ArrowUp`/`ArrowDown`, `Home`/`End`,
 * `PageUp`/`PageDown`, and IME-safe `Enter` move `aria-activedescendant` and
 * commit the highlighted option.
 */
export interface CommandInputProps extends /* @vue-ignore */ PrimitiveAttributes {
  /** Optional controlled input value synced into the root `searchTerm`. */
  modelValue?: string;
  /** Disable the search input. */
  disabled?: boolean;
  /** Focus the input when mounted. */
  autoFocus?: boolean;
  /**
   * Element to render: a tag, a component, or `'template'` to merge onto your
   * own element via slot `props`.
   *
   * @default 'input'
   */
  as?: string | Component;
}

export interface CommandInputEmits {
  'update:modelValue': [value: string];
  'update:searchTerm': [value: string];
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectCommandContext } from '../composables/context';
import { useCommandInput } from '../composables/useCommandInput';

const props = withDefaults(defineProps<CommandInputProps>(), {
  modelValue: undefined,
  disabled: undefined,
  autoFocus: undefined,
  as: 'input',
});

const emit = defineEmits<CommandInputEmits>();

const api = useCommandInput({
  command: injectCommandContext(),
  modelValue: () => props.modelValue,
  disabled: () => props.disabled,
  autoFocus: () => props.autoFocus,
  onInput: (val) => {
    emit('update:modelValue', val);
    emit('update:searchTerm', val);
  },
});

defineExpose({ element: api.element });
const { parts: { input } } = api;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="input">
    <slot :props="input" />
  </TemplateMerge>
  <input v-else-if="as === 'input'" v-bind="input" :ref="input.ref">
  <component :is="as" v-else v-bind="input" :ref="input.ref">
    <slot :props="input" />
  </component>
</template>
