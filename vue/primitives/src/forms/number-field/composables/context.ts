import type { UseNumberFieldReturn } from './useNumberField';
import { useContextFactory } from '@robonen/vue';

/** What a number field shares with its input and stepper buttons: the whole `useNumberField` result. */
export type NumberFieldContext = UseNumberFieldReturn;

export const {
  inject: injectNumberFieldContext,
  provide: provideNumberFieldContext,
} = useContextFactory<NumberFieldContext>('number-field');
