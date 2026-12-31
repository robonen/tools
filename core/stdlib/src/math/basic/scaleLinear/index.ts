/**
 * @name scaleLinear
 * @category Math
 * @description Linearly projects `value` from the input domain `[d0, d1]` onto
 * the output range `[r0, r1]` without clamping (use `remap` when clamping is
 * desired). Returns `r0` when the domain or range is degenerate.
 *
 * @param {number} value - Input value
 * @param {number} d0 - Start of the input domain
 * @param {number} d1 - End of the input domain
 * @param {number} r0 - Start of the output range
 * @param {number} r1 - End of the output range
 * @returns {number} Projected value
 *
 * @example
 * scaleLinear(50, 0, 100, 0, 1); // 0.5
 * scaleLinear(150, 0, 100, 0, 1); // 1.5
 *
 * @since 0.0.13
 */
export function scaleLinear(value: number, d0: number, d1: number, r0: number, r1: number): number {
  if (d0 === d1 || r0 === r1)
    return r0;

  return r0 + ((r1 - r0) / (d1 - d0)) * (value - d0);
}
