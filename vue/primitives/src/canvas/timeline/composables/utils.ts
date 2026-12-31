export { formatTimecode as timeToTimecode, snapToFrame } from '../../../internal/scale';

export type TimelineDirection = 'ltr' | 'rtl';

/**
 * A track lane in the timeline. Tracks stack vertically; their height is fixed
 * (not affected by horizontal zoom) and read from `height` (falling back to the
 * Root's `trackHeight`).
 */
export interface TimelineTrack {
  /** Stable identity. */
  id: string;
  /** Human label rendered in the gutter. */
  label?: string;
  /** Lane height in pixels (overrides the Root default). */
  height?: number;
  /** Muted state (audio off). */
  muted?: boolean;
  /** Locked state (clips not editable). */
  locked?: boolean;
  /** Soloed state. */
  soloed?: boolean;
  /** Hidden lane (not rendered). */
  hidden?: boolean;
  /** Free-form kind tag (`'video'` / `'audio'` / …). */
  kind?: string;
}

/**
 * A clip on a track. `start` / `duration` are in seconds (the timeline's domain
 * unit); pixel geometry is derived via the Root's scale (`pxPerSecond`).
 */
export interface TimelineClip<Data = unknown> {
  /** Stable identity. */
  id: string;
  /** Owning track id. */
  trackId: string;
  /** Start time in seconds. */
  start: number;
  /** Duration in seconds (always `> 0`). */
  duration: number;
  /** Human label. */
  label?: string;
  /** Display color token. */
  color?: string;
  /** Locked clip (not draggable / trimmable). */
  locked?: boolean;
  /** Consumer payload. */
  data?: Data;
}

/**
 * A marker pinned to a time on the timeline (chapter / cue point).
 */
export interface TimelineMarker {
  /** Stable identity. */
  id: string;
  /** Time in seconds. */
  time: number;
  /** Human label. */
  label?: string;
  /** Display color token. */
  color?: string;
}

/**
 * Auto-derive the content duration from a set of clips: the largest
 * `start + duration`. Returns `0` for an empty set.
 */
export function clipsDuration(clips: Iterable<TimelineClip>): number {
  let max = 0;
  for (const c of clips) {
    const end = c.start + c.duration;
    if (end > max) max = end;
  }
  return max;
}

/**
 * Test whether a clip's time span `[start, start+duration]` intersects a
 * time window `[from, to]` (touching edges count as an intersection).
 */
export function clipIntersectsTime(clip: TimelineClip, from: number, to: number): boolean {
  const lo = Math.min(from, to);
  const hi = Math.max(from, to);
  return clip.start <= hi && clip.start + clip.duration >= lo;
}
