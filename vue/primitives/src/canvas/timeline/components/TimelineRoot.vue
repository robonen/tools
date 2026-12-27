<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';
import type { TimelineClipChange, TimelineTrackChange } from '../composables/changes';
import type { TimelineClip, TimelineDirection, TimelineMarker, TimelineTrack } from '../composables/utils';

/**
 * Root of the headless multi-track timeline (video/audio editor).
 */
export interface TimelineRootProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {
  tracks?: TimelineTrack[];
  defaultTracks?: TimelineTrack[];
  clips?: TimelineClip[];
  defaultClips?: TimelineClip[];
  markers?: TimelineMarker[];
  defaultMarkers?: TimelineMarker[];
  currentTime?: number;
  defaultCurrentTime?: number;
  offset?: number;
  defaultOffset?: number;
  pxPerSecond?: number;
  defaultPxPerSecond?: number;
  selectedClipIds?: string[];
  defaultSelectedClipIds?: string[];
  duration?: number;
  minPxPerSecond?: number;
  maxPxPerSecond?: number;
  fps?: number;
  snapStep?: number;
  snapping?: boolean;
  snapThresholdPx?: number;
  trackHeight?: number;
  disabled?: boolean;
  dir?: TimelineDirection;
}

export interface TimelineRootEmits {
  'update:tracks': [tracks: TimelineTrack[]];
  'update:clips': [clips: TimelineClip[]];
  'update:markers': [markers: TimelineMarker[]];
  'update:currentTime': [time: number];
  'update:offset': [offset: number];
  'update:pxPerSecond': [pxPerSecond: number];
  'update:selectedClipIds': [ids: string[]];
  clipsChange: [changes: TimelineClipChange[]];
  tracksChange: [changes: TimelineTrackChange[]];
  clipCommit: [ids: string[]];
  scrubCommit: [time: number];
  selectionChange: [ids: string[]];
}
</script>

<script setup lang="ts">
import { useAttrs } from 'vue';
import { TemplateMerge } from '../../../core/parts';
import { useTimeline } from '../composables/useTimeline';

const props = withDefaults(defineProps<TimelineRootProps>(), {
  as: 'div',
  minPxPerSecond: 2,
  maxPxPerSecond: 2000,
  fps: 30,
  snapping: true,
  snapThresholdPx: 8,
  trackHeight: 64,
  disabled: false,
});

const emit = defineEmits<TimelineRootEmits>();
const attrs = useAttrs();

const api = useTimeline({
  tracks: () => props.tracks,
  defaultTracks: () => props.defaultTracks,
  onUpdateTracks: v => emit('update:tracks', v),
  clips: () => props.clips,
  defaultClips: () => props.defaultClips,
  onUpdateClips: v => emit('update:clips', v),
  markers: () => props.markers,
  defaultMarkers: () => props.defaultMarkers,
  onUpdateMarkers: v => emit('update:markers', v),
  currentTime: () => props.currentTime,
  defaultCurrentTime: () => props.defaultCurrentTime,
  onUpdateCurrentTime: v => emit('update:currentTime', v),
  offset: () => props.offset,
  defaultOffset: () => props.defaultOffset,
  onUpdateOffset: v => emit('update:offset', v),
  pxPerSecond: () => props.pxPerSecond,
  defaultPxPerSecond: () => props.defaultPxPerSecond,
  onUpdatePxPerSecond: v => emit('update:pxPerSecond', v),
  selectedClipIds: () => props.selectedClipIds,
  defaultSelectedClipIds: () => props.defaultSelectedClipIds,
  onUpdateSelectedClipIds: v => emit('update:selectedClipIds', v),
  duration: () => props.duration,
  minPxPerSecond: () => props.minPxPerSecond,
  maxPxPerSecond: () => props.maxPxPerSecond,
  fps: () => props.fps,
  snapStep: () => props.snapStep,
  snapping: () => props.snapping,
  snapThresholdPx: () => props.snapThresholdPx,
  trackHeight: () => props.trackHeight,
  disabled: () => props.disabled,
  dir: () => props.dir,
  labelled: () => Boolean(attrs['aria-label'] || attrs['aria-labelledby']),
  onClipsChange: v => emit('clipsChange', v),
  onTracksChange: v => emit('tracksChange', v),
  onClipCommit: v => emit('clipCommit', v),
  onScrubCommit: v => emit('scrubCommit', v),
  onSelectionChange: v => emit('selectionChange', v),
});

defineExpose({
  element: api.element,
  currentTime: api.currentTime,
  offset: api.offset,
  pxPerSecond: api.pxPerSecond,
  selectedClipIds: api.selectedClipIds,
  scale: api.scale,
  invert: api.invert,
  addClip: api.addClip,
  updateClip: api.updateClip,
  removeClip: api.removeClip,
  splitClip: api.splitClip,
  selectClip: api.selectClip,
  setSelection: api.setSelection,
  clearSelection: api.clearSelection,
  removeSelected: api.removeSelected,
});

const {
  currentTime: liveCurrentTime,
  duration: resolvedDuration,
  pxPerSecond: livePxPerSecond,
  scale,
  parts: { root },
} = api;

defineSlots<{
  default?: (props: {
    props: typeof root.value;
    scale: (seconds: number) => number;
    currentTime: number;
    duration: number;
    pxPerSecond: number;
  }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="root">
    <slot
      :props="root"
      :scale="scale"
      :current-time="liveCurrentTime"
      :duration="resolvedDuration"
      :px-per-second="livePxPerSecond"
    />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="root" :ref="root.ref">
    <slot
      :props="root"
      :scale="scale"
      :current-time="liveCurrentTime"
      :duration="resolvedDuration"
      :px-per-second="livePxPerSecond"
    />
  </div>
  <component :is="as" v-else v-bind="root" :ref="root.ref">
    <slot
      :props="root"
      :scale="scale"
      :current-time="liveCurrentTime"
      :duration="resolvedDuration"
      :px-per-second="livePxPerSecond"
    />
  </component>
</template>
