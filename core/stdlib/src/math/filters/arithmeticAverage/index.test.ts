import { describe, expect, it } from 'vitest';
import { arithmeticAverage } from '.';

describe(arithmeticAverage, () => {
  it('computes the mean of numbers', () => {
    expect(arithmeticAverage([1, 2, 3, 4])).toBe(2.5);
    expect(arithmeticAverage([10, 10, 10])).toBe(10);
    expect(arithmeticAverage([-5, 5])).toBe(0);
    expect(arithmeticAverage([42])).toBe(42);
  });

  it('returns 0 for an empty array', () => {
    expect(arithmeticAverage([])).toBe(0);
  });
});
