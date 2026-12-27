export { default as SliderRoot } from './components/SliderRoot.vue';
export type { SliderRootProps } from './components/SliderRoot.vue';
export { default as SliderTrack } from './components/SliderTrack.vue';
export type { SliderTrackProps } from './components/SliderTrack.vue';
export { default as SliderRange } from './components/SliderRange.vue';
export type { SliderRangeProps } from './components/SliderRange.vue';
export { default as SliderThumb } from './components/SliderThumb.vue';
export type { SliderThumbProps } from './components/SliderThumb.vue';
export { injectSliderContext, provideSliderContext, type SliderContext } from './composables/context';
export {
  type SliderAction,
  type SliderChangeReason,
  type SliderDirection,
  type SliderOrientation,
  type SliderThumbAlignment,
  type SliderThumbEntry,
  type SliderValueText,
  useSlider,
  type UseSliderOptions,
  type UseSliderReturn,
} from './composables/useSlider';
export { type SliderMembership, useSliderThumb, type UseSliderThumbOptions, type UseSliderThumbReturn } from './composables/useSliderThumb';
