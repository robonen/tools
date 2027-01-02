import type { SignalFilter } from '../types';

/**
 * @name RollingAverageFilter
 * @category Math
 * @description O(1) sliding-window simple moving average filter backed by a fixed ring buffer.
 * During warm-up (fewer than `windowSize` samples), averages all samples received so far.
 *
 * @example
 * const filter = new RollingAverageFilter(3);
 * filter.filter(10); // 10
 * filter.filter(20); // 15
 * filter.filter(30); // 20
 * filter.filter(40); // 30
 *
 * @since 0.1.0
 */
export class RollingAverageFilter implements SignalFilter {
  private readonly buffer: Float64Array;
  private readonly windowSize: number;
  private index = 0;
  private count = 0;
  private sum = 0;

  /**
   * Creates a rolling average filter.
   *
   * @param {number} windowSize - Sliding window length (positive integer)
   */
  constructor(windowSize: number) {
    if (!Number.isInteger(windowSize) || windowSize < 1)
      throw new RangeError('windowSize must be a positive integer');

    this.windowSize = windowSize;
    this.buffer = new Float64Array(windowSize);
  }

  /**
   * Feeds a new sample into the sliding window and returns the updated average.
   *
   * @param {number} value - The input sample
   * @returns {number} The rolling average
   */
  filter(value: number): number {
    if (this.count < this.windowSize) {
      this.buffer[this.index] = value;
      this.sum += value;
      this.count++;
    }
    else {
      this.sum += value - this.buffer[this.index]!;
      this.buffer[this.index] = value;
    }

    this.index = (this.index + 1) % this.windowSize;

    return this.sum / this.count;
  }

  /**
   * Clears the sliding window and running sum.
   */
  reset(): void {
    this.buffer.fill(0);
    this.index = 0;
    this.count = 0;
    this.sum = 0;
  }
}
