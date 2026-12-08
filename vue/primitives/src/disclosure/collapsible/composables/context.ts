import type { UseCollapsibleReturn } from './useCollapsible';
import { useContextFactory } from '@robonen/vue';

/** What the collapsible root shares with its parts: the whole `useCollapsible` result. */
export type CollapsibleContext = UseCollapsibleReturn;

export const {
  inject: injectCollapsibleContext,
  provide: provideCollapsibleContext,
} = useContextFactory<CollapsibleContext>('collapsible');
