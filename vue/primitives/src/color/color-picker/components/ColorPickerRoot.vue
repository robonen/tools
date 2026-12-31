<script lang="ts">
import type { ColorFormat } from '@robonen/stdlib';
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/** Composite headless color picker coordinating HSVA color state, popup trigger, and form submission. */
export interface ColorPickerRootProps extends /* @vue-ignore */ PrimitiveAttributes {
  modelValue?: string;
  defaultValue?: string;
  format?: ColorFormat;
  open?: boolean;
  defaultOpen?: boolean;
  disabled?: boolean;
  readonly?: boolean;
  required?: boolean;
  name?: string;
  form?: string;
  id?: string;
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { provideColorPickerContext } from '../composables/context';
import { useColorPicker } from '../composables/useColorPicker';

const props = withDefaults(defineProps<ColorPickerRootProps>(), {
  modelValue: undefined,
  format: undefined,
  open: undefined,
  disabled: undefined,
  readonly: undefined,
  required: undefined,
  name: undefined,
  form: undefined,
  id: undefined,
  as: 'div',
});

const emit = defineEmits<{
  'update:modelValue': [value: string];
  'update:open': [open: boolean];
}>();

const api = useColorPicker({
  modelValue: () => props.modelValue,
  defaultValue: props.defaultValue,
  format: () => props.format,
  open: () => props.open,
  defaultOpen: props.defaultOpen,
  disabled: () => props.disabled,
  readonly: () => props.readonly,
  required: () => props.required,
  name: () => props.name,
  form: () => props.form,
  id: () => props.id,
  onChange: value => emit('update:modelValue', value),
  onOpenChange: open => emit('update:open', open),
});

provideColorPickerContext(api);
defineExpose({
  element: api.element,
  value: api.value,
  hsva: api.hsva,
  open: api.open,
  setColor: api.setColor,
  setOpen: api.setOpen,
});
const { root, input } = api.parts;
const { hasInput } = api;
</script>

<template>
  <template v-if="as === 'template'">
    <TemplateMerge :part="root">
      <slot :props="root" :value="api.value.value" :hsva="api.hsva.value" :css-color="api.cssColor.value" :open="api.open.value" :set-color="api.setColor" />
    </TemplateMerge>
    <input v-if="hasInput" v-bind="input" :ref="input.ref">
  </template>
  <div v-else-if="as === 'div'" v-bind="root" :ref="root.ref">
    <slot :props="root" :value="api.value.value" :hsva="api.hsva.value" :css-color="api.cssColor.value" :open="api.open.value" :set-color="api.setColor" />
    <input v-if="hasInput" v-bind="input" :ref="input.ref">
  </div>
  <component :is="as" v-else v-bind="root" :ref="root.ref">
    <slot :props="root" :value="api.value.value" :hsva="api.hsva.value" :css-color="api.cssColor.value" :open="api.open.value" :set-color="api.setColor" />
    <input v-if="hasInput" v-bind="input" :ref="input.ref">
  </component>
</template>
