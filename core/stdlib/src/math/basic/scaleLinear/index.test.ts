import { describe, expect, it } from 'vitest';
import { scaleLinear } from './index';

describe('scaleLinear', () => {
  it('projects values linearly without clamping', () => {
    expect(scaleLinear(50, 0, 100, 0, 1)).toBe(0.5);
    expect(scaleLinear(150, 0, 100, 0, 1)).toBe(1.5);
    expect(scaleLinear(-50, 0, 100, 0, 10)).toBe(-5);
    expect(scaleLinear(25, 0, 100, 100, 0)).toBe(75);
  });

  it('returns r0 on degenerate domain or range', () => {
    expect(scaleLinear(10, 5, 5, 2, 8)).toBe(2);
    expect(scaleLinear(10, 0, 100, 4, 4)).toBe(4);
  });
});
