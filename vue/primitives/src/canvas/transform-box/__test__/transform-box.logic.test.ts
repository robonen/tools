import type { TransformBoxValue } from '../index';
import { describe, expect, it } from 'vitest';
import { shallowRef } from 'vue';
import { runComposable } from '../../../../test/kit/composable';
import {
  applyAspectRatio,
  constrainRect,
  decomposeTransform,
  handleAxes,
  pointerAngle,
  resizeEdge,
  rotatePoint,
  shortestAngleDelta,
  snapRotation,
  useTransformBox,
} from '../index';

describe('useTransformBox & transform geometry math (logic)', () => {
  it('handleAxes, constrainRect, applyAspectRatio, resizeEdge (rotated & symmetric), flip policy, rotation helpers, and decomposeTransform', () => {
    expect(handleAxes('left')).toEqual({ x: -1, y: 0 });
    expect(handleAxes('bottom-right')).toEqual({ x: 1, y: 1 });

    expect(constrainRect({ x: 0, y: 0, width: -40, height: -20, rotation: 0 }, 1, 1))
      .toEqual({ x: -40, y: -20, width: 40, height: 20, rotation: 0 });
    expect(constrainRect({ x: 5, y: 5, width: 0.5, height: 0.2, rotation: 0 }, 1, 1).width).toBe(1);

    expect(applyAspectRatio(200, 50, 2, { x: 1, y: 0 })).toEqual({ width: 200, height: 100 });
    const cornerRatio = applyAspectRatio(300, 10, 2, { x: 1, y: 1 });
    expect(cornerRatio.width).toBe(300);
    expect(cornerRatio.height).toBeCloseTo(150);

    const start: TransformBoxValue = { x: 0, y: 0, width: 100, height: 100, rotation: 0 };
    expect(resizeEdge(start, 'right', { x: 20, y: 0 }).box.width).toBe(120);
    const leftGrow = resizeEdge(start, 'left', { x: -20, y: 0 }).box;
    expect(leftGrow.x).toBe(-20);
    expect(leftGrow.x + leftGrow.width).toBe(100);

    const sym = resizeEdge(start, 'right', { x: 10, y: 0 }, { symmetric: true }).box;
    expect(sym.width).toBe(120);
    expect(sym.x).toBe(-10);

    // Rotated 45°: opposite anchor stays fixed in world coordinates
    const rotStart: TransformBoxValue = { x: 0, y: 0, width: 100, height: 100, rotation: 45 };
    const c0 = { x: 50, y: 50 };
    const anchorBefore = rotatePoint({ x: 0, y: 50 }, 45, c0);
    const { box: rotBox } = resizeEdge(rotStart, 'right', { x: 40, y: 0 });
    const c1 = { x: rotBox.x + rotBox.width / 2, y: rotBox.y + rotBox.height / 2 };
    const anchorAfter = rotatePoint({ x: rotBox.x, y: rotBox.y + rotBox.height / 2 }, 45, c1);
    expect(anchorAfter.x).toBeCloseTo(anchorBefore.x, 4);
    expect(anchorAfter.y).toBeCloseTo(anchorBefore.y, 4);

    // Flip policy
    const clampedFlip = resizeEdge(start, 'right', { x: -200, y: 0 }, { allowFlip: false, minWidth: 5 });
    expect(clampedFlip.box.width).toBe(5);
    expect(clampedFlip.flippedX).toBe(false);
    const allowedFlip = resizeEdge(start, 'right', { x: -150, y: 0 }, { allowFlip: true, minWidth: 5 });
    expect(allowedFlip.flippedX).toBe(true);
    expect(allowedFlip.box.width).toBeGreaterThan(0);

    // Rotation & decompose
    expect(pointerAngle({ x: 10, y: 0 }, { x: 0, y: 0 })).toBeCloseTo(90);
    expect(shortestAngleDelta(350, 10)).toBeCloseTo(20);
    expect(shortestAngleDelta(10, 350)).toBeCloseTo(-20);
    expect(snapRotation(43, 15)).toBe(45);

    const d = decomposeTransform({ x: 0, y: 0, width: 100, height: 100, rotation: 90 });
    expect(d.corners[0].x).toBeCloseTo(100, 4);
    expect(d.corners[0].y).toBeCloseTo(0, 4);
  });

  it('supports controlled modelValue and selected refs, nudgeMove/Scale/Rotate, cancel(), and reset()', () => {
    let block = false;
    const controlled = shallowRef<TransformBoxValue>({ x: 10, y: 20, width: 100, height: 80, rotation: 0 });
    const selected = shallowRef(false);

    const { result, stop } = runComposable(() =>
      useTransformBox({
        modelValue: controlled,
        selected,
        defaultValue: { x: 10, y: 20, width: 100, height: 80, rotation: 0 },
        onBeforeChange: (_v, details) => {
          if (block)
            details.cancel();
        },
      }));

    expect(result.selected.value).toBe(false);
    result.setSelected(true);
    expect(selected.value).toBe(true);

    result.nudgeMove(5, -5);
    expect(controlled.value.x).toBe(15);
    expect(controlled.value.y).toBe(15);

    result.nudgeScale('right', 10, 0, { shift: false, alt: false });
    expect(controlled.value.width).toBe(110);

    result.nudgeRotate(30);
    expect(controlled.value.rotation).toBe(30);

    block = true;
    expect(result.nudgeRotate(15)).toBe(false);
    expect(controlled.value.rotation).toBe(30);
    block = false;

    result.reset();
    expect(controlled.value).toEqual({ x: 10, y: 20, width: 100, height: 80, rotation: 0 });

    stop();
  });
});
