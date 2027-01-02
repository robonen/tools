import { describe, expect, it } from 'vitest';
import { SimpleKalmanFilter } from '.';

describe(SimpleKalmanFilter, () => {
  it('converges on a noisy constant signal and tracks step changes', () => {
    const filter = new SimpleKalmanFilter({
      measurementError: 2,
      estimateError: 2,
      processNoise: 0.1,
    });

    expect(filter.filter(10)).toBe(10);

    const second = filter.filter(12);
    // kalmanGain = 2 / (2 + 2) = 0.5 -> 10 + 0.5 * 2 = 11
    expect(second).toBeCloseTo(11, 10);

    let last = second;
    for (let i = 0; i < 40; i++)
      last = filter.filter(10 + (i % 2 === 0 ? 1 : -1));

    expect(Math.abs(last - 10)).toBeLessThan(0.5);

    // After a step jump to 50, estimate moves toward 50
    let stepped = last;
    for (let i = 0; i < 30; i++)
      stepped = filter.filter(50);

    expect(stepped).toBeGreaterThan(48);
  });

  it('supports explicit initialValue and reset', () => {
    const filter = new SimpleKalmanFilter({
      measurementError: 2,
      estimateError: 2,
      processNoise: 0.1,
      initialValue: 0,
    });

    const first = filter.filter(10);
    expect(first).toBeCloseTo(5, 10);

    filter.filter(10);
    filter.reset();

    expect(filter.filter(10)).toBeCloseTo(5, 10);
  });

  it('validates parameters', () => {
    expect(() => new SimpleKalmanFilter({ measurementError: 0 })).toThrow(RangeError);
    expect(() => new SimpleKalmanFilter({ measurementError: -1 })).toThrow(RangeError);
    expect(() => new SimpleKalmanFilter({ measurementError: 1, estimateError: 0 })).toThrow(RangeError);
    expect(() => new SimpleKalmanFilter({ measurementError: 1, processNoise: -0.1 })).toThrow(RangeError);
  });
});
