import type { UseSelectReturn } from './useSelect';
import type { UseSelectContentReturn } from './useSelectContent';
import type { SelectItemIndicatorTarget, SelectItemTextTarget, UseSelectGroupReturn } from './useSelectItem';
import { useContextFactory } from '@robonen/vue';

export type SelectContext = UseSelectReturn<unknown>;
export type SelectContentContext = UseSelectContentReturn<unknown>;
export type SelectGroupContext = UseSelectGroupReturn;
export type SelectItemContext = SelectItemTextTarget & SelectItemIndicatorTarget;

export const {
  inject: injectSelectContext,
  provide: provideSelectContext,
} = useContextFactory<SelectContext>('select');

export const {
  inject: injectSelectContentContext,
  provide: provideSelectContentContext,
} = useContextFactory<SelectContentContext>('select-content');

export const {
  inject: injectSelectGroupContext,
  provide: provideSelectGroupContext,
} = useContextFactory<SelectGroupContext>('select-group');

export const {
  inject: injectSelectItemContext,
  provide: provideSelectItemContext,
} = useContextFactory<SelectItemContext>('select-item');

export const useSelectRootContext = injectSelectContext;
export const useSelectContentContext = injectSelectContentContext;
export const useSelectGroupContext = injectSelectGroupContext;
export const useSelectItemContext = injectSelectItemContext;
