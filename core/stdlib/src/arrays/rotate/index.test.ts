import { describe, expect, it } from 'vitest';
import { rotate } from '.';

describe(rotate, () => {
  it('starts at the given index and wraps around', () => {
    expect(rotate(['a', 'b', 'c', 'd'], 2)).toEqual(['c', 'd', 'a', 'b']);
    expect(rotate(['a', 'b', 'c', 'd'], 0)).toEqual(['a', 'b', 'c', 'd']);
  });

  it('takes out-of-range and negative starts modulo the length', () => {
    expect(rotate([1, 2, 3], 4)).toEqual([2, 3, 1]);
    expect(rotate([1, 2, 3], -1)).toEqual([3, 1, 2]);
  });

  it('returns a new array and leaves the input alone', () => {
    const input = [1, 2, 3];
    const out = rotate(input, 1);
    expect(out).not.toBe(input);
    expect(input).toEqual([1, 2, 3]);
  });

  it('handles empty and single-element arrays', () => {
    expect(rotate([], 3)).toEqual([]);
    expect(rotate(['x'], 5)).toEqual(['x']);
  });
});
