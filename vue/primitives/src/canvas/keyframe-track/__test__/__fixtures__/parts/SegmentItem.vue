<script setup lang="ts">
import type { UseKeyframeTrackReturn } from '../../../index';
import { useKeyframeTrackSegment } from '../../../index';

const props = defineProps<{
  track: UseKeyframeTrackReturn;
  keyframeId: string;
}>();

const api = useKeyframeTrackSegment({
  track: props.track,
  keyframeId: () => props.keyframeId,
  samples: 16,
});

const { visible, parts: { segment } } = api;
</script>

<template>
  <div
    v-if="visible"
    v-bind="segment"
    :ref="segment.ref"
    style="position: absolute; top: 0; height: 100%;"
  />
</template>
