import { describe, expect, it } from 'vitest';
import { AdaptiveExponentialRollingAverageFilter } from '.';

describe(AdaptiveExponentialRollingAverageFilter, () => {
  it('uses slowFactor within threshold and fastFactor beyond threshold', () => {
    const filter = new AdaptiveExponentialRollingAverageFilter({
      slowFactor: 0.1,
      fastFactor: 0.8,
      threshold: 2,
    });

    expect(filter.filter(10)).toBe(10);
    // |11 - 10| = 1 <= 2 -> slowFactor (0.1)
    expect(filter.filter(11)).toBeCloseTo(10.1, 10);
    // |20 - 10.1| = 9.9 > 2 -> fastFactor (0.8)
    expect(filter.filter(20)).toBeCloseTo(10.1 + 0.8 * 9.9, 10);
  });

  it('supports default options and reset', () => {
    const filter = new AdaptiveExponentialRollingAverageFilter();

    expect(filter.filter(5)).toBe(5);
    expect(filter.filter(5.5)).toBeCloseTo(5 + 0.03 * 0.5, 10);

    filter.reset();
    expect(filter.filter(100)).toBe(100);
  });

  it('validates configuration bounds', () => {
    expect(() => new AdaptiveExponentialRollingAverageFilter({ slowFactor: -0.1 })).toThrow(RangeError);
    expect(() => new AdaptiveExponentialRollingAverageFilter({ fastFactor: 1.5 })).toThrow(RangeError);
    expect(() => new AdaptiveExponentialRollingAverageFilter({ threshold: -1 })).toThrow(RangeError);
  });
});
