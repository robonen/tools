import { describe, expect, it } from 'vitest';
import { AlphaBetaFilter } from '.';

describe(AlphaBetaFilter, () => {
  it('smooths noisy constant input and tracks a linear ramp with positive velocity', () => {
    const constantFilter = new AlphaBetaFilter({ dt: 0.05, processVariance: 1, noiseVariance: 2 });
    expect(constantFilter.filter(10)).toBe(10);

    let last = 10;
    for (let i = 0; i < 50; i++)
      last = constantFilter.filter(10 + (i % 2 === 0 ? 1 : -1));

    expect(Math.abs(last - 10)).toBeLessThan(0.6);

    const rampFilter = new AlphaBetaFilter({ dt: 0.1, processVariance: 5, noiseVariance: 0.5 });
    let rampOut = 0;
    for (let i = 0; i < 50; i++)
      rampOut = rampFilter.filter(i * 1); // slope = 10 units/sec

    expect(rampOut).toBeCloseTo(49, 0);
    expect(rampFilter.velocity).toBeCloseTo(10, 0);
  });

  it('supports explicit initialValue and reset', () => {
    const filter = new AlphaBetaFilter({ dt: 0.1, processVariance: 2, noiseVariance: 1, initialValue: 5 });

    const first = filter.filter(15);
    expect(first).toBeGreaterThan(5);
    expect(filter.velocity).toBeGreaterThan(0);

    filter.reset();
    expect(filter.velocity).toBe(0);
    expect(filter.filter(15)).toBeCloseTo(first, 10);
  });

  it('validates parameters', () => {
    expect(() => new AlphaBetaFilter({ dt: 0 })).toThrow(RangeError);
    expect(() => new AlphaBetaFilter({ processVariance: -1 })).toThrow(RangeError);
    expect(() => new AlphaBetaFilter({ noiseVariance: 0 })).toThrow(RangeError);
  });
});
