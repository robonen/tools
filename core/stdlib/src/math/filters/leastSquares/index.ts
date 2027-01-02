import type { Point } from '../../geometry/types';
import type { LeastSquaresResult } from '../types';

/**
 * @name leastSquares
 * @category Math
 * @description Fits a line `y = slope * x + intercept` to a set of 2D points or parallel `x`/`y`
 * coordinate arrays using ordinary least squares (centered sums for numerical stability).
 *
 * @param {readonly Point[] | readonly number[]} xOrPoints - Array of `{ x, y }` points or `x` coordinates
 * @param {readonly number[]} [y] - Array of `y` coordinates when the first argument is `x` coordinates
 * @returns {LeastSquaresResult} The fitted `slope`, `intercept`, and `predict(x)` evaluator
 *
 * @example
 * const line = leastSquares([0, 1, 2], [1, 3, 5]);
 * line.slope; // 2
 * line.intercept; // 1
 * line.predict(3); // 7
 *
 * @since 0.1.0
 */
export function leastSquares(points: readonly Point[]): LeastSquaresResult;
export function leastSquares(x: readonly number[], y: readonly number[]): LeastSquaresResult;
export function leastSquares(
  xOrPoints: readonly Point[] | readonly number[],
  y?: readonly number[],
): LeastSquaresResult {
  const n = xOrPoints.length;

  if (y !== undefined && y.length !== n)
    throw new RangeError('x and y arrays must have the same length');

  if (n === 0)
    return { slope: 0, intercept: 0, predict: () => 0 };

  let sumX = 0;
  let sumY = 0;

  if (y !== undefined) {
    const xs = xOrPoints as readonly number[];

    for (let i = 0; i < n; i++) {
      sumX += xs[i]!;
      sumY += y[i]!;
    }
  }
  else {
    const points = xOrPoints as readonly Point[];

    for (let i = 0; i < n; i++) {
      sumX += points[i]!.x;
      sumY += points[i]!.y;
    }
  }

  const meanX = sumX / n;
  const meanY = sumY / n;

  if (n === 1)
    return { slope: 0, intercept: meanY, predict: () => meanY };

  let sxx = 0;
  let sxy = 0;

  if (y !== undefined) {
    const xs = xOrPoints as readonly number[];

    for (let i = 0; i < n; i++) {
      const dx = xs[i]! - meanX;
      sxx += dx * dx;
      sxy += dx * (y[i]! - meanY);
    }
  }
  else {
    const points = xOrPoints as readonly Point[];

    for (let i = 0; i < n; i++) {
      const dx = points[i]!.x - meanX;
      sxx += dx * dx;
      sxy += dx * (points[i]!.y - meanY);
    }
  }

  const slope = sxx === 0 ? 0 : sxy / sxx;
  const intercept = meanY - slope * meanX;

  return {
    slope,
    intercept,
    predict: (x: number) => slope * x + intercept,
  };
}
