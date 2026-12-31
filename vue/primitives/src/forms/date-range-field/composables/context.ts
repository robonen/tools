import type { UseDateRangeFieldReturn } from './useDateRangeField';
import { useContextFactory } from '@robonen/vue';

export const {
  inject: injectDateRangeFieldContext,
  provide: provideDateRangeFieldContext,
} = useContextFactory<UseDateRangeFieldReturn>('date-range-field');
