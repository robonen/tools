import type { UseCheckboxReturn } from './useCheckbox';
import type { UseCheckboxGroupReturn } from './useCheckboxGroup';
import { useContextFactory } from '@robonen/vue';

/** What the checkbox root shares with its indicator: the whole `useCheckbox` result. */
export type CheckboxContext = UseCheckboxReturn<unknown>;

/** What a checkbox group shares with its checkboxes: the whole `useCheckboxGroup` result. */
export type CheckboxGroupContext = UseCheckboxGroupReturn<unknown>;

export const {
  inject: injectCheckboxContext,
  provide: provideCheckboxContext,
} = useContextFactory<CheckboxContext>('checkbox');

export const {
  inject: injectCheckboxGroupContext,
  provide: provideCheckboxGroupContext,
  // `| null`: a checkbox injects it with a `null` fallback, outside a group.
} = useContextFactory<CheckboxGroupContext | null>('checkbox-group');
