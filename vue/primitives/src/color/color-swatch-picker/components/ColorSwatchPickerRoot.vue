<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { Direction } from '../../../utilities/config-provider';

/** Roving-focus palette picker (`role="listbox"`) for choosing preset colors. */
export interface ColorSwatchPickerRootProps extends /* @vue-ignore */ PrimitiveAttributes {
  modelValue?: string;
  defaultValue?: string;
  orientation?: 'horizontal' | 'vertical' | 'both';
  dir?: Direction;
  loop?: boolean;
  disabled?: boolean;
  required?: boolean;
  name?: string;
  form?: string;
  id?: string;
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { provideColorSwatchPickerContext } from '../composables/context';
import { useColorSwatchPicker } from '../composables/useColorSwatchPicker';

const props = withDefaults(defineProps<ColorSwatchPickerRootProps>(), {
  modelValue: undefined,
  orientation: undefined,
  dir: undefined,
  loop: undefined,
  disabled: undefined,
  required: undefined,
  name: undefined,
  form: undefined,
  id: undefined,
  as: 'div',
});

const emit = defineEmits<{ 'update:modelValue': [value: string] }>();

const api = useColorSwatchPicker({
  modelValue: () => props.modelValue,
  defaultValue: props.defaultValue,
  orientation: () => props.orientation,
  dir: () => props.dir,
  loop: () => props.loop,
  disabled: () => props.disabled,
  required: () => props.required,
  name: () => props.name,
  form: () => props.form,
  id: () => props.id,
  onChange: value => emit('update:modelValue', value),
});

provideColorSwatchPickerContext(api);
defineExpose({ element: api.element, value: api.value, select: api.select });
const { root, input } = api.parts;
const { hasInput } = api;
</script>

<template>
  <template v-if="as === 'template'">
    <TemplateMerge :part="root">
      <slot :props="root" :value="api.value.value" />
    </TemplateMerge>
    <input v-if="hasInput" v-bind="input" :ref="input.ref">
  </template>
  <div v-else-if="as === 'div'" v-bind="root" :ref="root.ref">
    <slot :props="root" :value="api.value.value" />
    <input v-if="hasInput" v-bind="input" :ref="input.ref">
  </div>
  <component :is="as" v-else v-bind="root" :ref="root.ref">
    <slot :props="root" :value="api.value.value" />
    <input v-if="hasInput" v-bind="input" :ref="input.ref">
  </component>
</template>
