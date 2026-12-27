import type { CropBounds, CropRect } from '../index';
import { describe, expect, it } from 'vitest';
import { shallowRef } from 'vue';
import { runComposable } from '../../../../test/kit/composable';
import {
  createRect,
  fitRectToRatio,
  minBox,
  moveRect,
  normalizeRect,
  resizeRect,
  resolveAspectRatio,
  useCrop,
} from '../index';

const UNIT: CropBounds = { width: 1, height: 1 };

function opts(over: Partial<{ aspectRatio: number | null; minWidth: number; minHeight: number; bounds: CropBounds; constrain: boolean }> = {}) {
  return {
    aspectRatio: null,
    minWidth: 0,
    minHeight: 0,
    bounds: UNIT,
    constrain: true,
    ...over,
  };
}

describe('useCrop & crop geometry math (logic)', () => {
  it('minBox, moveRect, resizeRect, fitRectToRatio, createRect, normalizeRect, and resolveAspectRatio hold geometry invariants', () => {
    expect(minBox(0.2, 0.3, null)).toEqual({ width: 0.2, height: 0.3 });
    const box1 = minBox(0.2, 0.3, 2);
    expect(box1.width).toBeCloseTo(0.6, 6);
    expect(box1.height).toBeCloseTo(0.3, 6);
    const box2 = minBox(0.8, 0.3, 2);
    expect(box2.width).toBeCloseTo(0.8, 6);
    expect(box2.height).toBeCloseTo(0.4, 6);

    const base: CropRect = { x: 0.2, y: 0.2, width: 0.4, height: 0.4 };
    expect(moveRect(base, 1, 1, UNIT, true).x).toBeCloseTo(0.6, 6);

    const leftResized = resizeRect(base, 'left', 0.1, 0.2, opts());
    expect(leftResized.x).toBeCloseTo(0.1, 6);
    expect(leftResized.x + leftResized.width).toBeCloseTo(0.6, 6);

    const ratioCorner = resizeRect({ x: 0.5, y: 0.5, width: 0.2, height: 0.2 }, 'bottom-right', 2, 2, opts({ aspectRatio: 1 }));
    expect(ratioCorner.x + ratioCorner.width).toBeLessThanOrEqual(1 + 1e-9);
    expect(ratioCorner.width / ratioCorner.height).toBeCloseTo(1, 6);

    const fitted = fitRectToRatio({ x: 0.1, y: 0.1, width: 0.8, height: 0.4 }, 1, UNIT, 0, 0);
    expect(fitted.width / fitted.height).toBeCloseTo(1, 6);

    const backwards = createRect({ x: 0.6, y: 0.7 }, { x: 0.2, y: 0.3 }, opts());
    expect(backwards.x).toBeCloseTo(0.2, 6);
    expect(backwards.y).toBeCloseTo(0.3, 6);
    expect(backwards.width).toBeCloseTo(0.4, 6);
    expect(backwards.height).toBeCloseTo(0.4, 6);

    const norm = normalizeRect({ x: 0.4, y: 0.4, width: 0.01, height: 0.01 }, opts({ minWidth: 0.1, minHeight: 0.1 }));
    expect(norm.width).toBeGreaterThanOrEqual(0.1 - 1e-9);

    expect(resolveAspectRatio(2, 'pixels', 800, 600)).toBe(2);
    expect(resolveAspectRatio(1, 'normalized', 2, 1)).toBeCloseTo(0.5, 6);
    expect(resolveAspectRatio(null, 'normalized', 100, 100)).toBeNull();
  });

  it('supports controlled null/rect state, nudgeMove, nudgeResize, onBeforeChange cancel, and reset', () => {
    let block = false;
    const controlled = shallowRef<CropRect | null>({ x: 0.2, y: 0.2, width: 0.4, height: 0.4 });

    const { result, stop } = runComposable(() =>
      useCrop({
        stage: null,
        modelValue: controlled,
        defaultValue: { x: 0.1, y: 0.1, width: 0.5, height: 0.5 },
        onBeforeChange: (_r, details) => {
          if (block)
            details.cancel();
        },
      }));

    result.nudgeMove(0.1, 0.05);
    expect(controlled.value!.x).toBeCloseTo(0.3, 6);
    expect(controlled.value!.y).toBeCloseTo(0.25, 6);

    result.nudgeResize('right', 0.1, 0);
    expect(controlled.value!.width).toBeCloseTo(0.5, 6);

    block = true;
    expect(result.setRect(null)).toBe(false);
    expect(controlled.value).not.toBeNull();
    block = false;

    expect(result.setRect(null)).toBe(true);
    expect(controlled.value).toBeNull();
    expect(result.isEmpty.value).toBe(true);

    result.reset();
    expect(controlled.value).toEqual({ x: 0.1, y: 0.1, width: 0.5, height: 0.5 });

    stop();
  });
});
