<script setup lang="ts">
import type { KeyframeTrackKeyframeData } from '../../index';
import { shallowRef } from 'vue';
import {
  KeyframeTrackKeyframe,
  KeyframeTrackRoot,
  KeyframeTrackSegment,
} from '../../index';

const items = shallowRef<KeyframeTrackKeyframeData[]>([
  { id: 'a', time: 0, value: 0 },
  { id: 'b', time: 0.5, value: 1 },
  { id: 'c', time: 1, value: 0.2 },
]);

function flip() {
  const mid = items.value[1]!;
  items.value = [
    items.value[0]!,
    { ...mid, time: mid.time === 0.5 ? 0.65 : 0.5 },
    items.value[2]!,
  ];
}
</script>

<template>
  <div>
    <button type="button" data-flip @click="flip">
      Flip
    </button>
    <KeyframeTrackRoot
      v-for="i in 16"
      :key="i"
      v-slot="{ keyframes }"
      :model-value="items"
      property="opacity"
      :duration="1"
      style="position: relative; display: block; width: 200px; height: 32px;"
    >
      <KeyframeTrackSegment
        v-for="kf in keyframes.slice(0, -1)"
        :key="`seg-${kf.id}`"
        :keyframe-id="kf.id"
      />
      <KeyframeTrackKeyframe
        v-for="kf in keyframes"
        :key="kf.id"
        :keyframe-id="kf.id"
      />
    </KeyframeTrackRoot>
  </div>
</template>
