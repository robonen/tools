import type { UseSliderAreaReturn } from './useSliderArea';
import { useContextFactory } from '@robonen/vue';

export const {
  inject: injectSliderAreaContext,
  provide: provideSliderAreaContext,
} = useContextFactory<UseSliderAreaReturn>('slider-area');
