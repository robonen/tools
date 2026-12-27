export { default as WaveformBars } from './components/WaveformBars.vue';
export type { WaveformBarsProps } from './components/WaveformBars.vue';
export { default as WaveformCursor } from './components/WaveformCursor.vue';
export type { WaveformCursorProps } from './components/WaveformCursor.vue';
export { default as WaveformEmpty } from './components/WaveformEmpty.vue';
export type { WaveformEmptyProps } from './components/WaveformEmpty.vue';
export { default as WaveformPath } from './components/WaveformPath.vue';
export type { WaveformPathProps } from './components/WaveformPath.vue';
export { default as WaveformRegion } from './components/WaveformRegion.vue';
export type { WaveformRegionProps } from './components/WaveformRegion.vue';
export { default as WaveformRegionHandle } from './components/WaveformRegionHandle.vue';
export type { WaveformRegionHandleProps } from './components/WaveformRegionHandle.vue';
export { default as WaveformRoot } from './components/WaveformRoot.vue';
export type { WaveformRootEmits, WaveformRootProps } from './components/WaveformRoot.vue';
export { default as WaveformSelectionPreview } from './components/WaveformSelectionPreview.vue';
export type { WaveformSelectionPreviewProps } from './components/WaveformSelectionPreview.vue';
export {
  injectWaveformContext,
  injectWaveformRegionContext,
  provideWaveformContext,
  provideWaveformRegionContext,
  type WaveformContext,
  type WaveformRegionContext,
  useWaveformContext,
  useWaveformRegionContext,
} from './composables/context';
export {
  formatWaveformBarStyle,
  useWaveform,
  useWaveformBars,
  type UseWaveformBarsOptions,
  useWaveformCursor,
  type UseWaveformCursorOptions,
  useWaveformEmpty,
  type UseWaveformEmptyOptions,
  type UseWaveformOptions,
  useWaveformPath,
  type UseWaveformPathOptions,
  useWaveformRegion,
  useWaveformRegionHandle,
  type UseWaveformRegionHandleOptions,
  type UseWaveformRegionOptions,
  type UseWaveformReturn,
  useWaveformSelectionPreview,
  type UseWaveformSelectionPreviewOptions,
  type WaveformChangeReason,
} from './composables/useWaveform';
export {
  buildBars,
  buildPathPoints,
  countBars,
  resamplePeaks,
  type WaveformBar,
  type WaveformDirection,
  type WaveformMode,
  type WaveformPeaksRange,
  type WaveformProjection,
  type WaveformRegionData,
  type WaveformRegionEdge,
  type WaveformTimeFormatter,
} from './composables/utils';
