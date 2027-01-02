import type { SignalFilter } from '../types';

/**
 * @name ExponentialRollingAverageFilter
 * @category Math
 * @description Exponential moving average (EMA) low-pass filter:
 * `filtered += factor * (value - filtered)`.
 *
 * @example
 * const filter = new ExponentialRollingAverageFilter(0.2);
 * filter.filter(10); // 10
 * filter.filter(20); // 12
 *
 * @since 0.1.0
 */
export class ExponentialRollingAverageFilter implements SignalFilter {
  private readonly factor: number;
  private readonly initialValue: number | undefined;
  private current = 0;
  private initialized = false;

  /**
   * Creates an exponential rolling average filter.
   *
   * @param {number} [factor=0.1] - Smoothing factor in `[0, 1]`
   * @param {number} [initialValue] - Optional initial filtered value; defaults to the first sample
   */
  constructor(factor = 0.1, initialValue?: number) {
    if (!Number.isFinite(factor) || factor < 0 || factor > 1)
      throw new RangeError('factor must be a finite number between 0 and 1');

    this.factor = factor;
    this.initialValue = initialValue;

    if (initialValue !== undefined) {
      this.current = initialValue;
      this.initialized = true;
    }
  }

  /**
   * Feeds a new sample and returns the exponentially smoothed value.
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

    this.current += this.factor * (value - this.current);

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
