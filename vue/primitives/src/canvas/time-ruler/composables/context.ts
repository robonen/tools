import type { UseTimeRulerReturn } from './useTimeRuler';
import { useContextFactory } from '@robonen/vue';

export type TimeRulerContext = UseTimeRulerReturn;

const ctx = useContextFactory<TimeRulerContext>('TimeRulerContext');

export const provideTimeRulerContext = ctx.provide;
export const injectTimeRulerContext = ctx.inject;
export const useTimeRulerContext = ctx.inject;
