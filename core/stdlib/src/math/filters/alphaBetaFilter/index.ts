import type { AlphaBetaFilterOptions, SignalFilter } from '../types';

/**
 * @name AlphaBetaFilter
 * @category Math
 * @description Steady-state 1D alpha-beta predictive tracking filter that estimates both position
 * and velocity using gains derived from the process/noise variance ratio and sampling interval.
 *
 * @example
 * const filter = new AlphaBetaFilter({ dt: 0.02, processVariance: 3, noiseVariance: 0.7 });
 * filter.filter(10); // 10
 * filter.filter(11);
 *
 * @since 0.1.0
 */
export class AlphaBetaFilter implements SignalFilter {
  private readonly dt: number;
  private readonly alpha: number;
  private readonly beta: number;
  private readonly initialValue: number | undefined;
  private xk1 = 0;
  private vk1 = 0;
  private initialized = false;

  /**
   * Creates an alpha-beta filter.
   *
   * @param {AlphaBetaFilterOptions} [options] - Sampling period and variance parameters
   */
  constructor(options: AlphaBetaFilterOptions = {}) {
    const {
      dt = 0.02,
      processVariance = 3,
      noiseVariance = 0.7,
      initialValue,
    } = options;

    if (!Number.isFinite(dt) || dt <= 0)
      throw new RangeError('dt must be a positive finite number');

    if (!Number.isFinite(processVariance) || processVariance < 0)
      throw new RangeError('processVariance must be a non-negative finite number');

    if (!Number.isFinite(noiseVariance) || noiseVariance <= 0)
      throw new RangeError('noiseVariance must be a positive finite number');

    const lambda = (processVariance * dt * dt) / noiseVariance;
    const r = (4 + lambda - Math.sqrt(8 * lambda + lambda * lambda)) / 4;

    this.dt = dt;
    this.alpha = 1 - r * r;
    this.beta = 2 * (2 - this.alpha) - 4 * Math.sqrt(1 - this.alpha);
    this.initialValue = initialValue;

    if (initialValue !== undefined) {
      this.xk1 = initialValue;
      this.initialized = true;
    }
  }

  /**
   * Current estimated velocity (rate of change per second).
   *
   * @returns {number}
   */
  get velocity(): number {
    return this.vk1;
  }

  /**
   * Feeds a new sample and returns the predicted and corrected state estimate.
   *
   * @param {number} value - The measured sample
   * @returns {number} The filtered estimate
   */
  filter(value: number): number {
    if (!this.initialized) {
      this.xk1 = value;
      this.vk1 = 0;
      this.initialized = true;
      return this.xk1;
    }

    const predicted = this.xk1 + this.vk1 * this.dt;
    const residual = value - predicted;
    const xk = predicted + this.alpha * residual;
    const vk = this.vk1 + (this.beta * residual) / this.dt;

    this.xk1 = xk;
    this.vk1 = vk;

    return xk;
  }

  /**
   * Resets position and velocity state back to initial values.
   */
  reset(): void {
    this.vk1 = 0;

    if (this.initialValue !== undefined) {
      this.xk1 = this.initialValue;
      this.initialized = true;
    }
    else {
      this.xk1 = 0;
      this.initialized = false;
    }
  }
}
