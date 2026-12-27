<script setup lang="ts">
import type { UseKeyframeTrackReturn } from '../../../index';
import { useKeyframeTrackKeyframe } from '../../../index';

const props = defineProps<{
  track: UseKeyframeTrackReturn;
  keyframeId: string;
}>();

const api = useKeyframeTrackKeyframe({
  track: props.track,
  keyframeId: () => props.keyframeId,
});

const { visible, parts: { keyframe } } = api;
</script>

<template>
  <div
    v-if="visible"
    v-bind="keyframe"
    :ref="keyframe.ref"
    style="position: absolute; top: 12px; width: 14px; height: 14px;"
  />
</template>
