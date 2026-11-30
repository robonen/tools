import { describe, expect, it } from 'vitest';
import { round } from '.';

// Rounds through the decimal notation on every call: slow, but exact.
function reference(value: number, decimals: number): number {
  const [mantissa, exponent = '0'] = String(value).split('e');
  const rounded = Math.round(Number(`${mantissa}e${Number(exponent) + decimals}`));
  const [m, e = '0'] = String(rounded).split('e');

  return Number(`${m}e${Number(e) - decimals}`);
}

function random(seed: number): () => number {
  return () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe('round', () => {
  it('round to the given decimals', () => {
    expect(round(1.2345, 2)).toBe(1.23);
    expect(round(1.2355, 3)).toBe(1.236);
    expect(round(1.5)).toBe(2);
    expect(round(0.1 + 0.2, 10)).toBe(0.3);
  });

  it('round as the decimal notation reads, not the binary value', () => {
    expect(round(1.005, 2)).toBe(1.01);
    expect(round(1.0049999, 2)).toBe(1);
    expect(round(0.145, 2)).toBe(0.15);
    expect(round(8.345, 2)).toBe(8.35);
    expect(round(1.255, 2)).toBe(1.26);
  });

  it('round a half toward positive infinity, as Math.round does', () => {
    expect(round(2.5)).toBe(3);
    expect(round(-2.5)).toBe(-2);
    expect(round(-1.005, 2)).toBe(-1);
    expect(Object.is(round(-0.4), 0)).toBe(true);
  });

  it('round to tens with negative decimals', () => {
    expect(round(1250, -2)).toBe(1300);
    expect(round(1249, -2)).toBe(1200);
    expect(round(-15, -1)).toBe(-10);
    expect(round(5, -400)).toBe(0);
  });

  it('return non-finite and out-of-range values as is', () => {
    expect(round(Number.NaN, 2)).toBeNaN();
    expect(round(Infinity, 2)).toBe(Infinity);
    expect(round(1e300, 20)).toBe(1e300);
    expect(round(1.5, 400)).toBe(1.5);
  });

  it('truncate fractional decimals', () => {
    expect(round(1.2345, 2.9)).toBe(1.23);
  });

  it('match the exact decimal rounding on random values', () => {
    const next = random(1);

    for (let i = 0; i < 20000; i++) {
      const decimals = Math.floor(next() * 12) - 2;
      const value = (next() - 0.5) * 10 ** Math.floor(next() * 12);

      expect(round(value, decimals), `${value}, ${decimals}`).toBe(reference(value, decimals));
    }
  });

  it('match the exact decimal rounding on decimal halves', () => {
    const next = random(2);

    for (let i = 0; i < 20000; i++) {
      const decimals = 1 + Math.floor(next() * 6);
      const digits = String(Math.floor(next() * 10 ** decimals)).padStart(decimals, '0');
      const value = Number(`${Math.floor(next() * 1000)}.${digits}5`) * (next() < 0.5 ? -1 : 1);

      expect(round(value, decimals), `${value}, ${decimals}`).toBe(reference(value, decimals));
    }
  });

  it('keep the invariants: idempotent, within half a unit, no extra digits', () => {
    const next = random(3);

    for (let i = 0; i < 20000; i++) {
      const decimals = Math.floor(next() * 8);
      const value = (next() - 0.5) * 10 ** Math.floor(next() * 8);
      const rounded = round(value, decimals);

      expect(round(rounded, decimals)).toBe(rounded);
      expect(Math.abs(rounded - value)).toBeLessThanOrEqual(0.5 / 10 ** decimals + Math.abs(value) * 4 * Number.EPSILON);
      expect(Number(rounded.toFixed(decimals))).toBe(rounded);
    }
  });
});
