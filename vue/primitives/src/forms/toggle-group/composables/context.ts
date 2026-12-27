import type { UseToggleGroupReturn } from './useToggleGroup';
import { useContextFactory } from '@robonen/vue';

/** What a toggle group shares with its items: the whole `useToggleGroup` result. */
export type ToggleGroupContext = UseToggleGroupReturn<unknown>;

export const {
  inject: injectToggleGroupContext,
  provide: provideToggleGroupContext,
} = useContextFactory<ToggleGroupContext>('toggle-group');
