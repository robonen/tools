<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';
import type {
  CurveEditorAnchor,
  CurveEditorChannel,
  CurveEditorDirection,
  CurveEditorInterpolation,
} from '../composables/utils';

/**
 * Headless 2D control-point curve editor (`y = f(x)`) for easing and tone curves.
 */
export interface CurveEditorRootProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {
  /** Controlled anchors (`v-model`). */
  modelValue?: CurveEditorAnchor[] | null;
  /** Uncontrolled initial anchors. */
  defaultValue?: CurveEditorAnchor[];
  /** Interpolation mode. @default 'monotone' */
  interpolation?: CurveEditorInterpolation;
  /** Input (`x`) domain `[min, max]`. @default [0, 1] */
  domainX?: readonly [number, number];
  /** Output (`y`) domain `[min, max]`. @default [0, 1] */
  domainY?: readonly [number, number];
  /** Keep `x` single-valued (neighbour-clamped). @default true */
  monotonicX?: boolean;
  /** Lock first and last anchor in `x`. @default true */
  fixedEndpoints?: boolean;
  /** Channel tag (`'value'` | `'r'` | `'g'` | `'b'`). @default 'value' */
  channel?: CurveEditorChannel;
  /** Keyboard step for `x`/`y` nudges. @default 0.01 */
  step?: number;
  /** Large keyboard step (`Shift+Arrow` / `PageUp` / `PageDown`). @default 0.1 */
  largeStep?: number;
  /** Sample count for the rendered polyline / LUT. @default 256 */
  samples?: number;
  /** Disable all interaction. @default false */
  disabled?: boolean;
  /** Writing direction (`ConfigProvider` fallback, else `'ltr'`). */
  dir?: CurveEditorDirection;
}

export interface CurveEditorRootEmits {
  'update:modelValue': [anchors: CurveEditorAnchor[]];
  anchorsCommit: [anchors: CurveEditorAnchor[]];
  anchorAdd: [anchor: CurveEditorAnchor];
  anchorRemove: [anchor: CurveEditorAnchor];
}
</script>

<script setup lang="ts">
import { useAttrs } from 'vue';
import { TemplateMerge } from '../../../core/parts';
import { provideCurveEditorContext } from '../composables/context';
import { useCurveEditor } from '../composables/useCurveEditor';

const props = withDefaults(defineProps<CurveEditorRootProps>(), {
  as: 'div',
  modelValue: undefined,
  defaultValue: undefined,
  interpolation: undefined,
  domainX: undefined,
  domainY: undefined,
  monotonicX: undefined,
  fixedEndpoints: undefined,
  channel: undefined,
  step: undefined,
  largeStep: undefined,
  samples: undefined,
  disabled: undefined,
  dir: undefined,
});

const emit = defineEmits<CurveEditorRootEmits>();
const attrs = useAttrs();

const api = useCurveEditor({
  modelValue: () => props.modelValue,
  defaultValue: () => props.defaultValue,
  interpolation: () => props.interpolation,
  domainX: () => props.domainX,
  domainY: () => props.domainY,
  monotonicX: () => props.monotonicX,
  fixedEndpoints: () => props.fixedEndpoints,
  channel: () => props.channel,
  step: () => props.step,
  largeStep: () => props.largeStep,
  samples: () => props.samples,
  disabled: () => props.disabled,
  dir: () => props.dir,
  labelled: () => (attrs['aria-label'] ?? attrs['aria-labelledby']) !== undefined,
  onChange: val => emit('update:modelValue', val),
  onCommit: val => emit('anchorsCommit', val),
  onAnchorAdd: a => emit('anchorAdd', a),
  onAnchorRemove: a => emit('anchorRemove', a),
});

provideCurveEditorContext(api);

defineExpose({
  element: api.element,
  sample: api.sample,
  toLUT: api.toLUT,
  anchors: api.anchors,
  addAnchor: api.addAnchor,
  removeAnchor: api.removeAnchor,
});

const {
  anchors,
  channel: currentChannel,
  interpolation: currentInterpolation,
  sample,
  parts: { root },
} = api;

defineSlots<{
  default?: (props: {
    props: typeof root.value;
    anchors: CurveEditorAnchor[];
    channel: CurveEditorChannel;
    interpolation: CurveEditorInterpolation;
    sample: (x: number) => number;
  }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="root">
    <slot
      :props="root"
      :anchors="anchors"
      :channel="currentChannel"
      :interpolation="currentInterpolation"
      :sample="sample"
    />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="root" :ref="root.ref">
    <slot
      :props="root"
      :anchors="anchors"
      :channel="currentChannel"
      :interpolation="currentInterpolation"
      :sample="sample"
    />
  </div>
  <component :is="as" v-else v-bind="root" :ref="root.ref">
    <slot
      :props="root"
      :anchors="anchors"
      :channel="currentChannel"
      :interpolation="currentInterpolation"
      :sample="sample"
    />
  </component>
</template>
