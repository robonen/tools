<script setup lang="ts">
import type { KeyframeTrackDirection, KeyframeTrackKeyframeData } from '../../index';
import {
  KeyframeTrackEasingEditor,
  KeyframeTrackKeyframe,
  KeyframeTrackRoot,
  KeyframeTrackSegment,
} from '../../index';

withDefaults(defineProps<{
  defaultValue?: KeyframeTrackKeyframeData[];
  defaultSelectedId?: string | null;
  property?: string;
  valueAxis?: boolean;
  valueRange?: [number, number];
  duration?: number;
  fps?: number;
  allowOverlap?: boolean;
  disabled?: boolean;
  dir?: KeyframeTrackDirection;
}>(), {
  defaultValue: () => [
    { id: 'a', time: 0, value: 0, easing: [0, 0, 1, 1] },
    { id: 'b', time: 1, value: 1 },
  ],
  defaultSelectedId: null,
  property: 'opacity',
  valueAxis: false,
  valueRange: () => [0, 1],
  duration: 1,
  fps: 30,
  allowOverlap: false,
  disabled: false,
  dir: 'ltr',
});
</script>

<template>
  <KeyframeTrackRoot
    v-slot="{ keyframes, sampleAt }"
    :default-value="defaultValue"
    :default-selected-id="defaultSelectedId"
    :property="property"
    :value-axis="valueAxis"
    :value-range="valueRange"
    :duration="duration"
    :fps="fps"
    :allow-overlap="allowOverlap"
    :disabled="disabled"
    :dir="dir"
    style="position: relative; display: block; width: 300px; height: 48px;"
  >
    <KeyframeTrackSegment
      v-for="kf in keyframes.slice(0, -1)"
      :key="`seg-${kf.id}`"
      :keyframe-id="kf.id"
      :samples="16"
      style="position: absolute; top: 0; height: 100%;"
    />
    <KeyframeTrackKeyframe
      v-for="kf in keyframes"
      :key="kf.id"
      :keyframe-id="kf.id"
      style="position: absolute; top: 12px; width: 14px; height: 14px;"
    />
    <KeyframeTrackEasingEditor :samples="32" style="width: 96px; height: 96px;" />
    <span data-mid-sample style="display: none;">{{ sampleAt(0.5).toFixed(3) }}</span>
  </KeyframeTrackRoot>
</template>
