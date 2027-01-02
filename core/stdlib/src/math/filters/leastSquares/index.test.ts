import { describe, expect, it } from 'vitest';
import { leastSquares } from '.';

describe(leastSquares, () => {
  it('fits an exact line from parallel x and y arrays', () => {
    const result = leastSquares([0, 1, 2, 3], [1, 3, 5, 7]);

    expect(result.slope).toBeCloseTo(2, 10);
    expect(result.intercept).toBeCloseTo(1, 10);
    expect(result.predict(10)).toBeCloseTo(21, 10);
  });

  it('fits a line from an array of Point objects', () => {
    const result = leastSquares([
      { x: 1, y: 2 },
      { x: 2, y: 3 },
      { x: 3, y: 5 },
      { x: 4, y: 4 },
      { x: 5, y: 6 },
    ]);

    // Known OLS solution: slope = 0.9, intercept = 1.3
    expect(result.slope).toBeCloseTo(0.9, 10);
    expect(result.intercept).toBeCloseTo(1.3, 10);
    expect(result.predict(6)).toBeCloseTo(6.7, 10);
  });

  it('handles empty, single-point, and vertical-x degenerate inputs', () => {
    const empty = leastSquares([]);
    expect(empty.slope).toBe(0);
    expect(empty.intercept).toBe(0);
    expect(empty.predict(5)).toBe(0);

    const single = leastSquares([{ x: 3, y: 7 }]);
    expect(single.slope).toBe(0);
    expect(single.intercept).toBe(7);
    expect(single.predict(100)).toBe(7);

    const vertical = leastSquares([2, 2, 2], [1, 3, 5]);
    expect(vertical.slope).toBe(0);
    expect(vertical.intercept).toBe(3);
    expect(vertical.predict(10)).toBe(3);
  });

  it('throws when x and y arrays have different lengths', () => {
    expect(() => leastSquares([1, 2], [1])).toThrow(RangeError);
  });
});
