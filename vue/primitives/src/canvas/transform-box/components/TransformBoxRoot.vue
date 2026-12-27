<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';
import type { TransformBoxDirection } from '../composables/useTransformBox';
import type { TransformBoxPivot, TransformBoxValue } from '../composables/utils';

/**
 * Headless move / scale / rotate bounding box (`{ x, y, width, height, rotation }`).
 */
export interface TransformBoxRootProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {
  /** Controlled transform (`v-model`); `null` resets to `defaultValue`. */
  modelValue?: TransformBoxValue | null;
  /** Uncontrolled initial transform. @default { x: 0, y: 0, width: 100, height: 100, rotation: 0 } */
  defaultValue?: TransformBoxValue;
  /** Controlled selected state (`v-model:selected`). */
  selected?: boolean;
  /** Uncontrolled initial selected state. @default true */
  defaultSelected?: boolean;
  /** Locked `width / height` ratio during scaling (`null` = free). @default null */
  aspectRatio?: number | null;
  /** Rotation snap degrees while `Shift` is held (`0` = disabled). @default 0 */
  rotationSnap?: number;
  /** Allow edges to flip past their anchor. @default true */
  allowFlip?: boolean;
  /** Minimum box width. @default 1 */
  minWidth?: number;
  /** Minimum box height. @default 1 */
  minHeight?: number;
  /** Pivot for rotation & symmetric (`Alt`) resize. @default 'center' */
  pivot?: TransformBoxPivot;
  /** Arrow move/resize step. @default 1 */
  keyboardStep?: number;
  /** `Shift+Arrow` move step. @default 10 */
  keyboardLargeStep?: number;
  /** Arrow rotation step in degrees. @default 1 */
  rotationStep?: number;
  /** Disable all interaction. @default false */
  disabled?: boolean;
  /** Writing direction (`ConfigProvider` fallback, else `'ltr'`). */
  dir?: TransformBoxDirection;
}

export interface TransformBoxRootEmits {
  'update:modelValue': [value: TransformBoxValue];
  'update:selected': [selected: boolean];
  transformCommit: [value: TransformBoxValue];
}
</script>

<script setup lang="ts">
import { useAttrs } from 'vue';
import { TemplateMerge } from '../../../core/parts';
import { provideTransformBoxContext } from '../composables/context';
import { useTransformBox } from '../composables/useTransformBox';

const props = withDefaults(defineProps<TransformBoxRootProps>(), {
  as: 'div',
  modelValue: undefined,
  defaultValue: undefined,
  selected: undefined,
  defaultSelected: undefined,
  aspectRatio: undefined,
  rotationSnap: undefined,
  allowFlip: undefined,
  minWidth: undefined,
  minHeight: undefined,
  pivot: undefined,
  keyboardStep: undefined,
  keyboardLargeStep: undefined,
  rotationStep: undefined,
  disabled: undefined,
  dir: undefined,
});

const emit = defineEmits<TransformBoxRootEmits>();
const attrs = useAttrs();

const api = useTransformBox({
  modelValue: () => props.modelValue,
  defaultValue: () => props.defaultValue,
  selected: () => props.selected,
  defaultSelected: () => props.defaultSelected,
  aspectRatio: () => props.aspectRatio,
  rotationSnap: () => props.rotationSnap,
  allowFlip: () => props.allowFlip,
  minWidth: () => props.minWidth,
  minHeight: () => props.minHeight,
  pivot: () => props.pivot,
  keyboardStep: () => props.keyboardStep,
  keyboardLargeStep: () => props.keyboardLargeStep,
  rotationStep: () => props.rotationStep,
  disabled: () => props.disabled,
  dir: () => props.dir,
  labelled: () => (attrs['aria-label'] ?? attrs['aria-labelledby']) !== undefined,
  onChange: val => emit('update:modelValue', val),
  onSelectedChange: sel => emit('update:selected', sel),
  onCommit: val => emit('transformCommit', val),
});

provideTransformBoxContext(api);

defineExpose({
  element: api.element,
  value: api.value,
  selected: api.selected,
});

const { value: currentTransform, selected: isSelected, transforming, parts: { root } } = api;

defineSlots<{
  default?: (props: {
    props: typeof root.value;
    value: TransformBoxValue;
    selected: boolean;
    transforming: boolean;
  }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="root">
    <slot
      :props="root"
      :value="currentTransform"
      :selected="isSelected"
      :transforming="transforming"
    />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="root" :ref="root.ref">
    <slot
      :props="root"
      :value="currentTransform"
      :selected="isSelected"
      :transforming="transforming"
    />
  </div>
  <component :is="as" v-else v-bind="root" :ref="root.ref">
    <slot
      :props="root"
      :value="currentTransform"
      :selected="isSelected"
      :transforming="transforming"
    />
  </component>
</template>
