import { describe, expect, it } from 'vitest';
import { wrap, wrapIndex } from './index';

describe('wrap / wrapIndex', () => {
  it('wraps indices into [0, length - 1]', () => {
    expect(wrapIndex(0, 5)).toBe(0);
    expect(wrapIndex(5, 5)).toBe(0);
    expect(wrapIndex(-1, 5)).toBe(4);
    expect(wrapIndex(-6, 5)).toBe(4);
    expect(wrapIndex(3, 0)).toBe(0);
  });

  it('wraps values into inclusive [min, max]', () => {
    expect(wrap(13, 1, 12)).toBe(1);
    expect(wrap(0, 1, 12)).toBe(12);
    expect(wrap(60, 0, 59)).toBe(0);
    expect(wrap(-1, 0, 59)).toBe(59);
  });
});
