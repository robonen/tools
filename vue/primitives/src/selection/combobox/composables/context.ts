import type { UseComboboxReturn } from './useCombobox';
import type { UseComboboxContentReturn } from './useComboboxContent';
import type { ComboboxItemIndicatorTarget, UseComboboxGroupReturn } from './useComboboxItem';
import { useContextFactory } from '@robonen/vue';

export type ComboboxContext = UseComboboxReturn<unknown>;
export type ComboboxRootContext = ComboboxContext;
export type ComboboxContentContext = UseComboboxContentReturn;
export type ComboboxGroupContext = UseComboboxGroupReturn;
export type ComboboxItemContext = ComboboxItemIndicatorTarget;

export interface ComboboxVirtualRowContext {
  posinset: () => number;
  setsize: () => number;
}

export const {
  inject: injectComboboxContext,
  provide: provideComboboxContext,
} = useContextFactory<ComboboxContext>('combobox');

export const {
  inject: injectComboboxContentContext,
  provide: provideComboboxContentContext,
} = useContextFactory<ComboboxContentContext>('combobox-content');

export const {
  inject: injectComboboxGroupContext,
  provide: provideComboboxGroupContext,
} = useContextFactory<ComboboxGroupContext>('combobox-group');

export const {
  inject: injectComboboxItemContext,
  provide: provideComboboxItemContext,
} = useContextFactory<ComboboxItemContext>('combobox-item');

export const {
  inject: injectComboboxVirtualRowContext,
  provide: provideComboboxVirtualRowContext,
} = useContextFactory<ComboboxVirtualRowContext>('combobox-virtual-row');

export const provideComboboxRootContext = provideComboboxContext;
export const useComboboxRootContext = injectComboboxContext;
export const useComboboxContentContext = injectComboboxContentContext;
export const useComboboxGroupContext = injectComboboxGroupContext;
export const useComboboxItemContext = injectComboboxItemContext;
