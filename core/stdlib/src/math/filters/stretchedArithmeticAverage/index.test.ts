import { describe, expect, it } from 'vitest';
import { StretchedArithmeticAverageFilter } from '.';

describe(StretchedArithmeticAverageFilter, () => {
  it('holds output until each full batch completes', () => {
    const filter = new StretchedArithmeticAverageFilter(3);

    expect(filter.filter(10)).toBe(10);
    expect(filter.filter(20)).toBe(10);
    expect(filter.filter(30)).toBe(20);

    expect(filter.filter(40)).toBe(20);
    expect(filter.filter(50)).toBe(20);
    expect(filter.filter(60)).toBe(50);
  });

  it('respects an explicit initial value before the first full batch', () => {
    const filter = new StretchedArithmeticAverageFilter(3, 0);

    expect(filter.filter(10)).toBe(0);
    expect(filter.filter(20)).toBe(0);
    expect(filter.filter(30)).toBe(20);
  });

  it('passes values through unchanged when windowSize is 1', () => {
    const filter = new StretchedArithmeticAverageFilter(1);

    expect(filter.filter(5)).toBe(5);
    expect(filter.filter(12)).toBe(12);
  });

  it('resets batch state and held value', () => {
    const filter = new StretchedArithmeticAverageFilter(3, 7);

    filter.filter(10);
    filter.filter(20);
    expect(filter.filter(30)).toBe(20);

    filter.reset();
    expect(filter.filter(100)).toBe(7);
  });

  it('throws on invalid windowSize', () => {
    expect(() => new StretchedArithmeticAverageFilter(0)).toThrow(RangeError);
    expect(() => new StretchedArithmeticAverageFilter(-2)).toThrow(RangeError);
    expect(() => new StretchedArithmeticAverageFilter(1.5)).toThrow(RangeError);
  });
});
