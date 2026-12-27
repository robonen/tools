import type { Ref } from 'vue';
import type { UseCalendarReturn } from './useCalendar';
import { useContextFactory } from '@robonen/vue';

export type CalendarRootContext = UseCalendarReturn;

const RootCtx = useContextFactory<UseCalendarReturn>('calendar');
export const provideCalendarContext = RootCtx.provide;
export const injectCalendarContext = RootCtx.inject;
export const provideCalendarRootContext = RootCtx.provide;
export const useCalendarRootContext = RootCtx.inject;

export interface CalendarGridContext {
  /** The month this `<table>` renders. */
  month: Ref<Date>;
}

const GridCtx = useContextFactory<CalendarGridContext | null>('calendar-grid');
export const provideCalendarGridContext = GridCtx.provide;
export const injectCalendarGridContext = GridCtx.inject;
export const useCalendarGridContext = () => GridCtx.inject()!;
