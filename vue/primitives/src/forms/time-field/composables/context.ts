import type { UseTimeFieldReturn } from './useTimeField';
import { useContextFactory } from '@robonen/vue';

export const {
  inject: injectTimeFieldContext,
  provide: provideTimeFieldContext,
} = useContextFactory<UseTimeFieldReturn>('time-field');
