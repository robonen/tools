export { default as SliderAreaRoot } from './components/SliderAreaRoot.vue';
export type { SliderAreaRootProps } from './components/SliderAreaRoot.vue';
export { default as SliderAreaThumb } from './components/SliderAreaThumb.vue';
export type { SliderAreaThumbProps } from './components/SliderAreaThumb.vue';
export { injectSliderAreaContext, provideSliderAreaContext } from './composables/context';
export { useSliderArea } from './composables/useSliderArea';
export type {
  SliderAreaChangeReason,
  SliderAreaKeyAction,
  SliderAreaValue,
  UseSliderAreaOptions,
  UseSliderAreaReturn,
} from './composables/useSliderArea';
