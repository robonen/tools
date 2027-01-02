/**
 * Common interface for stateful streaming digital signal filters.
 *
 * @since 0.1.0
 */
export interface SignalFilter {
  /**
   * Processes a new input sample and returns the filtered value.
   */
  filter(value: number): number;

  /**
   * Resets internal filter state.
   */
  reset(): void;
}

/**
 * Configuration options for {@link AdaptiveExponentialRollingAverageFilter}.
 *
 * @since 0.1.0
 */
export interface AdaptiveExponentialRollingAverageOptions {
  /**
   * Smoothing factor used when the change is within `threshold` (0..1).
   * @default 0.03
   */
  slowFactor?: number;

  /**
   * Smoothing factor used when the change exceeds `threshold` (0..1).
   * @default 0.9
   */
  fastFactor?: number;

  /**
   * Absolute delta threshold above which `fastFactor` is selected.
   * @default 1.5
   */
  threshold?: number;

  /**
   * Optional initial filtered value. When omitted, initialized on the first sample.
   */
  initialValue?: number;
}

/**
 * Configuration options for {@link SimpleKalmanFilter}.
 *
 * @since 0.1.0
 */
export interface SimpleKalmanFilterOptions {
  /**
   * Expected measurement noise / uncertainty (> 0).
   */
  measurementError: number;

  /**
   * Initial estimate uncertainty (> 0). Defaults to `measurementError`.
   */
  estimateError?: number;

  /**
   * Process noise / responsiveness coefficient (>= 0).
   * @default 0.1
   */
  processNoise?: number;

  /**
   * Optional initial estimate. When omitted, initialized on the first sample.
   */
  initialValue?: number;
}

/**
 * Configuration options for {@link AlphaBetaFilter}.
 *
 * @since 0.1.0
 */
export interface AlphaBetaFilterOptions {
  /**
   * Sampling interval in seconds (> 0).
   * @default 0.02
   */
  dt?: number;

  /**
   * Process variance (>= 0).
   * @default 3
   */
  processVariance?: number;

  /**
   * Measurement noise variance (> 0).
   * @default 0.7
   */
  noiseVariance?: number;

  /**
   * Optional initial estimate. When omitted, initialized on the first sample.
   */
  initialValue?: number;
}

/**
 * Result of ordinary least squares linear regression `y = slope * x + intercept`.
 *
 * @since 0.1.0
 */
export interface LeastSquaresResult {
  /** Slope (`a`) of the fitted line. */
  readonly slope: number;

  /** Y-intercept (`b`) of the fitted line. */
  readonly intercept: number;

  /** Evaluates the fitted line at `x`. */
  predict(x: number): number;
}
