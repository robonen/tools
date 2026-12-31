import type { Point } from '../../geometry/types';

const TAU = Math.PI * 2;
const RAD_TO_DEG = 360 / TAU;
const DEG_TO_RAD = TAU / 360;

/**
 * @name normalizeAngle
 * @category Math
 * @description Wraps an angle in degrees into the half-open `[0, 360)` range.
 *
 * @param {number} deg - Angle in degrees
 * @returns {number} Equivalent angle in `[0, 360)`
 *
 * @since 0.0.13
 */
export function normalizeAngle(deg: number): number {
  const r = deg % 360;
  return r < 0 ? r + 360 : r + 0;
}

/**
 * @name shortestAngleDelta
 * @category Math
 * @description Signed shortest angular delta in degrees from `from` to `to`,
 * normalized to `(-180, 180]`.
 *
 * @param {number} from - Starting angle in degrees
 * @param {number} to - Target angle in degrees
 * @returns {number} Signed delta in `(-180, 180]`
 *
 * @since 0.0.13
 */
export function shortestAngleDelta(from: number, to: number): number {
  let d = (normalizeAngle(to) - normalizeAngle(from)) % 360;
  if (d > 180)
    d -= 360;
  else if (d <= -180)
    d += 360;
  return d + 0;
}

/**
 * @name circularDistance
 * @category Math
 * @description Shortest unsigned angular distance in degrees between `a` and `b`,
 * in `[0, 180]`.
 *
 * @param {number} a - First angle in degrees
 * @param {number} b - Second angle in degrees
 * @returns {number} Distance in `[0, 180]`
 *
 * @since 0.0.13
 */
export function circularDistance(a: number, b: number): number {
  const d = Math.abs(normalizeAngle(a) - normalizeAngle(b)) % 360;
  return d > 180 ? 360 - d : d;
}

/**
 * @name pointToAngle
 * @category Math
 * @description Converts a screen-space point to an angle in degrees about `center`,
 * where `0°` points up (12 o'clock) and increases clockwise. Returns `[0, 360)`.
 *
 * @param {Point} point - Screen-space point
 * @param {Point} center - Circle center
 * @returns {number} Angle in `[0, 360)`
 *
 * @since 0.0.13
 */
export function pointToAngle(point: Point, center: Point): number {
  const dx = point.x - center.x;
  const dy = point.y - center.y;
  if (dx === 0 && dy === 0)
    return 0;
  return normalizeAngle(Math.atan2(dx, -dy) * RAD_TO_DEG);
}

/**
 * @name angleToPoint
 * @category Math
 * @description Converts an angle in degrees (`0°` = up, clockwise-positive) and
 * `radius` about `center` back to a 2D point. Inverse of {@link pointToAngle}.
 *
 * @param {number} deg - Angle in degrees
 * @param {number} radius - Distance from center
 * @param {Point} center - Circle center
 * @returns {Point} Point on the circle
 *
 * @since 0.0.13
 */
export function angleToPoint(deg: number, radius: number, center: Point): Point {
  const rad = deg * DEG_TO_RAD;
  return {
    x: center.x + Math.sin(rad) * radius,
    y: center.y - Math.cos(rad) * radius,
  };
}

/**
 * @name rotatePoint
 * @category Math
 * @description Rotates a 2D point clockwise by `angleDeg` degrees around `origin`.
 *
 * @param {Point} point - Point to rotate
 * @param {number} angleDeg - Rotation angle in degrees
 * @param {Point} [origin={ x: 0, y: 0 }] - Pivot origin
 * @returns {Point} Rotated point
 *
 * @since 0.0.13
 */
export function rotatePoint(point: Point, angleDeg: number, origin: Point = { x: 0, y: 0 }): Point {
  const rad = angleDeg * DEG_TO_RAD;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const dx = point.x - origin.x;
  const dy = point.y - origin.y;
  return {
    x: origin.x + dx * cos - dy * sin,
    y: origin.y + dx * sin + dy * cos,
  };
}
