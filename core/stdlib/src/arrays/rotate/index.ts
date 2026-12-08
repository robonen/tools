/**
 * @name rotate
 * @category Arrays
 * @description Returns a copy of an array rotated so that the element at `start`
 * comes first, wrapping around. `start` may be negative or past the end: it is
 * taken modulo the length.
 *
 * @param {readonly Value[]} arr The array to rotate
 * @param {number} start Index of the element that becomes first
 * @returns {Value[]} A new rotated array
 *
 * @example
 * rotate(['a', 'b', 'c', 'd'], 2); // => ['c', 'd', 'a', 'b']
 *
 * @example
 * rotate(['a', 'b', 'c', 'd'], -1); // => ['d', 'a', 'b', 'c']
 *
 * @since 0.0.13
 */
export function rotate<Value>(arr: readonly Value[], start: number): Value[] {
  const length = arr.length;
  const out: Value[] = Array.from({ length });

  if (length === 0)
    return out;

  const offset = ((start % length) + length) % length;

  for (let i = 0; i < length; i++)
    out[i] = arr[(offset + i) % length]!;

  return out;
}
