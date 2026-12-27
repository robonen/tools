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
    v-slot="{ props: rootProps, keyframes, sampleAt }"
    as="template"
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
  >
    <div
      class="mine-kt-root"
      v-bind="rootProps"
      :ref="rootProps.ref"
      style="position: relative; display: block; width: 300px; height: 48px;"
    >
      <KeyframeTrackSegment
        v-for="kf in keyframes.slice(0, -1)"
        :key="`seg-${kf.id}`"
        v-slot="{ props: segProps }"
        as="template"
        :keyframe-id="kf.id"
        :samples="16"
      >
        <div
          class="mine-kt-segment"
          v-bind="segProps"
          :ref="segProps.ref"
          style="position: absolute; top: 0; height: 100%;"
        />
      </KeyframeTrackSegment>
      <KeyframeTrackKeyframe
        v-for="kf in keyframes"
        :key="kf.id"
        v-slot="{ props: kfProps }"
        as="template"
        :keyframe-id="kf.id"
      >
        <div
          class="mine-kt-keyframe"
          v-bind="kfProps"
          :ref="kfProps.ref"
          style="position: absolute; top: 12px; width: 14px; height: 14px;"
        />
      </KeyframeTrackKeyframe>
      <KeyframeTrackEasingEditor v-slot="{ props: edProps }" as="template" :samples="32">
        <div
          class="mine-kt-easing"
          v-bind="edProps"
          :ref="edProps.ref"
          style="width: 96px; height: 96px;"
        />
      </KeyframeTrackEasingEditor>
      <span data-mid-sample style="display: none;">{{ sampleAt(0.5).toFixed(3) }}</span>
    </div>
  </KeyframeTrackRoot>
</template>
