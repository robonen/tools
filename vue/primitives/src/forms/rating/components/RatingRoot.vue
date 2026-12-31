<script lang="ts">
import type { KeymapOverrides } from '@robonen/vue';
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { Direction } from '../../../utilities/config-provider';
import type { RatingKeyAction } from '../composables/useRating';

/**
 * Accessible star/score rating control (`role="radiogroup"`) supporting whole
 * and half-star (`allowHalf`) precision, hover preview, clearing, RTL keyboard
 * stepping, and native `<form>` submission via `useFormControl`.
 */
export interface RatingRootProps extends /* @vue-ignore */ PrimitiveAttributes {
  /** Controlled rating value (`v-model`). */
  modelValue?: number;
  /** Initial uncontrolled value. @default 0 */
  defaultValue?: number;
  /** Maximum rating items. @default 5 */
  max?: number;
  /** Enable `0.5` step precision. @default false */
  allowHalf?: boolean;
  /** Allow clearing back to `0`. @default true */
  allowClear?: boolean;
  dir?: Direction;
  disabled?: boolean;
  readonly?: boolean;
  required?: boolean;
  name?: string;
  form?: string;
  id?: string;
  keymap?: KeymapOverrides<RatingKeyAction>;
  /** Element tag, component, or `'template'` to merge onto your own element. @default 'div' */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { provideRatingContext } from '../composables/context';
import { useRating } from '../composables/useRating';

const props = withDefaults(defineProps<RatingRootProps>(), {
  modelValue: undefined,
  max: undefined,
  allowHalf: undefined,
  allowClear: undefined,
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
  'update:modelValue': [value: number];
  hover: [value: number | null];
}>();

const api = useRating({
  modelValue: () => props.modelValue,
  defaultValue: props.defaultValue,
  max: () => props.max,
  allowHalf: () => props.allowHalf,
  allowClear: () => props.allowClear,
  dir: () => props.dir,
  disabled: () => props.disabled,
  readonly: () => props.readonly,
  required: () => props.required,
  name: () => props.name,
  form: () => props.form,
  id: () => props.id,
  keymap: () => props.keymap,
  onChange: value => emit('update:modelValue', value),
  onHover: value => emit('hover', value),
});

provideRatingContext(api);
defineExpose({
  element: api.element,
  value: api.value,
  setValue: api.setValue,
});

const { root, input } = api.parts;
const { hasInput } = api;
</script>

<template>
  <template v-if="as === 'template'">
    <TemplateMerge :part="root">
      <slot
        :props="root"
        :items="api.items.value"
        :value="api.value.value"
        :hovered-value="api.hoveredValue.value"
      />
    </TemplateMerge>
    <input v-if="hasInput" v-bind="input" :ref="input.ref">
  </template>
  <div v-else-if="as === 'div'" v-bind="root" :ref="root.ref">
    <slot
      :props="root"
      :items="api.items.value"
      :value="api.value.value"
      :hovered-value="api.hoveredValue.value"
    />
    <input v-if="hasInput" v-bind="input" :ref="input.ref">
  </div>
  <component :is="as" v-else v-bind="root" :ref="root.ref">
    <slot
      :props="root"
      :items="api.items.value"
      :value="api.value.value"
      :hovered-value="api.hoveredValue.value"
    />
    <input v-if="hasInput" v-bind="input" :ref="input.ref">
  </component>
</template>
