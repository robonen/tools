export { default as GradientEditorAngle } from './components/GradientEditorAngle.vue';
export type { GradientEditorAngleProps } from './components/GradientEditorAngle.vue';
export { default as GradientEditorColorEditor } from './components/GradientEditorColorEditor.vue';
export type { GradientEditorColorEditorProps } from './components/GradientEditorColorEditor.vue';
export { default as GradientEditorRoot } from './components/GradientEditorRoot.vue';
export type { GradientEditorRootEmits, GradientEditorRootProps } from './components/GradientEditorRoot.vue';
export { default as GradientEditorStop } from './components/GradientEditorStop.vue';
export type { GradientEditorStopProps } from './components/GradientEditorStop.vue';
export { default as GradientEditorStops } from './components/GradientEditorStops.vue';
export type { GradientEditorStopsProps } from './components/GradientEditorStops.vue';
export { default as GradientEditorTrack } from './components/GradientEditorTrack.vue';
export type { GradientEditorTrackProps } from './components/GradientEditorTrack.vue';
export {
  type GradientEditorContext,
  injectGradientEditorContext,
  provideGradientEditorContext,
  useGradientEditorContext,
} from './composables/context';
export {
  type GradientEditorChangeReason,
  useGradientEditor,
  type UseGradientEditorOptions,
  type UseGradientEditorReturn,
  useGradientEditorStop,
  type UseGradientEditorStopOptions,
  useGradientEditorStops,
  type UseGradientEditorStopsOptions,
  useGradientEditorTrack,
  type UseGradientEditorTrackOptions,
} from './composables/useGradientEditor';
export {
  buildCssGradient,
  defaultStopValueText,
  type GradientEditorDirection,
  type GradientEditorValueText,
  type GradientStop,
  type GradientStopEntry,
  type GradientStopPatch,
  type GradientType,
  interpolateColorAt,
  neighboursAt,
  sortStops,
} from './composables/utils';
