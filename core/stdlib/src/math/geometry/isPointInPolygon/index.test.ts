import { describe, expect, it } from 'vitest';
import { isPointInPolygon } from '.';

const square = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }, { x: 0, y: 10 }];
// A "U": the notch between x 3..7 above y 3 is outside.
const concave = [
  { x: 0, y: 0 },
  { x: 10, y: 0 },
  { x: 10, y: 10 },
  { x: 7, y: 10 },
  { x: 7, y: 3 },
  { x: 3, y: 3 },
  { x: 3, y: 10 },
  { x: 0, y: 10 },
];

describe(isPointInPolygon, () => {
  it('detects points inside a convex polygon', () => {
    expect(isPointInPolygon({ x: 5, y: 5 }, square)).toBe(true);
    expect(isPointInPolygon({ x: 0.1, y: 9.9 }, square)).toBe(true);
  });

  it('detects points outside a convex polygon', () => {
    expect(isPointInPolygon({ x: -1, y: 5 }, square)).toBe(false);
    expect(isPointInPolygon({ x: 5, y: 11 }, square)).toBe(false);
  });

  it('handles concave polygons', () => {
    expect(isPointInPolygon({ x: 1, y: 8 }, concave)).toBe(true);
    expect(isPointInPolygon({ x: 5, y: 8 }, concave)).toBe(false);
    expect(isPointInPolygon({ x: 5, y: 1 }, concave)).toBe(true);
  });

  it('handles a triangle in any winding order', () => {
    const cw = [{ x: 0, y: 0 }, { x: 4, y: 0 }, { x: 0, y: 4 }];
    const ccw = [...cw].reverse();
    expect(isPointInPolygon({ x: 1, y: 1 }, cw)).toBe(true);
    expect(isPointInPolygon({ x: 1, y: 1 }, ccw)).toBe(true);
    expect(isPointInPolygon({ x: 3, y: 3 }, cw)).toBe(false);
  });

  it('is never inside a degenerate polygon', () => {
    expect(isPointInPolygon({ x: 0, y: 0 }, [])).toBe(false);
    expect(isPointInPolygon({ x: 0, y: 0 }, [{ x: 0, y: 0 }])).toBe(false);
  });
});
