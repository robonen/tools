export { default as HistogramBars } from './components/HistogramBars.vue';
export type { HistogramBarsProps } from './components/HistogramBars.vue';
export { default as HistogramRoot } from './components/HistogramRoot.vue';
export type { HistogramRootProps } from './components/HistogramRoot.vue';
export {
  type HistogramContext,
  injectHistogramContext,
  provideHistogramContext,
  useHistogramContext,
} from './composables/context';
export {
  type HistogramBarSeriesRow,
  useHistogram,
  useHistogramBars,
  type UseHistogramBarsOptions,
  type UseHistogramBarsReturn,
  type UseHistogramOptions,
  type UseHistogramReturn,
} from './composables/useHistogram';
export {
  getChannelBins,
  HISTOGRAM_CHANNEL_COLORS,
  histogramMax,
  isSingleChannelData,
  projectBarHeight,
  projectBars,
} from './composables/utils';
export type {
  HistogramBarChannel,
  HistogramChannel,
  HistogramData,
  HistogramScaleType,
} from './composables/utils';
