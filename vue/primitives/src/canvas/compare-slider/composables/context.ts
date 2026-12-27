import type { UseCompareSliderReturn } from './useCompareSlider';
import { useContextFactory } from '@robonen/vue';

export type CompareSliderContext = UseCompareSliderReturn;

export const {
  inject: injectCompareSliderContext,
  provide: provideCompareSliderContext,
} = useContextFactory<CompareSliderContext>('compare-slider');

export const useCompareSliderContext = injectCompareSliderContext;
