import { describe, expect, it } from 'vitest';
import { RollingAverageFilter } from '.';

describe(RollingAverageFilter, () => {
  it('averages available samples during warm-up and slides once full', () => {
    const filter = new RollingAverageFilter(3);

    expect(filter.filter(10)).toBe(10);
    expect(filter.filter(20)).toBe(15);
    expect(filter.filter(30)).toBe(20);
    expect(filter.filter(40)).toBe(30);
    expect(filter.filter(50)).toBe(40);
  });

  it('handles windowSize of 1', () => {
    const filter = new RollingAverageFilter(1);

    expect(filter.filter(3)).toBe(3);
    expect(filter.filter(-7)).toBe(-7);
  });

  it('resets the window cleanly', () => {
    const filter = new RollingAverageFilter(3);

    filter.filter(100);
    filter.filter(200);
    filter.reset();

    expect(filter.filter(4)).toBe(4);
    expect(filter.filter(8)).toBe(6);
  });

  it('throws on invalid windowSize', () => {
    expect(() => new RollingAverageFilter(0)).toThrow(RangeError);
    expect(() => new RollingAverageFilter(-1)).toThrow(RangeError);
    expect(() => new RollingAverageFilter(2.5)).toThrow(RangeError);
  });
});
