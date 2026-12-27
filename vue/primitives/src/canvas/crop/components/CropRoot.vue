<script lang="ts">
import type { KeymapOverrides } from '@robonen/vue';
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';
import type { CropAction, CropDirection, CropUnits } from '../composables/useCrop';
import type { CropRect } from '../composables/utils';

/**
 * Headless crop selector rendered over a media element (`<img>`, `<video>`, `<canvas>`).
 */
export interface CropRootProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {
  /** Controlled crop rectangle (`v-model`); `null` = empty selection. */
  modelValue?: CropRect | null;
  /** Uncontrolled initial crop rectangle. @default null */
  defaultValue?: CropRect | null;
  /** Coordinate space (`'normalized'` or `'pixels'`). @default 'normalized' */
  units?: CropUnits;
  /** Locked visual `width / height` ratio, or `null` for free resize. @default null */
  aspectRatio?: number | null;
  /** Minimum crop width in `units`. @default 0 */
  minWidth?: number;
  /** Minimum crop height in `units`. @default 0 */
  minHeight?: number;
  /** Media width in pixels (read from `CanvasStage` when omitted). */
  mediaWidth?: number;
  /** Media height in pixels (read from `CanvasStage` when omitted). */
  mediaHeight?: number;
  /** Keep rect within media bounds. @default true */
  constrain?: boolean;
  /** Enable rule-of-thirds grid. @default true */
  grid?: boolean;
  /** Draw a new rect when pressing empty media. @default true */
  createOnEmpty?: boolean;
  /** Keyboard nudge step in normalized units. @default 0.01 */
  keyboardStep?: number;
  /** Large keyboard step (`Shift+Arrow`). @default keyboardStep * 10 */
  keyboardLargeStep?: number;
  /** Disable all interaction. @default false */
  disabled?: boolean;
  /** Writing direction (`ConfigProvider` fallback, else `'ltr'`). */
  dir?: CropDirection;
  /** Custom keyboard mapping overriding default arrow keys. */
  keymap?: KeymapOverrides<CropAction>;
}

export interface CropRootEmits {
  'update:modelValue': [rect: CropRect | null];
  cropCommit: [rect: CropRect | null];
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { provideCropContext } from '../composables/context';
import { useCrop } from '../composables/useCrop';

const props = withDefaults(defineProps<CropRootProps>(), {
  as: 'div',
  modelValue: undefined,
  defaultValue: undefined,
  units: undefined,
  aspectRatio: undefined,
  minWidth: undefined,
  minHeight: undefined,
  mediaWidth: undefined,
  mediaHeight: undefined,
  constrain: undefined,
  grid: undefined,
  createOnEmpty: undefined,
  keyboardStep: undefined,
  keyboardLargeStep: undefined,
  disabled: undefined,
  dir: undefined,
  keymap: undefined,
});

const emit = defineEmits<CropRootEmits>();

const api = useCrop({
  modelValue: () => props.modelValue,
  defaultValue: () => props.defaultValue,
  units: () => props.units,
  aspectRatio: () => props.aspectRatio,
  minWidth: () => props.minWidth,
  minHeight: () => props.minHeight,
  mediaWidth: () => props.mediaWidth,
  mediaHeight: () => props.mediaHeight,
  constrain: () => props.constrain,
  grid: () => props.grid,
  createOnEmpty: () => props.createOnEmpty,
  keyboardStep: () => props.keyboardStep,
  keyboardLargeStep: () => props.keyboardLargeStep,
  disabled: () => props.disabled,
  dir: () => props.dir,
  keymap: () => props.keymap,
  onChange: val => emit('update:modelValue', val),
  onCommit: val => emit('cropCommit', val),
});

provideCropContext(api);

defineExpose({
  element: api.element,
  rect: api.rect,
  isEmpty: api.isEmpty,
  setRect: api.setRect,
});

const { rect, isEmpty, isCropping, parts: { root } } = api;

defineSlots<{
  default?: (props: {
    props: typeof root.value;
    rect: CropRect | null;
    isEmpty: boolean;
    isCropping: boolean;
  }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="root">
    <slot :props="root" :rect="rect" :is-empty="isEmpty" :is-cropping="isCropping" />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="root" :ref="root.ref">
    <slot :props="root" :rect="rect" :is-empty="isEmpty" :is-cropping="isCropping" />
  </div>
  <component :is="as" v-else v-bind="root" :ref="root.ref">
    <slot :props="root" :rect="rect" :is-empty="isEmpty" :is-cropping="isCropping" />
  </component>
</template>
