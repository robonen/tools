import { describe, expect, it } from 'vitest';
import { runComposable } from '../../../../test/kit/composable';
import { useSliderArea } from '../index';

describe('useSliderArea (logic)', () => {
  it('clamps and snaps 2D coordinates to bounds and steps', () => {
    const { result, stop } = runComposable(() =>
      useSliderArea({ defaultValue: { x: 25, y: 75 }, minX: 0, maxX: 100, minY: 0, maxY: 100, stepX: 5, stepY: 5 }));

    expect(result.value.value).toEqual({ x: 25, y: 75 });
    expect(result.percentX.value).toBe(25);
    expect(result.percentY.value).toBe(75);

    result.setValue({ x: 103, y: -4 });
    expect(result.value.value).toEqual({ x: 100, y: 0 });
    stop();
  });
});
