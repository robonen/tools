import type { UseRangeCalendarReturn } from './useRangeCalendar';
import { useContextFactory } from '@robonen/vue';

export const {
  inject: injectRangeCalendarContext,
  provide: provideRangeCalendarContext,
} = useContextFactory<UseRangeCalendarReturn>('range-calendar');
