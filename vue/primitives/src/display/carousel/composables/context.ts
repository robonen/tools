import type { UseCarouselReturn } from './useCarousel';
import { useContextFactory } from '@robonen/vue';

export const {
  inject: injectCarouselContext,
  provide: provideCarouselContext,
} = useContextFactory<UseCarouselReturn>('carousel');
