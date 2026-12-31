/**
 * @name wrapIndex
 * @category Math
 * @description Wraps an integer `index` into `[0, length - 1]` using Euclidean modulo.
 * Returns `0` when `length <= 0`.
 *
 * @param {number} index Input index (may be negative or `>= length`)
 * @param {number} length Collection length
 * @returns {number} Wrapped index in `[0, length - 1]`
 *
 * @since 0.0.14
 */
export function wrapIndex(index: number, length: number): number {
  if (length <= 0)
    return 0;
  const r = index % length;
  return r < 0 ? r + length : r;
}

/**
 * @name wrap
 * @category Math
 * @description Wraps `value` into the inclusive integer range `[min, max]`.
 *
 * @param {number} value Input value
 * @param {number} min Inclusive lower bound
 * @param {number} max Inclusive upper bound
 * @returns {number} Value wrapped into `[min, max]`
 *
 * @since 0.0.14
 */
export function wrap(value: number, min: number, max: number): number {
  const span = max - min + 1;
  if (span <= 0)
    return min;
  return min + wrapIndex(value - min, span);
}
