/**
 * @name decimalPlaces
 * @category Math
 * @description The number of digits after the decimal point in the shortest
 * representation of a number: `1.25` has 2, `1e-7` has 7, `1.5e-7` has 8.
 * Integers and non-finite numbers have 0.
 *
 * @param {number} value - The number to measure
 * @returns {number} The count of decimal digits
 *
 * @example
 * decimalPlaces(0.1); // 1
 * decimalPlaces(2.50); // 1
 * decimalPlaces(1e-7); // 7
 * decimalPlaces(100); // 0
 *
 * @since 0.0.13
 */
export function decimalPlaces(value: number): number {
  if (!Number.isFinite(value) || Number.isInteger(value))
    return 0;

  const text = String(value);
  const exponent = text.indexOf('e');

  // Plain notation: '1.25'.
  if (exponent === -1)
    return text.length - text.indexOf('.') - 1;

  // Exponent notation: '1.5e-7' has 1 mantissa digit plus 7 from the exponent.
  const dot = text.indexOf('.');
  const mantissa = dot === -1 ? 0 : exponent - dot - 1;

  return Math.max(0, mantissa - Number(text.slice(exponent + 1)));
}
