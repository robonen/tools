import { describe, expect, it } from 'vitest';
import { angleToPoint, circularDistance, normalizeAngle, pointToAngle, rotatePoint, shortestAngleDelta } from './index';

describe('angle math', () => {
  it('normalizes degrees into [0, 360)', () => {
    expect(normalizeAngle(0)).toBe(0);
    expect(normalizeAngle(360)).toBe(0);
    expect(normalizeAngle(-90)).toBe(270);
    expect(normalizeAngle(450)).toBe(90);
  });

  it('computes shortest signed delta and unsigned circular distance', () => {
    expect(shortestAngleDelta(350, 10)).toBe(20);
    expect(shortestAngleDelta(10, 350)).toBe(-20);
    expect(shortestAngleDelta(0, 180)).toBe(180);
    expect(circularDistance(350, 10)).toBe(20);
    expect(circularDistance(10, 350)).toBe(20);
  });

  it('converts between points and clockwise 12-oclock angles', () => {
    const center = { x: 100, y: 100 };
    expect(pointToAngle({ x: 100, y: 50 }, center)).toBe(0);
    expect(pointToAngle({ x: 150, y: 100 }, center)).toBe(90);
    expect(pointToAngle({ x: 100, y: 150 }, center)).toBe(180);
    expect(pointToAngle({ x: 50, y: 100 }, center)).toBe(270);
    expect(pointToAngle(center, center)).toBe(0);

    const p = angleToPoint(90, 50, center);
    expect(p.x).toBeCloseTo(150);
    expect(p.y).toBeCloseTo(100);
  });

  it('rotates a 2D point around an origin', () => {
    const rotated = rotatePoint({ x: 10, y: 0 }, 90);
    expect(rotated.x).toBeCloseTo(0);
    expect(rotated.y).toBeCloseTo(10);
  });
});
