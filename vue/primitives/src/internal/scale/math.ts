// Part of the public API; implemented once in stdlib. `getStepDecimals` also
// counts exponent notation now: `1e-7` has 7 decimals, not 0.
export { decimalPlaces as getStepDecimals, roundToStep, scaleLinear } from '@robonen/stdlib';

/**
 * Index of the value in `values` closest to `nextValue`.
 *
 * Single-pass — no intermediate distance array.
 */
export function getClosestValueIndex(values: number[], nextValue: number): number {
  if (values.length <= 1) return 0;
  let bestIdx = 0;
  let bestDist = Math.abs(values[0]! - nextValue);
  for (let i = 1; i < values.length; i++) {
    const d = Math.abs(values[i]! - nextValue);
    if (d < bestDist) {
      bestDist = d;
      bestIdx = i;
    }
  }
  return bestIdx;
}

/**
 * Verify that adjacent values in an already-sorted `values` array differ by
 * at least `minStepsBetween * step`.
 *
 * The caller is expected to maintain the invariant that `values` is sorted
 * ascending.
 */
export function hasMinStepsBetweenSortedValues(values: number[], minStepsBetween: number, step: number): boolean {
  if (minStepsBetween <= 0 || values.length < 2) return true;
  const minGap = minStepsBetween * step;
  for (let i = 1; i < values.length; i++) {
    if (values[i]! - values[i - 1]! < minGap) return false;
  }
  return true;
}
