import type { LevelsValue } from '../index';
import { describe, expect, it } from 'vitest';
import { runComposable } from '../../../../test/kit/composable';
import {
  applyLevels,
  buildOutputCurve,
  computeAutoLevels,
  useLevels,
} from '../index';

describe('useLevels (logic)', () => {
  it('evaluates applyLevels, monotonic 256-entry LUT, and computeAutoLevels tail clipping', () => {
    const id: LevelsValue = { black: 0, gamma: 1, white: 255, outputBlack: 0, outputWhite: 255 };
    expect(applyLevels(0, id)).toBeCloseTo(0, 5);
    expect(applyLevels(128, id)).toBeCloseTo(128, 5);
    expect(applyLevels(255, id)).toBeCloseTo(255, 5);

    const lut = buildOutputCurve({ black: 64, gamma: 1, white: 192, outputBlack: 10, outputWhite: 240 });
    expect(lut).toHaveLength(256);
    expect(lut[0]).toBeCloseTo(10, 4);
    expect(lut[255]).toBeCloseTo(240, 4);
    for (let i = 1; i < lut.length; i++)
      expect(lut[i]!).toBeGreaterThanOrEqual(lut[i - 1]!);

    const bright = buildOutputCurve({ black: 0, gamma: 2, white: 255, outputBlack: 0, outputWhite: 255 });
    expect(bright[128]!).toBeGreaterThan(128);

    expect(computeAutoLevels(undefined)).toEqual({ black: 0, white: 255 });
    expect(computeAutoLevels([0, 0, 0])).toEqual({ black: 0, white: 255 });
    const hist = Array.from({ length: 256 }, (_, i) => (i >= 64 && i <= 192 ? 100 : 0));
    const auto = computeAutoLevels(hist, 0.001);
    expect(auto.black).toBeGreaterThan(0);
    expect(auto.white).toBeLessThan(255);
    expect(auto.black).toBeLessThan(auto.white);
  });

  it('enforces neighbour clamping (black < white), supports autoLevels, cancel(), and reset()', () => {
    let block = false;

    const { result, stop } = runComposable(() =>
      useLevels({
        defaultValue: { black: 100, gamma: 1, white: 110, outputBlack: 0, outputWhite: 255 },
        step: 1,
        minStepsBetweenHandles: 1,
        onBeforeChange: (_val, details) => {
          if (block)
            details.cancel();
        },
      }));

    // Black pins at white - minGap (109) instead of crossing white
    result.setHandle('black', 200);
    expect(result.value.value.black).toBe(109);

    const hist = Array.from({ length: 256 }, (_, i) => (i >= 80 && i <= 180 ? 100 : 0));
    result.autoLevels(hist);
    expect(result.value.value.black).toBeGreaterThan(0);
    expect(result.value.value.white).toBeLessThan(255);

    block = true;
    expect(result.setHandle('gamma', 2)).toBe(false);
    expect(result.value.value.gamma).toBe(1);
    block = false;

    result.reset();
    expect(result.value.value.black).toBe(100);
    expect(result.value.value.white).toBe(110);

    stop();
  });
});
