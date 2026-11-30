import { describe, expect, it } from 'vitest';
import { decimalPlaces } from '../decimalPlaces';
import { roundToStep } from '.';

function random(seed: number): () => number {
  return () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe('roundToStep', () => {
  it('snap to the nearest multiple of the step', () => {
    expect(roundToStep(7, 5)).toBe(5);
    expect(roundToStep(8, 5)).toBe(10);
    expect(roundToStep(1.26, 0.25)).toBe(1.25);
    expect(roundToStep(-7, 5)).toBe(-5);
  });

  it('clean float drift', () => {
    expect(roundToStep(0.1 + 0.2, 0.1)).toBe(0.3);
    expect(roundToStep(1.30000001, 0.1)).toBe(1.3);
    expect(roundToStep(0.7, 0.1)).toBe(0.7);
  });

  it('count snap points from the origin, keeping its decimals', () => {
    expect(roundToStep(0.33, 0.1, 0.05)).toBe(0.35);
    expect(roundToStep(12, 5, 1)).toBe(11);
    expect(roundToStep(0.27, 0.1, 0.15)).toBe(0.25);
  });

  it('snap a half step up', () => {
    expect(roundToStep(2.5, 5)).toBe(5);
    expect(roundToStep(-2.5, 5)).toBe(0);
  });

  it('take steps in exponent notation', () => {
    expect(roundToStep(0.00000034, 1e-7)).toBe(3e-7);
  });

  it('use the given decimals', () => {
    expect(roundToStep(1 / 3, 1 / 3, 0, 2)).toBe(0.33);
  });

  it('leave the value as is for an invalid step', () => {
    expect(roundToStep(1.23, 0)).toBe(1.23);
    expect(roundToStep(1.23, -1)).toBe(1.23);
    expect(roundToStep(1.23, Number.NaN)).toBe(1.23);
    expect(roundToStep(1.23, Infinity)).toBe(1.23);
  });

  it('keep the invariants: on the grid, nearest, idempotent', () => {
    const next = random(4);

    for (let i = 0; i < 20000; i++) {
      const step = [0.1, 0.25, 0.5, 1, 2, 5, 0.01, 0.001, 15][Math.floor(next() * 9)]!;
      const origin = Math.round((next() - 0.5) * 100) / 100;
      const value = (next() - 0.5) * 1000;
      const snapped = roundToStep(value, step, origin);
      const steps = (snapped - origin) / step;

      expect(Math.abs(steps - Math.round(steps))).toBeLessThan(1e-6);
      expect(Math.abs(snapped - value)).toBeLessThanOrEqual(step / 2 + 1e-9);
      expect(roundToStep(snapped, step, origin)).toBe(snapped);
      expect(decimalPlaces(snapped)).toBeLessThanOrEqual(Math.max(decimalPlaces(step), decimalPlaces(origin)));
    }
  });
});
