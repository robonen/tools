import { decimalPlaces } from '../decimalPlaces';
import { round } from '../round';

/**
 * @name roundToStep
 * @category Math
 * @description Snaps a number to the nearest multiple of `step` counted from
 * `origin`, as a slider or a grid snaps, and cleans the float drift of the
 * multiplication: `roundToStep(0.1 + 0.2, 0.1)` is `0.3`, not
 * `0.30000000000000004`. A half step rounds up, toward positive infinity.
 * A `step` that is not a positive finite number leaves `value` unchanged.
 *
 * @param {number} value - The number to snap
 * @param {number} step - The distance between snap points
 * @param {number} [origin=0] - A snap point the others are counted from, e.g. a slider's `min`
 * @param {number} [decimals] - Digits kept in the result; defaults to the most of `step` and `origin`. Pass it precomputed with `decimalPlaces` on a hot path
 * @returns {number} The nearest snap point
 *
 * @example
 * roundToStep(7, 5); // 5
 * roundToStep(1.26, 0.25); // 1.25
 * roundToStep(0.33, 0.1, 0.05); // 0.35
 * roundToStep(0.1 + 0.2, 0.1); // 0.3
 *
 * @since 0.0.13
 */
export function roundToStep(value: number, step: number, origin = 0, decimals?: number): number {
  if (!(step > 0) || step === Infinity)
    return value;

  const nearest = Math.round((value - origin) / step) * step + origin;

  return round(nearest, decimals ?? Math.max(decimalPlaces(step), decimalPlaces(origin)));
}
