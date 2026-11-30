// Powers of ten up to 10^22, all exact doubles; a lookup beats `10 **`.
const POWERS = Array.from({ length: 23 }, (_, i) => 10 ** i);

// The decimal shift a number goes through on the slow path: 1.005 → '1.005e2'.
function shift(value: number, places: number): number {
  const text = String(value);
  const exponent = text.indexOf('e');

  return exponent === -1
    ? Number(`${text}e${places}`)
    : Number(`${text.slice(0, exponent)}e${Number(text.slice(exponent + 1)) + places}`);
}

/**
 * @name round
 * @category Math
 * @description Rounds a number to `decimals` digits after the decimal point, as
 * its decimal notation reads: `round(1.005, 2)` is `1.01`, where
 * `Math.round(1.005 * 100) / 100` gives `1` because `1.005 * 100` is
 * `100.49999999999999`. A half rounds up, toward positive infinity, as
 * `Math.round` does. A negative `decimals` rounds to tens, hundreds and so on.
 * Only a value close to a half takes the slower exact path; any other costs a
 * multiplication and a division.
 *
 * @param {number} value - The number to round
 * @param {number} [decimals=0] - Digits to keep after the decimal point; an integer, negative for tens
 * @returns {number} The rounded number, never `-0`; a non-finite `value` is returned as is
 *
 * @example
 * round(1.2345, 2); // 1.23
 * round(1.005, 2); // 1.01
 * round(0.1 + 0.2, 10); // 0.3
 * round(1250, -2); // 1300
 * round(-2.5); // -2
 *
 * @since 0.0.13
 */
export function round(value: number, decimals = 0): number {
  if (!Number.isFinite(value))
    return value;

  const places = Math.trunc(decimals);
  const magnitude = Math.abs(places);
  // Dividing by an exact power of ten rounds correctly; multiplying by 0.01 may not.
  const factor = magnitude < POWERS.length ? POWERS[magnitude]! : 10 ** magnitude;

  // Past 10^308 every finite value rounds to itself, or to 0 for tens.
  if (factor === Infinity)
    return places > 0 ? value : 0;

  const scaled = places >= 0 ? value * factor : value / factor;

  if (!Number.isFinite(scaled))
    return value;

  const rounded = Math.round(scaled);

  // With 0 places `scaled` is `value` itself, exact. Otherwise it carries the
  // error of the binary `value` and of the scaling, and within a few ulps of a
  // half only the decimal notation tells which way to go.
  if (places !== 0 && 0.5 - Math.abs(scaled - rounded) < Math.max(1e-9, Math.abs(scaled) * 8 * Number.EPSILON))
    return shift(Math.round(shift(value, places)) + 0, -places);

  // `+ 0` turns the `-0` of `Math.round(-0.4)` into `0`.
  return places >= 0 ? (rounded + 0) / factor : (rounded + 0) * factor;
}
