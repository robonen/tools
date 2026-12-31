<script lang="ts">
import type { KeymapOverrides } from '@robonen/vue';
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { Direction } from '../../../utilities/config-provider';
import type { AutocompleteKeyAction, AutocompleteOption } from '../composables/useAutocomplete';

/** Free-text input with filtered suggestions and optional creatable custom values. */
export interface AutocompleteRootProps extends /* @vue-ignore */ PrimitiveAttributes {
  modelValue?: string;
  defaultValue?: string;
  options?: ReadonlyArray<string | AutocompleteOption>;
  filter?: (option: AutocompleteOption, query: string) => boolean;
  creatable?: boolean;
  openOnFocus?: boolean;
  open?: boolean;
  defaultOpen?: boolean;
  dir?: Direction;
  disabled?: boolean;
  readonly?: boolean;
  required?: boolean;
  name?: string;
  form?: string;
  id?: string;
  keymap?: KeymapOverrides<AutocompleteKeyAction>;
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { provideAutocompleteContext } from '../composables/context';
import { useAutocomplete } from '../composables/useAutocomplete';

const props = withDefaults(defineProps<AutocompleteRootProps>(), {
  modelValue: undefined,
  options: undefined,
  filter: undefined,
  creatable: undefined,
  openOnFocus: undefined,
  open: undefined,
  dir: undefined,
  disabled: undefined,
  readonly: undefined,
  required: undefined,
  name: undefined,
  form: undefined,
  id: undefined,
  keymap: undefined,
  as: 'div',
});

const emit = defineEmits<{
  'update:modelValue': [value: string];
  'update:open': [open: boolean];
  select: [option: AutocompleteOption];
  create: [value: string];
}>();

const api = useAutocomplete({
  modelValue: () => props.modelValue,
  defaultValue: props.defaultValue,
  options: () => props.options,
  filter: props.filter,
  creatable: () => props.creatable,
  openOnFocus: () => props.openOnFocus,
  open: () => props.open,
  defaultOpen: props.defaultOpen,
  dir: () => props.dir,
  disabled: () => props.disabled,
  readonly: () => props.readonly,
  required: () => props.required,
  name: () => props.name,
  form: () => props.form,
  id: () => props.id,
  keymap: () => props.keymap,
  onChange: value => emit('update:modelValue', value),
  onOpenChange: open => emit('update:open', open),
  onSelect: opt => emit('select', opt),
  onCreate: val => emit('create', val),
});

provideAutocompleteContext(api);
defineExpose({ element: api.element, inputElement: api.inputElement, value: api.value, open: api.open, clear: api.clear });
const { root, formInput } = api.parts;
const { hasInput } = api;
</script>

<template>
  <template v-if="as === 'template'">
    <TemplateMerge :part="root">
      <slot
        :props="root"
        :value="api.value.value"
        :open="api.open.value"
        :options="api.filteredOptions.value"
        :can-create="api.canCreate.value"
        :create="api.createCurrent"
      />
    </TemplateMerge>
    <input v-if="hasInput" v-bind="formInput" :ref="formInput.ref">
  </template>
  <div v-else-if="as === 'div'" v-bind="root" :ref="root.ref">
    <slot
      :props="root"
      :value="api.value.value"
      :open="api.open.value"
      :options="api.filteredOptions.value"
      :can-create="api.canCreate.value"
      :create="api.createCurrent"
    />
    <input v-if="hasInput" v-bind="formInput" :ref="formInput.ref">
  </div>
  <component :is="as" v-else v-bind="root" :ref="root.ref">
    <slot
      :props="root"
      :value="api.value.value"
      :open="api.open.value"
      :options="api.filteredOptions.value"
      :can-create="api.canCreate.value"
      :create="api.createCurrent"
    />
    <input v-if="hasInput" v-bind="formInput" :ref="formInput.ref">
  </component>
</template>
