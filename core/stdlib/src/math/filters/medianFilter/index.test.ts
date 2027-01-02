import { describe, expect, it } from 'vitest';
import { MedianFilter } from '.';

describe(MedianFilter, () => {
  it('rejects single impulse spikes with default 3-sample window', () => {
    const filter = new MedianFilter();

    expect(filter.filter(10)).toBe(10);
    expect(filter.filter(1000)).toBe(505);
    expect(filter.filter(11)).toBe(11);
    expect(filter.filter(12)).toBe(12);
    expect(filter.filter(-500)).toBe(11);
    expect(filter.filter(13)).toBe(12);
  });

  it('computes exact median for larger odd and even windows', () => {
    const oddFilter = new MedianFilter(5);
    expect(oddFilter.filter(10)).toBe(10);
    expect(oddFilter.filter(20)).toBe(15);
    expect(oddFilter.filter(100)).toBe(20);
    expect(oddFilter.filter(12)).toBe(16);
    expect(oddFilter.filter(14)).toBe(14);
    expect(oddFilter.filter(16)).toBe(16);

    const evenFilter = new MedianFilter(4);
    expect(evenFilter.filter(1)).toBe(1);
    expect(evenFilter.filter(10)).toBe(5.5);
    expect(evenFilter.filter(3)).toBe(3);
    expect(evenFilter.filter(7)).toBe(5);
    expect(evenFilter.filter(9)).toBe(8);
  });

  it('passes through when windowSize is 1 and resets cleanly', () => {
    const filter = new MedianFilter(1);
    expect(filter.filter(42)).toBe(42);
    expect(filter.filter(-3)).toBe(-3);

    const filter3 = new MedianFilter(3);
    filter3.filter(100);
    filter3.filter(200);
    filter3.reset();
    expect(filter3.filter(5)).toBe(5);
  });

  it('throws on invalid windowSize', () => {
    expect(() => new MedianFilter(0)).toThrow(RangeError);
    expect(() => new MedianFilter(-3)).toThrow(RangeError);
    expect(() => new MedianFilter(3.5)).toThrow(RangeError);
  });
});
