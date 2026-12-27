<script setup lang="ts">
import type {
  TimelineClipData,
  TimelineDirection,
  TimelineMarkerData,
  TimelineTrackData,
} from '../../index';
import { computed, shallowRef } from 'vue';
import {
  useTimeline,
  useTimelinePlayhead,
  useTimelineRuler,
  useTimelineSelection,
  useTimelineTracks,
} from '../../index';
import MarkerPin from './parts/MarkerPin.vue';
import TrackLane from './parts/TrackLane.vue';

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

const lastChange = shallowRef('');

const timeline = useTimeline({
  defaultTracks: () => props.defaultTracks,
  defaultClips: () => props.defaultClips,
  defaultMarkers: () => props.defaultMarkers,
  defaultCurrentTime: () => props.defaultCurrentTime,
  defaultPxPerSecond: () => props.defaultPxPerSecond,
  duration: () => props.duration,
  fps: () => props.fps,
  disabled: () => props.disabled,
  dir: () => props.dir,
  labelled: true,
  onClipsChange: (changes) => {
    lastChange.value = changes.map(ch => `${ch.type}:${'id' in ch ? ch.id : ch.ids.join(',')}`).join('|');
  },
});

const rulerApi = useTimelineRuler({ timeline });
const tracksApi = useTimelineTracks({ timeline });
const playheadApi = useTimelinePlayhead({ timeline });
const selectionApi = useTimelineSelection({ timeline });

const liveTracks = computed(() => [...timeline.trackLookup.value.values()]);
const liveClips = computed(() => [...timeline.clipLookup.value.values()]);
const liveMarkers = computed(() => [...timeline.markerLookup.value.values()]);

const { parts: { root } } = timeline;
const { ticks, parts: { ruler } } = rulerApi;
const { parts: { tracks } } = tracksApi;
const { parts: { playhead } } = playheadApi;
const { active: selectionActive, parts: { selection } } = selectionApi;
</script>

<template>
  <div
    v-bind="root"
    :ref="root.ref"
    aria-label="Sequence timeline"
    style="display: block; width: 600px;"
  >
    <div v-bind="ruler" :ref="ruler.ref" style="position: relative; width: 600px; height: 24px;">
      <span
        v-for="(t, i) in ticks"
        :key="`${t.value}-${i}`"
        data-ruler-tick=""
        :style="{ position: 'absolute', left: `${t.px}px` }"
      >{{ t.major ? t.label : '' }}</span>
    </div>
    <div
      v-bind="tracks"
      :ref="tracks.ref"
      style="position: relative; display: block; width: 600px; height: 128px;"
    >
      <TrackLane
        v-for="tr in liveTracks"
        :key="tr.id"
        :timeline="timeline"
        :track-id="tr.id"
        :clips="liveClips"
      />
      <MarkerPin
        v-for="m in liveMarkers"
        :key="m.id"
        :timeline="timeline"
        :marker-id="m.id"
      />
      <div v-bind="playhead" :ref="playhead.ref" style="width: 4px; height: 100%;" />
      <div v-if="selectionActive" v-bind="selection" :ref="selection.ref" />
    </div>
    <span data-last-change style="display: none;">{{ lastChange }}</span>
  </div>
</template>
