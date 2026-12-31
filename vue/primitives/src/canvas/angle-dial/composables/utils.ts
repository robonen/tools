import type { Point } from '@robonen/stdlib';
import {
  angleToPoint,
  circularDistance,
  normalizeAngle,
  pointToAngle,
  shortestAngleDelta,
} from '@robonen/stdlib';

export type { Point };

export {
  angleToPoint,
  circularDistance,
  normalizeAngle as normalizeDeg,
  pointToAngle,
  shortestAngleDelta as shortestDelta,
};

/**
 * Snap increments for the angle, in degrees:
 * - scalar `number`: nearest multiple of that increment (e.g. `15` → every 15°).
 * - `number[]`: nearest of an explicit list of angles.
 * - `undefined`: snapping disabled (only `step` rounding applies).
 */
export type AngleDialSnap = number | number[] | undefined;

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
  return `hsl(${normalizeAngle(deg)}, ${saturation}%, ${lightness}%)`;
}
