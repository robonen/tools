export { default as CompareSliderAfter } from './components/CompareSliderAfter.vue';
export type { CompareSliderAfterProps } from './components/CompareSliderAfter.vue';
export { default as CompareSliderBefore } from './components/CompareSliderBefore.vue';
export type { CompareSliderBeforeProps } from './components/CompareSliderBefore.vue';
export { default as CompareSliderDivider } from './components/CompareSliderDivider.vue';
export type { CompareSliderDividerProps } from './components/CompareSliderDivider.vue';
export { default as CompareSliderHandle } from './components/CompareSliderHandle.vue';
export type { CompareSliderHandleProps } from './components/CompareSliderHandle.vue';
export { default as CompareSliderRoot } from './components/CompareSliderRoot.vue';
export type { CompareSliderRootEmits, CompareSliderRootProps } from './components/CompareSliderRoot.vue';
export {
  type CompareSliderContext,
  injectCompareSliderContext,
  provideCompareSliderContext,
  useCompareSliderContext,
} from './composables/context';
export {
  type CompareSliderAction,
  type CompareSliderChangeReason,
  type CompareSliderDirection,
  type CompareSliderOrientation,
  type CompareSliderValueText,
  useCompareSlider,
  useCompareSliderAfter,
  useCompareSliderBefore,
  useCompareSliderDivider,
  useCompareSliderHandle,
  type UseCompareSliderHandleOptions,
  type UseCompareSliderLayerOptions,
  type UseCompareSliderOptions,
  type UseCompareSliderReturn,
} from './composables/useCompareSlider';
