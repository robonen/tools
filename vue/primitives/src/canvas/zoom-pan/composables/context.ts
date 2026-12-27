import type { ViewportContext } from './types';
import { useContextFactory } from '@robonen/vue';

export const {
  inject: injectViewportContext,
  provide: provideViewportContext,
} = useContextFactory<ViewportContext>('viewport');

export const useViewportContext = injectViewportContext;
