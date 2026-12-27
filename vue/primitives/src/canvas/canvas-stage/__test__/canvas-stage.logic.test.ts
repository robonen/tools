import type { Viewport } from '../../zoom-pan';
import { describe, expect, it } from 'vitest';
import { shallowRef } from 'vue';
import { runComposable } from '../../../../test/kit/composable';
import { useCanvasStage } from '../index';

describe('useCanvasStage (logic)', () => {
  it('supports controlled viewport, zoomIn/zoomOut/zoomTo/reset, and onBeforeChange cancellation', () => {
    let block = false;
    const controlled = shallowRef<Viewport>({ x: 0, y: 0, zoom: 1 });

    const { result, stop } = runComposable(() =>
      useCanvasStage({
        viewport: controlled,
        contentWidth: 800,
        contentHeight: 600,
        fitOnReady: false,
        zoomStep: 1.5,
        onBeforeChange: (_vp, details) => {
          if (block)
            details.cancel();
        },
      }));

    expect(result.contentSize.value).toEqual({ width: 800, height: 600 });

    result.zoomIn();
    expect(controlled.value.zoom).toBeCloseTo(1.5, 5);

    result.zoomOut();
    expect(controlled.value.zoom).toBeCloseTo(1, 5);

    block = true;
    result.zoomTo(3);
    expect(controlled.value.zoom).toBeCloseTo(1, 5);
    block = false;

    result.zoomTo(2);
    expect(controlled.value.zoom).toBe(2);

    result.reset();
    expect(controlled.value).toEqual({ x: 0, y: 0, zoom: 1 });

    stop();
  });
});
