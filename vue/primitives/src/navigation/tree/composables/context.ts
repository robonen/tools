import type { UseTreeReturn } from './useTree';
import { useContextFactory } from '@robonen/vue';

export type TreeSelectionBehavior = 'toggle' | 'replace';
export type TreeContext<T = unknown> = UseTreeReturn<T>;

export const TreeCtx = useContextFactory<UseTreeReturn<unknown>>('tree');

export const provideTreeContext = TreeCtx.provide;
export const injectTreeContext = TreeCtx.inject;
export const useTreeContext = TreeCtx.inject;
