import type { UseHoverCardReturn } from './useHoverCard';
import { useContextFactory } from '@robonen/vue';

/** What the hover card root shares with its parts: the whole `useHoverCard` result. */
export type HoverCardContext = UseHoverCardReturn;

export const {
  inject: injectHoverCardContext,
  provide: provideHoverCardContext,
} = useContextFactory<HoverCardContext>('hover-card');
