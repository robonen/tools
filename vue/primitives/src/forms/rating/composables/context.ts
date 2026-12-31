import type { UseRatingReturn } from './useRating';
import { useContextFactory } from '@robonen/vue';

export const {
  inject: injectRatingContext,
  provide: provideRatingContext,
} = useContextFactory<UseRatingReturn>('rating');
