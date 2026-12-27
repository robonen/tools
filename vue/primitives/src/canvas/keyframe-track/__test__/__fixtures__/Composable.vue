<script setup lang="ts">
import type { KeyframeTrackDirection, KeyframeTrackKeyframeData } from '../../index';
import { computed } from 'vue';
import { useKeyframeTrack, useKeyframeTrackEasingEditor } from '../../index';
import KeyframeItem from './parts/KeyframeItem.vue';
import SegmentItem from './parts/SegmentItem.vue';

const props = withDefaults(defineProps<{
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

const track = useKeyframeTrack({
  defaultValue: () => props.defaultValue,
  defaultSelectedId: () => props.defaultSelectedId,
  property: () => props.property,
  valueAxis: () => props.valueAxis,
  valueRange: () => props.valueRange,
  duration: () => props.duration,
  fps: () => props.fps,
  allowOverlap: () => props.allowOverlap,
  disabled: () => props.disabled,
  dir: () => props.dir,
});

const easingApi = useKeyframeTrackEasingEditor({ track, samples: 32 });

const segmentStarts = computed(() => track.keyframes.value.slice(0, -1));
const midpointSample = computed(() => track.sampleAt(0.5).toFixed(3));

const { keyframes, parts: { root } } = track;
const { visible: easingVisible, parts: { editor } } = easingApi;
</script>

<template>
  <div
    v-bind="root"
    :ref="root.ref"
    style="position: relative; display: block; width: 300px; height: 48px;"
  >
    <SegmentItem
      v-for="kf in segmentStarts"
      :key="`seg-${kf.id}`"
      :track="track"
      :keyframe-id="kf.id"
    />
    <KeyframeItem
      v-for="kf in keyframes"
      :key="kf.id"
      :track="track"
      :keyframe-id="kf.id"
    />
    <div
      v-if="easingVisible"
      v-bind="editor"
      :ref="editor.ref"
      style="width: 96px; height: 96px;"
    />
    <span data-mid-sample style="display: none;">{{ midpointSample }}</span>
  </div>
</template>
