import type { UseSliderReturn } from './useSlider';
import { useContextFactory } from '@robonen/vue';

/** What a slider shares with its track, range and thumbs: the whole `useSlider` result. */
export type SliderContext = UseSliderReturn;

export const {
  inject: injectSliderContext,
  provide: provideSliderContext,
} = useContextFactory<SliderContext>('slider');
