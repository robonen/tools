import type { Ref } from 'vue';
import type { Dimensions, Rect, Viewport, ViewportContext, XYPosition } from '../../zoom-pan';
import { useContextFactory } from '@robonen/vue';

export interface CanvasStageApi {
  getViewport: () => Viewport;
  setViewport: (viewport: Viewport) => void;
  zoomIn: (factor?: number) => void;
  zoomOut: (factor?: number) => void;
  zoomTo: (zoom: number) => void;
  fitView: () => void;
  zoomToActual: () => void;
  fitFill: () => void;
  center: (point?: XYPosition) => void;
  reset: () => void;
}

export interface CanvasStageContext {
  api: CanvasStageApi;
  viewport: Ref<Viewport>;
  viewportContext: ViewportContext;
  contentSize: Ref<Dimensions>;
  contentExtent: Ref<Rect>;
  measured: Ref<boolean>;
  autoMeasure: Ref<boolean>;
  setMeasuredContentSize: (size: Dimensions) => void;
  bindPane?: (getter: () => HTMLElement | null) => () => void;
}

export const {
  inject: injectCanvasStageContext,
  provide: provideCanvasStageContext,
} = useContextFactory<CanvasStageContext>('canvas-stage');

export const useCanvasStageContext = injectCanvasStageContext;
