<script setup lang="ts">
import type { TimelineClipData, UseTimelineReturn } from '../../../index';
import { computed } from 'vue';
import { useTimelineTrack, useTimelineTrackHeader } from '../../../index';
import ClipItem from './ClipItem.vue';

const props = defineProps<{
  timeline: UseTimelineReturn;
  trackId: string;
  clips: TimelineClipData[];
}>();

const trackApi = useTimelineTrack({
  timeline: props.timeline,
  trackId: () => props.trackId,
});

const headerApi = useTimelineTrackHeader({
  timeline: props.timeline,
  track: trackApi,
});

const laneClips = computed(() => props.clips.filter(c => c.trackId === props.trackId));

const { parts: { track } } = trackApi;
const {
  trackId: id,
  label,
  muted,
  locked,
  soloed,
  disabled,
  toggleMute,
  toggleLock,
  toggleSolo,
  setResizeRef,
  parts: { header },
} = headerApi;
</script>

<template>
  <div v-bind="track" :ref="track.ref" style="position: relative; display: block;">
    <div v-bind="header" :ref="header.ref">
      <span>{{ label }}</span>
      <button
        type="button"
        :aria-pressed="muted"
        :aria-label="`Mute ${label ?? id}`"
        :disabled="disabled"
        @click="toggleMute()"
      >
        M
      </button>
      <button
        type="button"
        :aria-pressed="soloed"
        :aria-label="`Solo ${label ?? id}`"
        :disabled="disabled"
        @click="toggleSolo()"
      >
        S
      </button>
      <button
        type="button"
        :aria-pressed="locked"
        :aria-label="`Lock ${label ?? id}`"
        :disabled="disabled"
        @click="toggleLock()"
      >
        L
      </button>
      <span :ref="setResizeRef" data-timeline-track-resize="" aria-hidden="true" />
    </div>
    <ClipItem
      v-for="c in laneClips"
      :key="c.id"
      :timeline="timeline"
      :clip-id="c.id"
    />
  </div>
</template>
