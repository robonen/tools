import type { SignalFilter } from '../types';

/**
 * @name MedianFilter
 * @category Math
 * @description Sliding-window median filter that rejects impulse spikes while preserving sharp
 * signal edges. Uses an O(1) three-sample fast path when `windowSize === 3`.
 *
 * @example
 * const filter = new MedianFilter(3);
 * filter.filter(10); // 10
 * filter.filter(100); // 55
 * filter.filter(11); // 11
 *
 * @since 0.1.0
 */
export class MedianFilter implements SignalFilter {
  private readonly buffer: Float64Array;
  private readonly scratch: Float64Array;
  private readonly windowSize: number;
  private index = 0;
  private count = 0;

  /**
   * Creates a median filter.
   *
   * @param {number} [windowSize=3] - Sliding window size (positive integer)
   */
  constructor(windowSize = 3) {
    if (!Number.isInteger(windowSize) || windowSize < 1)
      throw new RangeError('windowSize must be a positive integer');

    this.windowSize = windowSize;
    this.buffer = new Float64Array(windowSize);
    this.scratch = new Float64Array(windowSize);
  }

  /**
   * Feeds a new sample into the sliding window and returns the median of the active window.
   *
   * @param {number} value - The input sample
   * @returns {number} The median value
   */
  filter(value: number): number {
    this.buffer[this.index] = value;
    this.index = (this.index + 1) % this.windowSize;

    if (this.count < this.windowSize)
      this.count++;

    if (this.count === 1)
      return value;

    if (this.count === 2)
      return (this.buffer[0]! + this.buffer[1]!) / 2;

    if (this.count === 3) {
      const a = this.buffer[0]!;
      const b = this.buffer[1]!;
      const c = this.buffer[2]!;

      return Math.max(Math.min(a, b), Math.min(Math.max(a, b), c));
    }

    const active = this.scratch.subarray(0, this.count);
    active.set(this.buffer.subarray(0, this.count));
    active.sort();

    const mid = this.count >> 1;

    return (this.count & 1) === 1
      ? active[mid]!
      : (active[mid - 1]! + active[mid]!) / 2;
  }

  /**
   * Clears the sliding window buffer.
   */
  reset(): void {
    this.buffer.fill(0);
    this.scratch.fill(0);
    this.index = 0;
    this.count = 0;
  }
}
