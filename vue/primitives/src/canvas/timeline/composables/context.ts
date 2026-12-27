import type { ComputedRef } from 'vue';
import type { UseTimelineReturn, UseTimelineTrackReturn } from './useTimeline';
import { useContextFactory } from '@robonen/vue';

/**
 * Namespaced roving-focus collection keys for timeline parts.
 */
export const TIMELINE_TRACKS_COLLECTION = 'timeline-tracks';
export const TIMELINE_CLIPS_COLLECTION = 'timeline-clips';

/** A marquee rectangle in viewport-relative pixels, for rendering the overlay. */
export interface TimelineMarqueeRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type TimelineContext = UseTimelineReturn;
export type TimelineTrackContext = UseTimelineTrackReturn;

export interface TimelineClipContext {
  clipId: ComputedRef<string>;
}

const timeline = useContextFactory<TimelineContext>('TimelineContext');
export const provideTimelineContext = timeline.provide;
export const injectTimelineContext = timeline.inject;
export const useTimelineContext = timeline.inject;

const timelineTrack = useContextFactory<TimelineTrackContext>('TimelineTrackContext');
export const provideTimelineTrackContext = timelineTrack.provide;
export const injectTimelineTrackContext = timelineTrack.inject;
export const useTimelineTrackContext = timelineTrack.inject;

const timelineClip = useContextFactory<TimelineClipContext>('TimelineClipContext');
export const provideTimelineClipContext = timelineClip.provide;
export const injectTimelineClipContext = timelineClip.inject;
