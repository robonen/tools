import type { UseDateRangePickerReturn } from './useDateRangePicker';
import { useContextFactory } from '@robonen/vue';

export const {
  inject: injectDateRangePickerContext,
  provide: provideDateRangePickerContext,
} = useContextFactory<UseDateRangePickerReturn>('date-range-picker');
