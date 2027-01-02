import { describe, expect, it } from 'vitest';
import { ExponentialRollingAverageFilter } from '.';

describe(ExponentialRollingAverageFilter, () => {
  it('initializes from the first sample and applies EMA smoothing', () => {
    const filter = new ExponentialRollingAverageFilter(0.2);

    expect(filter.filter(10)).toBe(10);
    expect(filter.filter(20)).toBeCloseTo(12, 10);
    expect(filter.filter(20)).toBeCloseTo(13.6, 10);
  });

  it('supports an explicit initial value', () => {
    const filter = new ExponentialRollingAverageFilter(0.5, 0);

    expect(filter.filter(10)).toBeCloseTo(5, 10);
    expect(filter.filter(10)).toBeCloseTo(7.5, 10);
  });

  it('handles boundary factors 0 and 1', () => {
    const frozen = new ExponentialRollingAverageFilter(0, 5);
    expect(frozen.filter(100)).toBe(5);

    const passthrough = new ExponentialRollingAverageFilter(1);
    expect(passthrough.filter(10)).toBe(10);
    expect(passthrough.filter(42)).toBe(42);
  });

  it('resets back to initial state', () => {
    const filter = new ExponentialRollingAverageFilter(0.5);

    filter.filter(10);
    filter.filter(20);
    filter.reset();

    expect(filter.filter(100)).toBe(100);
  });

  it('throws on out-of-range or non-finite factor', () => {
    expect(() => new ExponentialRollingAverageFilter(-0.1)).toThrow(RangeError);
    expect(() => new ExponentialRollingAverageFilter(1.1)).toThrow(RangeError);
    expect(() => new ExponentialRollingAverageFilter(Number.NaN)).toThrow(RangeError);
  });
});
