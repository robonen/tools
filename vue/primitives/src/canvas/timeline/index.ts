export { default as TimelineClip } from './components/TimelineClip.vue';
export type { TimelineClipProps } from './components/TimelineClip.vue';

export { default as TimelineClipHandle } from './components/TimelineClipHandle.vue';
export type { TimelineClipHandleProps } from './components/TimelineClipHandle.vue';

export { default as TimelineMarker } from './components/TimelineMarker.vue';
export type { TimelineMarkerProps } from './components/TimelineMarker.vue';

export { default as TimelinePlayhead } from './components/TimelinePlayhead.vue';
export type { TimelinePlayheadProps } from './components/TimelinePlayhead.vue';

export { default as TimelineRoot } from './components/TimelineRoot.vue';
export type { TimelineRootEmits, TimelineRootProps } from './components/TimelineRoot.vue';

export { default as TimelineRuler } from './components/TimelineRuler.vue';
export type { TimelineRulerProps } from './components/TimelineRuler.vue';

export { default as TimelineSelection } from './components/TimelineSelection.vue';
export type { TimelineSelectionProps } from './components/TimelineSelection.vue';

export { default as TimelineTrack } from './components/TimelineTrack.vue';
export type { TimelineTrackProps } from './components/TimelineTrack.vue';

export { default as TimelineTrackHeader } from './components/TimelineTrackHeader.vue';
export type { TimelineTrackHeaderProps } from './components/TimelineTrackHeader.vue';

export { default as TimelineTracks } from './components/TimelineTracks.vue';
export type { TimelineTracksProps } from './components/TimelineTracks.vue';

export {
  applyClipChanges,
  applyTrackChanges,
  type TimelineClipChange,
  type TimelineTrackChange,
} from './composables/changes';

export {
  injectTimelineClipContext,
  injectTimelineContext,
  injectTimelineTrackContext,
  provideTimelineClipContext,
  provideTimelineContext,
  provideTimelineTrackContext,
  TIMELINE_CLIPS_COLLECTION,
  TIMELINE_TRACKS_COLLECTION,
  type TimelineClipContext,
  type TimelineContext,
  type TimelineMarqueeRect,
  type TimelineTrackContext,
  useTimelineContext,
  useTimelineTrackContext,
} from './composables/context';

export {
  useTimeline,
  useTimelineClip,
  useTimelineClipHandle,
  type UseTimelineClipHandleOptions,
  type UseTimelineClipHandleReturn,
  type UseTimelineClipOptions,
  type UseTimelineClipReturn,
  useTimelineMarker,
  type UseTimelineMarkerOptions,
  type UseTimelineMarkerReturn,
  type UseTimelineOptions,
  useTimelinePlayhead,
  type UseTimelinePlayheadOptions,
  type UseTimelinePlayheadReturn,
  type UseTimelineReturn,
  useTimelineRuler,
  type UseTimelineRulerOptions,
  type UseTimelineRulerReturn,
  useTimelineSelection,
  type UseTimelineSelectionOptions,
  type UseTimelineSelectionReturn,
  useTimelineTrack,
  useTimelineTrackHeader,
  type UseTimelineTrackHeaderOptions,
  type UseTimelineTrackHeaderReturn,
  type UseTimelineTrackOptions,
  type UseTimelineTrackReturn,
  useTimelineTracks,
  type UseTimelineTracksOptions,
  type UseTimelineTracksReturn,
} from './composables/useTimeline';

export {
  clipIntersectsTime,
  clipsDuration,
  snapToFrame,
  type TimelineClip as TimelineClipData,
  type TimelineDirection,
  type TimelineMarker as TimelineMarkerData,
  type TimelineTrack as TimelineTrackData,
  timeToTimecode,
} from './composables/utils';
