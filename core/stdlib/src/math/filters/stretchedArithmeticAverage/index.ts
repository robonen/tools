import type { SignalFilter } from '../types';

/**
 * @name StretchedArithmeticAverageFilter
 * @category Math
 * @description Accumulates one sample per call and updates the output average once every
 * `windowSize` samples, holding the previous average in between.
 *
 * @example
 * const filter = new StretchedArithmeticAverageFilter(3);
 * filter.filter(10); // 10
 * filter.filter(20); // 10
 * filter.filter(30); // 20
 *
 * @since 0.1.0
 */
export class StretchedArithmeticAverageFilter implements SignalFilter {
  private readonly windowSize: number;
  private readonly initialValue: number | undefined;
  private sum = 0;
  private count = 0;
  private average = 0;
  private initialized = false;

  /**
   * Creates a stretched arithmetic average filter.
   *
   * @param {number} windowSize - Number of samples per batch (positive integer)
   * @param {number} [initialValue] - Optional initial output held until the first full batch completes
   */
  constructor(windowSize: number, initialValue?: number) {
    if (!Number.isInteger(windowSize) || windowSize < 1)
      throw new RangeError('windowSize must be a positive integer');

    this.windowSize = windowSize;
    this.initialValue = initialValue;

    if (initialValue !== undefined) {
      this.average = initialValue;
      this.initialized = true;
    }
  }

  /**
   * Feeds a new sample into the current batch and returns the current average.
   *
   * @param {number} value - The input sample
   * @returns {number} The filtered value
   */
  filter(value: number): number {
    if (!this.initialized) {
      this.average = value;
      this.initialized = true;
    }

    this.sum += value;
    this.count++;

    if (this.count >= this.windowSize) {
      this.average = this.sum / this.windowSize;
      this.sum = 0;
      this.count = 0;
    }

    return this.average;
  }

  /**
   * Resets accumulated batch state and output value.
   */
  reset(): void {
    this.sum = 0;
    this.count = 0;

    if (this.initialValue !== undefined) {
      this.average = this.initialValue;
      this.initialized = true;
    }
    else {
      this.average = 0;
      this.initialized = false;
    }
  }
}
