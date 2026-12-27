<script lang="ts">
import type { Keymap } from '@robonen/vue';
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { ComboboxNavAction } from '../composables/useComboboxInput';

/**
 * Searchable text field (`role="combobox"`) that filters options and drives
 * `aria-activedescendant` keyboard navigation.
 */
export interface ComboboxInputProps extends /* @vue-ignore */ PrimitiveAttributes {
  /** Disable the input independently of the root. @default false */
  disabled?: boolean;
  /** Focus the input shortly after mount. @default false */
  autoFocus?: boolean;
  /** Open the popup when this input receives focus (OR-combined with root `openOnFocus`). @default false */
  openOnFocus?: boolean;
  /** Open the popup when this input is clicked (OR-combined with root `openOnClick`). @default false */
  openOnClick?: boolean;
  /** Custom navigation key bindings. */
  keymap?: Keymap<ComboboxNavAction>;
  /** Explicit element id. */
  id?: string;
  /** Element or component to render, or `'template'` to merge onto child. @default 'input' */
  as?: string | Component;
}

export interface ComboboxInputEmits {
  'update:searchTerm': [value: string];
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { Primitive } from '../../../core/primitive';
import { injectComboboxContext } from '../composables/context';
import { useComboboxInput } from '../composables/useComboboxInput';

const props = withDefaults(defineProps<ComboboxInputProps>(), {
  disabled: undefined,
  autoFocus: undefined,
  openOnFocus: undefined,
  openOnClick: undefined,
});

const emit = defineEmits<ComboboxInputEmits>();

const combobox = injectComboboxContext();
const api = useComboboxInput({
  combobox,
  disabled: () => props.disabled,
  autoFocus: () => props.autoFocus,
  openOnFocus: () => props.openOnFocus,
  openOnClick: () => props.openOnClick,
  keymap: () => props.keymap,
  id: () => props.id,
  onInput: val => emit('update:searchTerm', val),
});

defineExpose({ element: api.element });

const { input } = api.parts;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="input">
    <slot :props="input" />
  </TemplateMerge>
  <input v-else-if="!as || as === 'input'" v-bind="input" :ref="input.ref">
  <Primitive v-else :as="as" v-bind="input" :ref="input.ref">
    <slot />
  </Primitive>
</template>
