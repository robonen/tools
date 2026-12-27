import type { UseScrollAreaReturn } from './useScrollArea';
import type { UseScrollAreaScrollbarReturn } from './useScrollAreaParts';
import { useContextFactory } from '@robonen/vue';

export type ScrollAreaRootContext = UseScrollAreaReturn;
export type ScrollAreaScrollbarContext = UseScrollAreaScrollbarReturn;

const RootCtx = useContextFactory<UseScrollAreaReturn>('scroll-area');
export const provideScrollAreaContext = RootCtx.provide;
export const injectScrollAreaContext = RootCtx.inject;
export const provideScrollAreaRootContext = RootCtx.provide;
export const useScrollAreaRootContext = RootCtx.inject;

const ScrollbarCtx = useContextFactory<UseScrollAreaScrollbarReturn>('scroll-area-scrollbar');
export const provideScrollAreaScrollbarContext = ScrollbarCtx.provide;
export const injectScrollAreaScrollbarContext = ScrollbarCtx.inject;
export const useScrollAreaScrollbarContext = ScrollbarCtx.inject;
