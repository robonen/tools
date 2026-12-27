import type { Viewport } from '../index';
import { describe, expect, it } from 'vitest';
import { shallowRef } from 'vue';
import { runComposable } from '../../../../test/kit/composable';
import {
  clampViewport,
  clampZoom,
  contentToScreen,
  fitViewportTransform as fitViewTransform,
  screenToContent,
  useViewportRoot,
  zoomViewportAtPointer as zoomAtPointer,
} from '../index';

const ORIGIN = { left: 0, top: 0 };

describe('useViewportRoot & zoom-pan math (logic)', () => {
  it('screenToContent and contentToScreen are exact inverses across zooms and origins', () => {
    const cases: Array<{ vp: Viewport; origin: { left: number; top: number }; p: { x: number; y: number } }> = [
      { vp: { x: 30, y: -10, zoom: 1 }, origin: ORIGIN, p: { x: 123, y: 456 } },
      { vp: { x: 200, y: 80, zoom: 1.5 }, origin: { left: 64, top: 40 }, p: { x: 512, y: 300 } },
      { vp: { x: -120, y: 33, zoom: 0.5 }, origin: { left: 10, top: 5 }, p: { x: 47, y: 900 } },
      { vp: { x: 7, y: -7, zoom: 2.75 }, origin: { left: 100, top: 200 }, p: { x: 333, y: 12 } },
    ];
    for (const { vp, origin, p } of cases) {
      const content = screenToContent(p, vp, origin);
      const back = contentToScreen(content, vp, origin);
      expect(back.x).toBeCloseTo(p.x, 6);
      expect(back.y).toBeCloseTo(p.y, 6);
    }
  });

  it('zoomAtPointer preserves the content point under cursor and respects surface origin', () => {
    const vp: Viewport = { x: 120, y: -45, zoom: 0.8 };
    const origin = { left: 80, top: 30 };
    const pointer = { x: 480, y: 230 };
    for (const z of [0.4, 1, 1.6, 3.2]) {
      const next = zoomAtPointer(vp, z, pointer, origin);
      const before = screenToContent(pointer, vp, origin);
      const after = screenToContent(pointer, next, origin);
      expect(after.x).toBeCloseTo(before.x, 6);
      expect(after.y).toBeCloseTo(before.y, 6);
    }
  });

  it('clampZoom, clampViewport, and fitViewTransform handle bounds and degenerate extents', () => {
    expect(clampZoom(5, 0.5, 2)).toBe(2);
    expect(clampZoom(0.1, 0.5, 2)).toBe(0.5);

    const clamped = clampViewport({ x: 500, y: -500, zoom: 9 }, {
      minZoom: 0.5,
      maxZoom: 2,
      translateExtent: { minX: -100, maxX: 100, minY: -100, maxY: 100 },
    });
    expect(clamped).toEqual({ x: 100, y: -100, zoom: 2 });

    const degenerate = clampViewport({ x: 9999, y: -9999, zoom: 1 }, {
      minZoom: 0.1,
      maxZoom: 4,
      translateExtent: { minX: 50, maxX: -50, minY: 20, maxY: -20 },
    });
    expect(degenerate).toEqual({ x: 0, y: 0, zoom: 1 });

    expect(fitViewTransform(
      { x: 0, y: 0, width: 100, height: 100 },
      { width: 0, height: 0 },
      { minZoom: 0.5, maxZoom: 2 },
    )).toEqual({ x: 0, y: 0, zoom: 1 });

    const fitted = fitViewTransform(
      { x: 0, y: 0, width: 100, height: 100 },
      { width: 400, height: 400 },
      { padding: 0, minZoom: 0.1, maxZoom: 4 },
    );
    expect(fitted.zoom).toBeCloseTo(4, 6);
    expect(contentToScreen({ x: 50, y: 50 }, fitted, ORIGIN)).toEqual({ x: 200, y: 200 });
  });

  it('supports controlled ref, imperative zoomTo/panBy/reset, and onBeforeChange cancellation', () => {
    let block = false;
    const controlled = shallowRef<Viewport>({ x: 0, y: 0, zoom: 1 });

    const { result, stop } = runComposable(() =>
      useViewportRoot({
        viewport: controlled,
        minZoom: 0.5,
        maxZoom: 4,
        onBeforeChange: (_vp, details) => {
          if (block)
            details.cancel();
        },
      }));

    result.zoomTo(2);
    expect(controlled.value.zoom).toBe(2);

    result.panBy(40, -20);
    expect(controlled.value).toEqual({ x: 40, y: -20, zoom: 2 });

    result.setViewport({ x: 0, y: 0, zoom: 99 });
    expect(controlled.value.zoom).toBe(4);

    block = true;
    result.zoomTo(1);
    expect(controlled.value.zoom).toBe(4);
    block = false;

    result.reset();
    expect(controlled.value).toEqual({ x: 0, y: 0, zoom: 1 });

    stop();
  });
});
