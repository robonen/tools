import type { UseToolbarReturn } from './useToolbar';
import { useContextFactory } from '@robonen/vue';

export type ToolbarContext = UseToolbarReturn;

export const {
  inject: injectToolbarContext,
  provide: provideToolbarContext,
} = useContextFactory<UseToolbarReturn>('toolbar');

/** Alias kept for existing consumers. */
export const useToolbarContext = injectToolbarContext;
