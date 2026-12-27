import type { UseAngleDialReturn } from './useAngleDial';
import { useContextFactory } from '@robonen/vue';

export type AngleDialContext = UseAngleDialReturn;

export const {
  inject: injectAngleDialContext,
  provide: provideAngleDialContext,
} = useContextFactory<AngleDialContext>('angle-dial');

export const useAngleDialContext = injectAngleDialContext;
