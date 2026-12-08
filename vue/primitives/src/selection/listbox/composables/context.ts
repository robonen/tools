import type { UseListboxReturn } from './useListbox';
import type { useListboxGroup } from './useListboxGroup';
import { useContextFactory } from '@robonen/vue';

/** What the listbox root shares with its parts: the whole `useListbox` result. */
export type ListboxContext = UseListboxReturn<unknown>;

export const {
  inject: injectListboxContext,
  provide: provideListboxContext,
} = useContextFactory<ListboxContext>('listbox');

/** What an option shares with its indicator. */
export interface ListboxOptionContext {
  selected: Readonly<{ value: boolean }>;
}

export const {
  inject: injectListboxOptionContext,
  provide: provideListboxOptionContext,
} = useContextFactory<ListboxOptionContext>('listbox-option');

/** What a group shares with its label: the group's parts. */
export const {
  inject: injectListboxGroupContext,
  provide: provideListboxGroupContext,
} = useContextFactory<ReturnType<typeof useListboxGroup>>('listbox-group');
