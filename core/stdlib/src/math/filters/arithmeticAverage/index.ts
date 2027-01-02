/**
 * @name arithmeticAverage
 * @category Math
 * @description Computes the arithmetic mean of a sequence of numbers. Returns `0` for an empty sequence.
 *
 * @param {readonly number[]} values - The input samples
 * @returns {number} The arithmetic average
 *
 * @example
 * arithmeticAverage([1, 2, 3, 4]); // 2.5
 * arithmeticAverage([]); // 0
 *
 * @since 0.1.0
 */
export function arithmeticAverage(values: readonly number[]): number {
  if (values.length === 0)
    return 0;

  let total = 0;

  for (const value of values)
    total += value;

  return total / values.length;
}
