import { scaleLinear } from '../../../internal/scale/math';

export { getClosestValueIndex, hasMinStepsBetweenSortedValues, scaleLinear } from '../../../internal/scale/math';

/**
 * Offset (in pixels) that keeps a thumb of `size` px centred on its track
 * position fully inside the track at the extremes. At 0 % the thumb is nudged
 * inward by half its size, at 100 % outward by the same amount, scaling
 * linearly in between. `direction` is `1` when the start edge grows from the
 * low end and `-1` when inverted, so the sign matches the positioning edge.
 *
 * Returns `0` for the `'overflow'` alignment (caller short-circuits) — used only
 * for `'contain'`.
 */
export function getThumbInBoundsOffset(size: number, percent: number, direction: number): number {
  const halfSize = size / 2;
  const offset = scaleLinear(percent, 0, 50, 0, halfSize);
  return (halfSize - offset * direction) * direction;
}

/**
 * Default accessible label for a thumb when the consumer does not supply an
 * explicit `aria-label`. Single-thumb sliders return `undefined` (the value is
 * self-describing via `aria-valuenow`); two thumbs become `Minimum` / `Maximum`;
 * three or more become `Value N of M`.
 */
export function getDefaultThumbLabel(index: number, total: number): string | undefined {
  if (total > 2) return `Value ${index + 1} of ${total}`;
  if (total === 2) return index === 0 ? 'Minimum' : 'Maximum';
  return undefined;
}
