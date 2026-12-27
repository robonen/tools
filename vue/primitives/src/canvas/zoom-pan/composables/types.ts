import type { ComputedRef, Ref } from 'vue';
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';
import type { Dimensions, Rect, Viewport, XYPosition } from '../../flow/composables/types';

export type { Dimensions, Rect, Viewport, XYPosition };

/** A surface origin: only `left`/`top` matter for coordinate conversion. */
export interface SurfaceOrigin {
  left: number;
  top: number;
}

/** The live bounding rect of the interaction surface in client (screen) px. */
export interface SurfaceRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** The axis interaction is constrained to. */
export type ZoomPanAxis = 'xy' | 'x' | 'y';

/** Optional per-axis translate clamp applied to viewport `x`/`y` after every write. */
export interface TranslateExtent {
  minX?: number;
  maxX?: number;
  minY?: number;
  maxY?: number;
}

/** Constraints passed to `clampViewport`. */
export interface ViewportConstraints {
  minZoom: number;
  maxZoom: number;
  translateExtent?: TranslateExtent | null;
}

/** Options for `fitViewTransform`. */
export interface FitViewportOptions {
  padding?: number;
  minZoom?: number;
  maxZoom?: number;
}

/** Parameters for the imperative `ViewportApi.fit`. */
export interface FitParams {
  padding?: number;
  minZoom?: number;
  maxZoom?: number;
}

/** Behaviour switches for `useZoomPan`. */
export interface ZoomPanOptions {
  axis?: ZoomPanAxis;
  panOnDrag?: boolean;
  zoomOnScroll?: boolean;
  zoomOnPinch?: boolean;
  panOnScroll?: boolean;
  panOnScrollSpeed?: number;
  zoomOnDoubleClick?: boolean;
  doubleClickZoomFactor?: number;
  zoomActivationKey?: 'Alt' | 'Control' | 'Meta' | 'Shift' | null;
  disabled?: boolean;
  disableKeyboard?: boolean;
  keyboardPanStep?: number;
}

/** Imperative control surface for a zoom-pan viewport. */
export interface ViewportApi {
  getViewport: () => Viewport;
  setViewport: (viewport: Viewport) => void;
  zoomIn: (factor?: number) => void;
  zoomOut: (factor?: number) => void;
  zoomTo: (zoom: number) => void;
  zoomToPoint: (zoom: number, point: XYPosition) => void;
  fit: (bounds?: Rect | null, params?: FitParams) => void;
  center: (point?: XYPosition) => void;
  panBy: (dx: number, dy: number) => void;
  reset: () => void;
  screenToContent: (point: XYPosition) => XYPosition;
  contentToScreen: (point: XYPosition) => XYPosition;
}

/** Root context shared by every zoom-pan part. */
export interface ViewportContext {
  viewport: Ref<Viewport>;
  surfaceRect: Readonly<Ref<SurfaceRect>>;
  setSurfaceRect: (rect: SurfaceRect) => void;
  minZoom: Ref<number>;
  maxZoom: Ref<number>;
  axis: Ref<ZoomPanAxis>;
  translateExtent: Ref<TranslateExtent | null>;
  contentExtent: Ref<Rect | null>;
  fitPadding: Ref<number>;
  interactive: Ref<boolean>;
  measured: Ref<boolean>;
  options: ComputedRef<ZoomPanOptions>;
  isInteracting: Readonly<Ref<boolean>>;
  isPanning: Readonly<Ref<boolean>>;
  isZooming: Readonly<Ref<boolean>>;
  screenToContent: (point: XYPosition) => XYPosition;
  contentToScreen: (point: XYPosition) => XYPosition;
  measureContentRect: (el: HTMLElement) => Rect;
  clampViewport: (viewport: Viewport) => Viewport;
  api: ViewportApi;
  /** Internal: register surface DOM node getter + gesture state refs. */
  bindSurface?: (
    getter: () => HTMLElement | null,
    panning: Readonly<Ref<boolean>>,
    zooming: Readonly<Ref<boolean>>,
  ) => () => void;
  /** Optional accessible label forwarded from `ViewportRoot` to `ViewportSurface`. */
  ariaLabel?: ComputedRef<string | undefined>;
}

export interface ViewportRootProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {
  /** Controlled viewport (`v-model:viewport`). */
  viewport?: Viewport;
  /** Alias controlled viewport (`v-model`). */
  modelValue?: Viewport;
  /** Uncontrolled initial viewport. @default { x: 0, y: 0, zoom: 1 } */
  defaultViewport?: Viewport;
  /** Minimum zoom level. @default 0.5 */
  minZoom?: number;
  /** Maximum zoom level. @default 2 */
  maxZoom?: number;
  /** Axis interaction is constrained to. @default 'xy' */
  axis?: ZoomPanAxis;
  /** Drag the surface to pan. @default true */
  panOnDrag?: boolean;
  /** Wheel scroll zooms toward the pointer. @default true */
  zoomOnScroll?: boolean;
  /** Trackpad pinch (ctrl+wheel) zooms. @default true */
  zoomOnPinch?: boolean;
  /** Wheel scroll pans instead of zooms (pinch still zooms). @default false */
  panOnScroll?: boolean;
  /** Double-click zooms in toward the pointer. @default true */
  zoomOnDoubleClick?: boolean;
  /** Optional per-axis translate clamp; `null` disables it. @default null */
  translateExtent?: TranslateExtent | null;
  /** Optional content bounds (content space) — default `fit` target. @default null */
  contentExtent?: Rect | null;
  /** Fractional fit padding, `0–1`. @default 0.1 */
  fitPadding?: number;
  /** Fit `contentExtent` into view on mount once measured. @default false */
  fitView?: boolean;
  /** Modifier key required for scroll to zoom; `null` disables gate. @default null */
  zoomActivationKey?: 'Alt' | 'Control' | 'Meta' | 'Shift' | null;
  /** Master interactivity switch (lock). @default false */
  disabled?: boolean;
  /** Disable keyboard pan/zoom layer. @default false */
  disableKeyboard?: boolean;
  /** Register an agent bridge descriptor. @default true */
  agent?: boolean;
}
