import type { UseHistogramReturn } from './useHistogram';
import { useContextFactory } from '@robonen/vue';

export type HistogramContext = UseHistogramReturn;

export const {
  inject: injectHistogramContext,
  provide: provideHistogramContext,
} = useContextFactory<HistogramContext>('histogram');

export const useHistogramContext = injectHistogramContext;
