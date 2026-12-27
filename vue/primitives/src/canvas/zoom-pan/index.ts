export { default as ViewportContent } from './components/ViewportContent.vue';
export type { ViewportContentProps } from './components/ViewportContent.vue';
export { default as ViewportRoot } from './components/ViewportRoot.vue';
export type { ViewportRootEmits } from './components/ViewportRoot.vue';
export { default as ViewportSurface } from './components/ViewportSurface.vue';
export type { ViewportSurfaceProps } from './components/ViewportSurface.vue';
export {
  injectViewportContext,
  provideViewportContext,
  useViewportContext,
} from './composables/context';
export type {
  Dimensions,
  FitParams,
  FitViewportOptions,
  Rect,
  SurfaceOrigin,
  SurfaceRect,
  TranslateExtent,
  Viewport,
  ViewportApi,
  ViewportConstraints,
  ViewportContext,
  ViewportRootProps,
  XYPosition,
  ZoomPanAxis,
  ZoomPanOptions,
} from './composables/types';
export { useInteractionState } from './composables/useInteractionState';
export {
  useViewportContent,
  type UseViewportContentOptions,
  useViewportRoot,
  type UseViewportRootOptions,
  type UseViewportRootReturn,
  useViewportSurface,
  type UseViewportSurfaceOptions,
  type ViewportChangeReason,
} from './composables/useViewport';
export { useViewportApi as useZoomPanViewportApi } from './composables/useViewportApi';
export { type UseZoomPanReturn, useZoomPan } from './composables/useZoomPan';
export {
  clampViewport,
  clampZoom,
  contentToScreen,
  fitViewTransform as fitViewportTransform,
  measureContentRect,
  screenToContent,
  wheelToZoomFactor,
  zoomAtPointer as zoomViewportAtPointer,
} from './composables/utils';
