<script setup lang="ts">
import type {
  TimelineClipChange,
  TimelineClipData,
  TimelineDirection,
  TimelineMarkerData,
  TimelineTrackData,
} from '../../index';
import { shallowRef, watch } from 'vue';
import {
  TimelineClip,
  TimelineClipHandle,
  TimelineMarker,
  TimelinePlayhead,
  TimelineRoot,
  TimelineRuler,
  TimelineSelection,
  TimelineTrack,
  TimelineTrackHeader,
  TimelineTracks,
} from '../../index';

const props = withDefaults(defineProps<{
  defaultTracks?: TimelineTrackData[];
  defaultClips?: TimelineClipData[];
  defaultMarkers?: TimelineMarkerData[];
  defaultCurrentTime?: number;
  defaultPxPerSecond?: number;
  duration?: number;
  fps?: number;
  disabled?: boolean;
  dir?: TimelineDirection;
}>(), {
  defaultTracks: () => [
    { id: 't1', label: 'Video' },
    { id: 't2', label: 'Audio' },
  ],
  defaultClips: () => [
    { id: 'c1', trackId: 't1', start: 1, duration: 2, label: 'Clip 1' },
    { id: 'c2', trackId: 't2', start: 4, duration: 3, label: 'Clip 2' },
  ],
  defaultMarkers: () => [
    { id: 'm1', time: 2, label: 'Cue' },
  ],
  defaultCurrentTime: 2,
  defaultPxPerSecond: 100,
  duration: 10,
  fps: 30,
  disabled: false,
  dir: 'ltr',
});

const tracks = shallowRef<TimelineTrackData[]>(props.defaultTracks.map(t => ({ ...t })));
const clips = shallowRef<TimelineClipData[]>(props.defaultClips.map(c => ({ ...c })));
const markers = shallowRef<TimelineMarkerData[]>(props.defaultMarkers.map(m => ({ ...m })));
const lastChange = shallowRef('');

watch(() => props.defaultClips, (next) => {
  clips.value = next.map(c => ({ ...c }));
});

function onClipsChange(changes: TimelineClipChange[]) {
  lastChange.value = changes.map(ch => `${ch.type}:${'id' in ch ? ch.id : ch.ids.join(',')}`).join('|');
}
</script>

<template>
  <TimelineRoot
    v-model:tracks="tracks"
    v-model:clips="clips"
    v-model:markers="markers"
    aria-label="Sequence timeline"
    :default-current-time="defaultCurrentTime"
    :default-px-per-second="defaultPxPerSecond"
    :duration="duration"
    :fps="fps"
    :disabled="disabled"
    :dir="dir"
    style="display: block; width: 600px;"
    @clips-change="onClipsChange"
  >
    <TimelineRuler v-slot="{ ticks }" style="position: relative; width: 600px; height: 24px;">
      <span
        v-for="(t, i) in ticks"
        :key="`${t.value}-${i}`"
        data-ruler-tick=""
        :style="{ position: 'absolute', left: `${t.px}px` }"
      >{{ t.major ? t.label : '' }}</span>
    </TimelineRuler>
    <TimelineTracks style="position: relative; display: block; width: 600px; height: 128px;">
      <TimelineTrack
        v-for="tr in tracks"
        :key="tr.id"
        :track-id="tr.id"
        style="position: relative; display: block;"
      >
        <TimelineTrackHeader />
        <template v-for="c in clips" :key="c.id">
          <TimelineClip
            v-if="c.trackId === tr.id"
            :clip-id="c.id"
            style="top: 4px; bottom: 4px;"
          >
            <span>{{ c.label }}</span>
            <TimelineClipHandle
              side="start"
              style="position: absolute; left: 0; top: 0; width: 8px; height: 100%;"
            />
            <TimelineClipHandle
              side="end"
              style="position: absolute; right: 0; top: 0; width: 8px; height: 100%;"
            />
          </TimelineClip>
        </template>
      </TimelineTrack>
      <TimelineMarker
        v-for="m in markers"
        :key="m.id"
        :marker-id="m.id"
      >
        {{ m.label }}
      </TimelineMarker>
      <TimelinePlayhead style="width: 4px; height: 100%;" />
      <TimelineSelection />
    </TimelineTracks>
    <span data-last-change style="display: none;">{{ lastChange }}</span>
  </TimelineRoot>
</template>
