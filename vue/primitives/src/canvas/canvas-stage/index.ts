export { default as CanvasStageContent } from './components/CanvasStageContent.vue';
export type { CanvasStageContentProps } from './components/CanvasStageContent.vue';
export { default as CanvasStagePane } from './components/CanvasStagePane.vue';
export type { CanvasStagePaneEmits, CanvasStagePaneProps } from './components/CanvasStagePane.vue';
export { default as CanvasStageRoot } from './components/CanvasStageRoot.vue';
export type { CanvasStageRootEmits, CanvasStageRootProps } from './components/CanvasStageRoot.vue';
export { default as CanvasStageZoomIndicator } from './components/CanvasStageZoomIndicator.vue';
export type { CanvasStageZoomIndicatorProps } from './components/CanvasStageZoomIndicator.vue';
export {
  type CanvasStageApi,
  type CanvasStageContext,
  injectCanvasStageContext,
  provideCanvasStageContext,
  useCanvasStageContext,
} from './composables/context';
export {
  type CanvasStageAction,
  useCanvasStage,
  useCanvasStageContent,
  type UseCanvasStageContentOptions,
  type UseCanvasStageOptions,
  useCanvasStagePane,
  type UseCanvasStagePaneOptions,
  type UseCanvasStageReturn,
  useCanvasStageZoomIndicator,
  type UseCanvasStageZoomIndicatorOptions,
} from './composables/useCanvasStage';
