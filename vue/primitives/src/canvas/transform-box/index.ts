export { default as TransformBoxHandle } from './components/TransformBoxHandle.vue';
export type { TransformBoxHandleProps } from './components/TransformBoxHandle.vue';
export { default as TransformBoxRoot } from './components/TransformBoxRoot.vue';
export type { TransformBoxRootEmits, TransformBoxRootProps } from './components/TransformBoxRoot.vue';
export { default as TransformBoxRotateHandle } from './components/TransformBoxRotateHandle.vue';
export type { TransformBoxRotateHandleProps } from './components/TransformBoxRotateHandle.vue';
export { default as TransformBoxStatus } from './components/TransformBoxStatus.vue';
export type { TransformBoxStatusProps } from './components/TransformBoxStatus.vue';
export {
  injectTransformBoxContext,
  provideTransformBoxContext,
  type TransformBoxContext,
  useTransformBoxContext,
} from './composables/context';
export {
  type TransformBoxChangeReason,
  type TransformBoxDirection,
  type TransformBoxModifiers,
  useTransformBox,
  useTransformBoxHandle,
  type UseTransformBoxHandleOptions,
  type UseTransformBoxOptions,
  type UseTransformBoxReturn,
  useTransformBoxRotateHandle,
  type UseTransformBoxRotateHandleOptions,
  useTransformBoxStatus,
  type UseTransformBoxStatusOptions,
} from './composables/useTransformBox';
export {
  applyAspectRatio,
  boxCenter,
  constrainRect,
  decomposeTransform,
  handleAxes,
  type HandleAxes,
  handleLabel,
  localToWorld,
  moveBox,
  normalizeRotation,
  type Point,
  pointerAngle,
  resizeEdge,
  type ResizeEdgeOptions,
  type ResizeResult,
  resolvePivot,
  rotatePoint,
  rotateVector,
  rotationFromPointer,
  shortestAngleDelta,
  snapRotation,
  type TransformBoxHandlePosition,
  type TransformBoxPivot,
  type TransformBoxValue,
  worldToLocal,
} from './composables/utils';
