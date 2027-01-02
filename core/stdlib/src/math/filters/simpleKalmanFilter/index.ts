import type { SignalFilter, SimpleKalmanFilterOptions } from '../types';

/**
 * @name SimpleKalmanFilter
 * @category Math
 * @description One-dimensional simplified Kalman filter that dynamically adjusts its gain
 * between smoothing noise on steady signals and tracking sudden changes.
 *
 * @example
 * const filter = new SimpleKalmanFilter({ measurementError: 2, processNoise: 0.1 });
 * filter.filter(10); // 10
 * filter.filter(12); // ~11
 *
 * @since 0.1.0
 */
export class SimpleKalmanFilter implements SignalFilter {
  private readonly measurementError: number;
  private readonly initialEstimateError: number;
  private readonly processNoise: number;
  private readonly initialValue: number | undefined;
  private currentEstimateError: number;
  private lastEstimate = 0;
  private initialized = false;

  /**
   * Creates a simplified 1D Kalman filter.
   *
   * @param {SimpleKalmanFilterOptions} options - Noise and uncertainty parameters
   */
  constructor(options: SimpleKalmanFilterOptions) {
    const {
      measurementError,
      estimateError = measurementError,
      processNoise = 0.1,
      initialValue,
    } = options;

    if (!Number.isFinite(measurementError) || measurementError <= 0)
      throw new RangeError('measurementError must be a positive finite number');

    if (!Number.isFinite(estimateError) || estimateError <= 0)
      throw new RangeError('estimateError must be a positive finite number');

    if (!Number.isFinite(processNoise) || processNoise < 0)
      throw new RangeError('processNoise must be a non-negative finite number');

    this.measurementError = measurementError;
    this.initialEstimateError = estimateError;
    this.currentEstimateError = estimateError;
    this.processNoise = processNoise;
    this.initialValue = initialValue;

    if (initialValue !== undefined) {
      this.lastEstimate = initialValue;
      this.initialized = true;
    }
  }

  /**
   * Feeds a new noisy measurement and returns the updated state estimate.
   *
   * @param {number} value - The measured sample
   * @returns {number} The estimated value
   */
  filter(value: number): number {
    if (!this.initialized) {
      this.lastEstimate = value;
      this.initialized = true;
      return this.lastEstimate;
    }

    const kalmanGain = this.currentEstimateError / (this.currentEstimateError + this.measurementError);
    const currentEstimate = this.lastEstimate + kalmanGain * (value - this.lastEstimate);
    this.currentEstimateError = (1 - kalmanGain) * this.currentEstimateError
      + Math.abs(this.lastEstimate - currentEstimate) * this.processNoise;
    this.lastEstimate = currentEstimate;

    return currentEstimate;
  }

  /**
   * Resets the estimate and uncertainty back to their initial values.
   */
  reset(): void {
    this.currentEstimateError = this.initialEstimateError;

    if (this.initialValue !== undefined) {
      this.lastEstimate = this.initialValue;
      this.initialized = true;
    }
    else {
      this.lastEstimate = 0;
      this.initialized = false;
    }
  }
}
