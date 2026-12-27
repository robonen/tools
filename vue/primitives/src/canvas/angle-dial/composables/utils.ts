import type { Point } from '@robonen/stdlib';

export type { Point };

/**
 * Snap increments for the angle, in degrees:
 * - scalar `number`: nearest multiple of that increment (e.g. `15` → every 15°).
 * - `number[]`: nearest of an explicit list of angles.
 * - `undefined`: snapping disabled (only `step` rounding applies).
 */
export type AngleDialSnap = number | number[] | undefined;

const TAU = Math.PI * 2;
const RAD_TO_DEG = 360 / TAU;
const DEG_TO_RAD = TAU / 360;

/** Wrap an angle (degrees) into the `[0, 360)` range. */
export function normalizeDeg(deg: number): number {
  const r = deg % 360;
  return r < 0 ? r + 360 : r;
}

/**
 * Convert a screen-space point into an angle (degrees) about `center`
 * (`0°` = up / 12 o'clock, increasing clockwise). Returns `[0, 360)`.
 */
export function pointToAngle(point: Point, center: Point): number {
  const dx = point.x - center.x;
  const dy = point.y - center.y;
  const rad = Math.atan2(dx, -dy);
  return normalizeDeg(rad * RAD_TO_DEG);
}

/**
 * Convert an angle (degrees) into a point on a circle of `radius` about
 * `center` (`0°` = up, clockwise-positive). Inverse of {@link pointToAngle}.
 */
export function angleToPoint(deg: number, radius: number, center: Point): Point {
  const rad = deg * DEG_TO_RAD;
  return {
    x: center.x + Math.sin(rad) * radius,
    y: center.y - Math.cos(rad) * radius,
  };
}

/** Shortest absolute angular distance (degrees) between two angles on a circle. */
export function circularDistance(a: number, b: number): number {
  const d = Math.abs(normalizeDeg(a) - normalizeDeg(b)) % 360;
  return d > 180 ? 360 - d : d;
}

/**
 * Snap an angle to the nearest configured snap target.
 */
export function applySnap(value: number, snap: AngleDialSnap, wrap: boolean): number {
  if (snap === undefined)
    return value;
  if (typeof snap === 'number') {
    if (snap <= 0)
      return value;
    return Math.round(value / snap) * snap;
  }
  if (snap.length === 0)
    return value;
  let best = snap[0]!;
  let bestDist = wrap ? circularDistance(value, best) : Math.abs(value - best);
  for (let i = 1; i < snap.length; i++) {
    const target = snap[i]!;
    const dist = wrap ? circularDistance(value, target) : Math.abs(value - target);
    if (dist < bestDist) {
      bestDist = dist;
      best = target;
    }
  }
  return best;
}

/** Map an angle (degrees) onto an `hsl(...)` CSS color string. */
export function angleToHue(deg: number, saturation = 100, lightness = 50): string {
  return `hsl(${normalizeDeg(deg)}, ${saturation}%, ${lightness}%)`;
}

/** Signed shortest angular step (degrees) from `from` to `to` in `(-180, 180]`. */
export function shortestDelta(from: number, to: number): number {
  let d = (normalizeDeg(to) - normalizeDeg(from)) % 360;
  if (d > 180)
    d -= 360;
  else if (d <= -180)
    d += 360;
  return d;
}
