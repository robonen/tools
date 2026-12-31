import type { UseTimeRangeFieldReturn } from './useTimeRangeField';
import { useContextFactory } from '@robonen/vue';

export const {
  inject: injectTimeRangeFieldContext,
  provide: provideTimeRangeFieldContext,
} = useContextFactory<UseTimeRangeFieldReturn>('time-range-field');
