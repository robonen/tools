<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';
import type { KeyframeTrackDirection, KeyframeTrackKeyframeData } from '../composables/utils';

/**
 * Root of the headless keyframe track: animation keyframes laid out on a time
 * axis, each segment carrying an editable cubic-bezier easing.
 */
export interface KeyframeTrackRootProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {
  modelValue?: KeyframeTrackKeyframeData[];
  defaultValue?: KeyframeTrackKeyframeData[];
  selectedId?: string | null;
  defaultSelectedId?: string | null;
  property?: string;
  valueAxis?: boolean;
  valueRange?: [number, number];
  duration?: number;
  fps?: number;
  step?: number;
  largeStep?: number;
  valueStep?: number;
  snapStep?: number;
  snapping?: boolean;
  allowOverlap?: boolean;
  minTimeBetween?: number;
  snapThresholdPx?: number;
  disabled?: boolean;
  dir?: KeyframeTrackDirection;
}

export interface KeyframeTrackRootEmits {
  'update:modelValue': [keyframes: KeyframeTrackKeyframeData[]];
  'update:selectedId': [selectedId: string | null];
  keyframeCommit: [id: string];
}
</script>

<script setup lang="ts">
import { useAttrs } from 'vue';
import { TemplateMerge } from '../../../core/parts';
import { useKeyframeTrack } from '../composables/useKeyframeTrack';

const props = withDefaults(defineProps<KeyframeTrackRootProps>(), {
  as: 'div',
  valueAxis: false,
  valueRange: () => [0, 1],
  fps: 30,
  valueStep: 0.01,
  snapping: true,
  allowOverlap: false,
  snapThresholdPx: 8,
  disabled: false,
});

const emit = defineEmits<KeyframeTrackRootEmits>();
const attrs = useAttrs();

const api = useKeyframeTrack({
  modelValue: () => props.modelValue,
  defaultValue: () => props.defaultValue,
  onUpdateModelValue: v => emit('update:modelValue', v),
  selectedId: () => props.selectedId,
  defaultSelectedId: () => props.defaultSelectedId,
  onUpdateSelectedId: v => emit('update:selectedId', v),
  property: () => props.property,
  valueAxis: () => props.valueAxis,
  valueRange: () => props.valueRange,
  duration: () => props.duration,
  fps: () => props.fps,
  step: () => props.step,
  largeStep: () => props.largeStep,
  valueStep: () => props.valueStep,
  snapStep: () => props.snapStep,
  snapping: () => props.snapping,
  allowOverlap: () => props.allowOverlap,
  minTimeBetween: () => props.minTimeBetween,
  snapThresholdPx: () => props.snapThresholdPx,
  disabled: () => props.disabled,
  dir: () => props.dir,
  labelled: () => Boolean(attrs['aria-label'] || attrs['aria-labelledby']),
  onKeyframeCommit: id => emit('keyframeCommit', id),
});

defineExpose({
  element: api.element,
  sampleAt: api.sampleAt,
  getValueCurve: api.getValueCurve,
  addKeyframe: api.addKeyframe,
  removeKeyframe: api.removeKeyframe,
  moveKeyframe: api.moveKeyframe,
  setEasing: api.setEasing,
  select: api.select,
  keyframes: api.keyframes,
  projection: api.projection,
  invert: api.invert,
});

const {
  keyframes,
  selectedId: activeSelectedId,
  duration: resolvedDuration,
  projection,
  sampleAt,
  parts: { root },
} = api;

defineSlots<{
  default?: (props: {
    props: typeof root.value;
    keyframes: KeyframeTrackKeyframeData[];
    selectedId: string | null;
    duration: number;
    projection: (seconds: number) => number;
    sampleAt: (time: number) => number;
  }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="root">
    <slot
      :props="root"
      :keyframes="keyframes"
      :selected-id="activeSelectedId"
      :duration="resolvedDuration"
      :projection="projection"
      :sample-at="sampleAt"
    />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="root" :ref="root.ref">
    <slot
      :props="root"
      :keyframes="keyframes"
      :selected-id="activeSelectedId"
      :duration="resolvedDuration"
      :projection="projection"
      :sample-at="sampleAt"
    />
  </div>
  <component :is="as" v-else v-bind="root" :ref="root.ref">
    <slot
      :props="root"
      :keyframes="keyframes"
      :selected-id="activeSelectedId"
      :duration="resolvedDuration"
      :projection="projection"
      :sample-at="sampleAt"
    />
  </component>
</template>
