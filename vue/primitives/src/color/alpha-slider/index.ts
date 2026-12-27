export {
  default as AlphaSliderRoot,
  type AlphaSliderRootEmits,
  type AlphaSliderRootProps,
} from './components/AlphaSliderRoot.vue';
export {
  default as AlphaSliderThumb,
  type AlphaSliderThumbProps,
} from './components/AlphaSliderThumb.vue';
export {
  type AlphaSliderContext,
  injectAlphaSliderContext,
  provideAlphaSliderContext,
  useAlphaSliderContext,
} from './composables/context';
export {
  type AlphaSliderAction,
  type AlphaSliderDirection,
  type AlphaSliderOrientation,
  useAlphaSlider,
  type UseAlphaSliderOptions,
  type UseAlphaSliderReturn,
  useAlphaSliderThumb,
  type UseAlphaSliderThumbOptions,
  type UseAlphaSliderThumbReturn,
} from './composables/useAlphaSlider';
