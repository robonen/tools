import type {
  Dimensions,
  FitViewportOptions,
  Rect,
  SurfaceOrigin,
  Viewport,
  ViewportConstraints,
  XYPosition,
} from './types';
import { clamp } from '@robonen/stdlib';
import { clampZoom, wheelToZoomFactor } from '../../flow/composables/utils';

export { clamp, clampZoom, wheelToZoomFactor };

/** Convert a screen (client) point to content space. */
export function screenToContent(point: XYPosition, vp: Viewport, surfaceRect: SurfaceOrigin): XYPosition {
  return {
    x: (point.x - surfaceRect.left - vp.x) / vp.zoom,
    y: (point.y - surfaceRect.top - vp.y) / vp.zoom,
  };
}

/** Convert a content-space point to a screen (client) point. */
export function contentToScreen(point: XYPosition, vp: Viewport, surfaceRect: SurfaceOrigin): XYPosition {
  return {
    x: point.x * vp.zoom + vp.x + surfaceRect.left,
    y: point.y * vp.zoom + vp.y + surfaceRect.top,
  };
}

/** New viewport keeping the content point under `pointer` fixed while changing zoom. */
export function zoomAtPointer(
  vp: Viewport,
  nextZoom: number,
  pointer: XYPosition,
  surfaceRect: SurfaceOrigin = { left: 0, top: 0 },
): Viewport {
  const px = pointer.x - surfaceRect.left;
  const py = pointer.y - surfaceRect.top;
  const ratio = nextZoom / vp.zoom;
  return {
    zoom: nextZoom,
    x: px - (px - vp.x) * ratio,
    y: py - (py - vp.y) * ratio,
  };
}

function clampTranslateAxis(value: number, min: number | undefined, max: number | undefined): number {
  if (min === undefined && max === undefined)
    return value;
  if (min !== undefined && max !== undefined) {
    if (min > max)
      return (min + max) / 2;
    return clamp(value, min, max);
  }
  if (min !== undefined)
    return Math.max(value, min);
  return Math.min(value, max!);
}

/** Clamp a candidate viewport against zoom bounds and optional translate extent. */
export function clampViewport(vp: Viewport, constraints: ViewportConstraints): Viewport {
  const zoom = clampZoom(vp.zoom, constraints.minZoom, constraints.maxZoom);
  const extent = constraints.translateExtent;
  if (!extent)
    return { zoom, x: vp.x, y: vp.y };
  return {
    zoom,
    x: clampTranslateAxis(vp.x, extent.minX, extent.maxX),
    y: clampTranslateAxis(vp.y, extent.minY, extent.maxY),
  };
}

/** Viewport that fits `contentBounds` inside `surface`, centred, with `padding`. */
export function fitViewTransform(
  contentBounds: Rect,
  surface: Dimensions,
  opts: FitViewportOptions = {},
): Viewport {
  const padding = opts.padding ?? 0.1;
  const minZoom = opts.minZoom ?? 0;
  const maxZoom = opts.maxZoom ?? Infinity;
  const { width: cw, height: ch } = surface;

  if (cw === 0 || ch === 0 || contentBounds.width === 0 || contentBounds.height === 0)
    return { x: 0, y: 0, zoom: clamp(1, minZoom, maxZoom) };

  const bw = contentBounds.width;
  const bh = contentBounds.height;

  const zoom = clamp(Math.min(cw / bw, ch / bh) * (1 - padding), minZoom, maxZoom);
  const centerX = contentBounds.x + contentBounds.width / 2;
  const centerY = contentBounds.y + contentBounds.height / 2;

  return {
    zoom,
    x: cw / 2 - centerX * zoom,
    y: ch / 2 - centerY * zoom,
  };
}

/** Measure a DOM element's rect back into content space (dividing out zoom). */
export function measureContentRect(el: HTMLElement, vp: Viewport, surfaceRect: SurfaceOrigin): Rect {
  const rect = el.getBoundingClientRect();
  const topLeft = screenToContent({ x: rect.left, y: rect.top }, vp, surfaceRect);
  return {
    x: topLeft.x,
    y: topLeft.y,
    width: rect.width / vp.zoom,
    height: rect.height / vp.zoom,
  };
}
