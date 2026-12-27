export { default as CurveEditorCurve } from './components/CurveEditorCurve.vue';
export type { CurveEditorCurveProps } from './components/CurveEditorCurve.vue';
export { default as CurveEditorGrid } from './components/CurveEditorGrid.vue';
export type { CurveEditorGridProps } from './components/CurveEditorGrid.vue';
export { default as CurveEditorHandle } from './components/CurveEditorHandle.vue';
export type { CurveEditorHandleProps } from './components/CurveEditorHandle.vue';
export { default as CurveEditorPoint } from './components/CurveEditorPoint.vue';
export type { CurveEditorPointProps } from './components/CurveEditorPoint.vue';
export { default as CurveEditorRoot } from './components/CurveEditorRoot.vue';
export type { CurveEditorRootEmits, CurveEditorRootProps } from './components/CurveEditorRoot.vue';
export {
  type CurveEditorContext,
  injectCurveEditorContext,
  provideCurveEditorContext,
  useCurveEditorContext,
} from './composables/context';
export {
  type CurveEditorChangeReason,
  useCurveEditor,
  useCurveEditorCurve,
  type UseCurveEditorCurveOptions,
  useCurveEditorGrid,
  type UseCurveEditorGridOptions,
  useCurveEditorHandle,
  type UseCurveEditorHandleOptions,
  type UseCurveEditorOptions,
  useCurveEditorPoint,
  type UseCurveEditorPointOptions,
  type UseCurveEditorReturn,
} from './composables/useCurveEditor';
export {
  anchorsToPoints,
  buildEvaluator,
  clampAnchorX,
  clampAnchorY,
  type CurveEditorAnchor,
  type CurveEditorChannel,
  type CurveEditorDirection,
  type CurveEditorHandleSide,
  type CurveEditorInterpolation,
  formatAnchorValueText,
  sortAnchors,
} from './composables/utils';
