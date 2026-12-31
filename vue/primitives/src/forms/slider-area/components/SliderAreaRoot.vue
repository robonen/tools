<script lang="ts">
import type { KeymapOverrides } from '@robonen/vue';
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { Direction } from '../../../utilities/config-provider';
import type { SliderAreaKeyAction, SliderAreaValue } from '../composables/useSliderArea';

/** 2D XY slider plane supporting pointer dragging, 4-way keyboard stepping, and `<form>` submission. */
export interface SliderAreaRootProps extends /* @vue-ignore */ PrimitiveAttributes {
  modelValue?: SliderAreaValue;
  defaultValue?: SliderAreaValue;
  minX?: number;
  maxX?: number;
  minY?: number;
  maxY?: number;
  stepX?: number;
  stepY?: number;
  invertedY?: boolean;
  dir?: Direction;
  disabled?: boolean;
  readonly?: boolean;
  required?: boolean;
  name?: string;
  form?: string;
  id?: string;
  keymap?: KeymapOverrides<SliderAreaKeyAction>;
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { provideSliderAreaContext } from '../composables/context';
import { useSliderArea } from '../composables/useSliderArea';

const props = withDefaults(defineProps<SliderAreaRootProps>(), {
  modelValue: undefined,
  minX: undefined,
  maxX: undefined,
  minY: undefined,
  maxY: undefined,
  stepX: undefined,
  stepY: undefined,
  invertedY: undefined,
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

const emit = defineEmits<{ 'update:modelValue': [value: SliderAreaValue] }>();

const api = useSliderArea({
  modelValue: () => props.modelValue,
  defaultValue: props.defaultValue,
  minX: () => props.minX,
  maxX: () => props.maxX,
  minY: () => props.minY,
  maxY: () => props.maxY,
  stepX: () => props.stepX,
  stepY: () => props.stepY,
  invertedY: () => props.invertedY,
  dir: () => props.dir,
  disabled: () => props.disabled,
  readonly: () => props.readonly,
  required: () => props.required,
  name: () => props.name,
  form: () => props.form,
  id: () => props.id,
  keymap: () => props.keymap,
  onChange: value => emit('update:modelValue', value),
});

provideSliderAreaContext(api);
defineExpose({ element: api.element, value: api.value, setValue: api.setValue });
const { root, input } = api.parts;
const { hasInput } = api;
</script>

<template>
  <template v-if="as === 'template'">
    <TemplateMerge :part="root">
      <slot :props="root" :value="api.value.value" :percent-x="api.percentX.value" :percent-y="api.percentY.value" />
    </TemplateMerge>
    <input v-if="hasInput" v-bind="input" :ref="input.ref">
  </template>
  <div v-else-if="as === 'div'" v-bind="root" :ref="root.ref">
    <slot :props="root" :value="api.value.value" :percent-x="api.percentX.value" :percent-y="api.percentY.value" />
    <input v-if="hasInput" v-bind="input" :ref="input.ref">
  </div>
  <component :is="as" v-else v-bind="root" :ref="root.ref">
    <slot :props="root" :value="api.value.value" :percent-x="api.percentX.value" :percent-y="api.percentY.value" />
    <input v-if="hasInput" v-bind="input" :ref="input.ref">
  </component>
</template>
