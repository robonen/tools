<script setup lang="ts">
import type { UseTimelineReturn } from '../../../index';
import { useTimelineClip, useTimelineClipHandle } from '../../../index';

const props = defineProps<{
  timeline: UseTimelineReturn;
  clipId: string;
}>();

const clipApi = useTimelineClip({
  timeline: props.timeline,
  clipId: () => props.clipId,
});
const startApi = useTimelineClipHandle({
  timeline: props.timeline,
  clipId: () => props.clipId,
  side: 'start',
});
const endApi = useTimelineClipHandle({
  timeline: props.timeline,
  clipId: () => props.clipId,
  side: 'end',
});

const { clip: clipRecord, parts: { clip } } = clipApi;
const { parts: { handle: startHandle } } = startApi;
const { parts: { handle: endHandle } } = endApi;
</script>

<template>
  <div v-bind="clip" :ref="clip.ref" style="top: 4px; bottom: 4px;">
    <span>{{ clipRecord?.label }}</span>
    <span
      v-bind="startHandle"
      :ref="startHandle.ref"
      style="position: absolute; left: 0; top: 0; width: 8px; height: 100%;"
    />
    <span
      v-bind="endHandle"
      :ref="endHandle.ref"
      style="position: absolute; right: 0; top: 0; width: 8px; height: 100%;"
    />
  </div>
</template>
