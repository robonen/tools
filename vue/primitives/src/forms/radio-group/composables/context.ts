import type { UseRadioReturn } from './useRadio';
import type { UseRadioGroupReturn } from './useRadioGroup';
import { useContextFactory } from '@robonen/vue';

/** What a radio shares with its indicator: the whole `useRadio` result. */
export type RadioContext = UseRadioReturn;

/** What a radio group shares with its radios: the whole `useRadioGroup` result. */
export type RadioGroupContext = UseRadioGroupReturn<unknown>;

export const {
  inject: injectRadioContext,
  provide: provideRadioContext,
} = useContextFactory<RadioContext>('radio');

export const {
  inject: injectRadioGroupContext,
  provide: provideRadioGroupContext,
} = useContextFactory<RadioGroupContext>('radio-group');
