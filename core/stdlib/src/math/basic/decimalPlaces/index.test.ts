import { describe, expect, it } from 'vitest';
import { decimalPlaces } from '.';

describe('decimalPlaces', () => {
  it('count digits after the decimal point', () => {
    expect(decimalPlaces(0.1)).toBe(1);
    expect(decimalPlaces(1.25)).toBe(2);
    expect(decimalPlaces(-0.125)).toBe(3);
    expect(decimalPlaces(2.5)).toBe(1);
    expect(decimalPlaces(0.1 + 0.2)).toBe(17);
  });

  it('count exponent notation', () => {
    expect(decimalPlaces(1e-7)).toBe(7);
    expect(decimalPlaces(1.5e-7)).toBe(8);
    expect(decimalPlaces(-2.25e-10)).toBe(12);
  });

  it('return 0 for integers and non-finite numbers', () => {
    expect(decimalPlaces(0)).toBe(0);
    expect(decimalPlaces(100)).toBe(0);
    expect(decimalPlaces(1e21)).toBe(0);
    expect(decimalPlaces(Number.NaN)).toBe(0);
    expect(decimalPlaces(Infinity)).toBe(0);
  });

  it('give the precision that reproduces the number', () => {
    for (let d = 0; d <= 12; d++) {
      for (let k = 1; k < 2000; k += 37) {
        const value = k / 10 ** d;

        expect(decimalPlaces(value)).toBeLessThanOrEqual(d);
        expect(Number(value.toFixed(decimalPlaces(value)))).toBe(value);
      }
    }
  });
});
