import type { AdaptiveExponentialRollingAverageOptions, SignalFilter } from '../types';

/**
 * @name AdaptiveExponentialRollingAverageFilter
 * @category Math
 * @description Exponential moving average filter that switches between `slowFactor` and
 * `fastFactor` based on whether `|value - filtered|` exceeds `threshold`.
 *
 * @example
 * const filter = new AdaptiveExponentialRollingAverageFilter({
 *   slowFactor: 0.03,
 *   fastFactor: 0.9,
 *   threshold: 1.5,
 * });
 * filter.filter(10); // 10
 * filter.filter(10.5); // 10.015
 * filter.filter(20); // ~19.0015
 *
 * @since 0.1.0
 */
export class AdaptiveExponentialRollingAverageFilter implements SignalFilter {
  private readonly slowFactor: number;
  private readonly fastFactor: number;
  private readonly threshold: number;
  private readonly initialValue: number | undefined;
  private current = 0;
  private initialized = false;

  /**
   * Creates an adaptive exponential rolling average filter.
   *
   * @param {AdaptiveExponentialRollingAverageOptions} [options] - Filter configuration
   */
  constructor(options: AdaptiveExponentialRollingAverageOptions = {}) {
    const { slowFactor = 0.03, fastFactor = 0.9, threshold = 1.5, initialValue } = options;

    if (!Number.isFinite(slowFactor) || slowFactor < 0 || slowFactor > 1)
      throw new RangeError('slowFactor must be a finite number between 0 and 1');

    if (!Number.isFinite(fastFactor) || fastFactor < 0 || fastFactor > 1)
      throw new RangeError('fastFactor must be a finite number between 0 and 1');

    if (!Number.isFinite(threshold) || threshold < 0)
      throw new RangeError('threshold must be a non-negative finite number');

    this.slowFactor = slowFactor;
    this.fastFactor = fastFactor;
    this.threshold = threshold;
    this.initialValue = initialValue;

    if (initialValue !== undefined) {
      this.current = initialValue;
      this.initialized = true;
    }
  }

  /**
   * Feeds a new sample and returns the adaptively smoothed value.
   *
   * @param {number} value - The input sample
   * @returns {number} The filtered value
   */
  filter(value: number): number {
    if (!this.initialized) {
      this.current = value;
      this.initialized = true;
      return this.current;
    }

    const factor = Math.abs(value - this.current) > this.threshold ? this.fastFactor : this.slowFactor;
    this.current += factor * (value - this.current);

    return this.current;
  }

  /**
   * Resets internal state back to the initial value.
   */
  reset(): void {
    if (this.initialValue !== undefined) {
      this.current = this.initialValue;
      this.initialized = true;
    }
    else {
      this.current = 0;
      this.initialized = false;
    }
  }
}
