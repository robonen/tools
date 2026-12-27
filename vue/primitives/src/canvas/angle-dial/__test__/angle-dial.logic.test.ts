import { describe, expect, it } from 'vitest';
import { nextTick, shallowRef } from 'vue';
import { runComposable } from '../../../../test/kit/composable';
import {
  angleToHue,
  angleToPoint,
  applySnap,
  circularDistance,
  normalizeDeg,
  pointToAngle,
  shortestDelta,
  useAngleDial,
} from '../index';

describe('useAngleDial (logic)', () => {
  it('computes polar math with 0° up and clockwise-positive convention', () => {
    const center = { x: 0, y: 0 };
    expect(pointToAngle({ x: 0, y: -10 }, center)).toBeCloseTo(0);
    expect(pointToAngle({ x: 10, y: 0 }, center)).toBeCloseTo(90);
    expect(pointToAngle({ x: 0, y: 10 }, center)).toBeCloseTo(180);
    expect(pointToAngle({ x: -10, y: 0 }, center)).toBeCloseTo(270);

    for (const deg of [0, 90, 180, 270]) {
      const p = angleToPoint(deg, 10, center);
      expect(pointToAngle(p, center)).toBeCloseTo(deg);
    }

    expect(normalizeDeg(370)).toBe(10);
    expect(normalizeDeg(-10)).toBe(350);
    expect(shortestDelta(350, 10)).toBeCloseTo(20);
    expect(shortestDelta(10, 350)).toBeCloseTo(-20);
    expect(circularDistance(350, 10)).toBeCloseTo(20);
    expect(applySnap(352, [0, 90, 180, 270], true)).toBe(0);
    expect(angleToHue(370)).toBe('hsl(10, 100%, 50%)');
  });

  it('handles wrap vs clamp seam crossings, coarse-snap nudging, cancel(), and reset()', async () => {
    const controlled = shallowRef<number | null | undefined>(355);
    let block = false;

    const { result, stop } = runComposable(() =>
      useAngleDial({
        value: controlled,
        defaultValue: 45,
        step: 1,
        snap: 15,
        wrap: 'wrap',
        onBeforeChange: (_val, details) => {
          if (block)
            details.cancel();
        },
      }));

    expect(result.value.value).toBe(355);

    // Coarse snap (15) with step 1 advances across the 360 seam to 0 rather than freezing
    result.nudge(1);
    expect(controlled.value).toBe(0);

    result.nudge(1);
    expect(controlled.value).toBe(15);

    result.toEnd();
    expect(result.value.value).toBe(0); // snap 15 folds 359 -> 360 -> 0 in wrap mode

    block = true;
    expect(result.setValue(180)).toBe(false);
    expect(result.value.value).toBe(0);
    block = false;

    controlled.value = 120;
    await nextTick();
    expect(result.value.value).toBe(120);

    result.reset();
    expect(result.value.value).toBe(45);

    stop();
  });
});
