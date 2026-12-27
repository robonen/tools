import { round } from '@robonen/stdlib';
import { framesToSeconds, secondsToFrames } from '../../../internal/scale';
import { solveBezierX } from '../../../internal/spline';

export type KeyframeTrackDirection = 'ltr' | 'rtl';

/**
 * A single keyframe on the track's time axis.
 */
export interface KeyframeTrackKeyframeData {
  /** Stable identity used as the `v-for` key, roving-focus handle, and selection id. */
  id: string;
  /** Time of the keyframe in seconds. */
  time: number;
  /** The animated value at this keyframe (in `valueRange` space). */
  value: number;
  /** Cubic-bezier control points `[x1, y1, x2, y2]` for the segment starting here. */
  easing?: [number, number, number, number];
}

/**
 * Default easing for a segment with no explicit `easing` tuple: a linear ramp
 * (`cubic-bezier(0, 0, 1, 1)`).
 */
export const DEFAULT_KEYFRAME_EASING: readonly [number, number, number, number] = [0, 0, 1, 1];

/**
 * Sort keyframes ascending by `time`, returning a new array (never mutating the
 * input). Stable for equal times (tie breaks on `id`).
 */
export function sortKeyframes(keyframes: readonly KeyframeTrackKeyframeData[]): KeyframeTrackKeyframeData[] {
  return keyframes
    .slice()
    .sort((a, b) => (a.time - b.time) || a.id.localeCompare(b.id));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * Sample the animated value at an arbitrary `time` (seconds) over a sorted
 * keyframe list. Held constant outside the keyframe range and for 0 / 1 keyframes.
 */
export function sampleKeyframes(
  keyframes: readonly KeyframeTrackKeyframeData[],
  time: number,
  _valueRange?: readonly [number, number],
): number {
  const n = keyframes.length;
  if (n === 0) return 0;
  const first = keyframes[0]!;
  if (n === 1) return first.value;
  const last = keyframes[n - 1]!;

  if (time <= first.time) return first.value;
  if (time >= last.time) return last.value;

  let lo = 0;
  let hi = n - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (keyframes[mid]!.time <= time) lo = mid;
    else hi = mid;
  }

  const a = keyframes[lo]!;
  const b = keyframes[lo + 1]!;
  const span = b.time - a.time;
  if (span <= 0) return a.value;

  const progress = (time - a.time) / span;
  const easing = a.easing ?? DEFAULT_KEYFRAME_EASING;
  const eased = solveBezierX(easing[0], easing[1], easing[2], easing[3], progress);
  return lerp(a.value, b.value, eased);
}

/**
 * Clamp a candidate `time` for the keyframe at `index` so it stays ordered
 * relative to its neighbours by at least `minTimeBetween` seconds (unless
 * `allowOverlap`), and never goes below `0`.
 */
export function clampKeyframeTime(
  keyframes: readonly KeyframeTrackKeyframeData[],
  index: number,
  time: number,
  options: { allowOverlap: boolean; minTimeBetween: number; duration?: number },
): number {
  const { allowOverlap, minTimeBetween, duration } = options;
  let v = Math.max(0, time);
  if (duration !== undefined && duration > 0) v = Math.min(v, duration);

  if (!allowOverlap) {
    const prev = keyframes[index - 1];
    const next = keyframes[index + 1];
    if (prev !== undefined) v = Math.max(v, prev.time + minTimeBetween);
    if (next !== undefined) v = Math.min(v, next.time - minTimeBetween);
  }
  return v;
}

/**
 * Snap a `time` (seconds) to the nearest whole frame at `fps`.
 */
export function snapTimeToFrame(time: number, fps: number): number {
  if (fps <= 0) return time;
  return framesToSeconds(secondsToFrames(time, fps), fps);
}

/**
 * Default `aria-valuetext` value token for a keyframe (`"opacity 0.5"` or `"0.5"`).
 */
export function defaultKeyframeValueText(value: number, property?: string, decimals = 3): string {
  const v = round(value, decimals);
  return property ? `${property} ${v}` : `${v}`;
}
