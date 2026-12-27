import type { UsePopperReturn } from './usePopper';
import type { UsePopperContentReturn } from './usePopperContent';
import { useContextFactory } from '@robonen/vue';

/** What the popper root shares: the `usePopper` result. */
export type PopperContext = UsePopperReturn;
/** What the popper content shares with its arrow: the `usePopperContent` result. */
export type PopperContentContext = UsePopperContentReturn;

export const {
  inject: injectPopperContext,
  provide: providePopperContext,
} = useContextFactory<PopperContext>('popper');

export const {
  inject: injectPopperContentContext,
  provide: providePopperContentContext,
} = useContextFactory<PopperContentContext>('popper-content');
