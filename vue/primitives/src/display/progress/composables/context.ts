import type { UseProgressReturn } from './useProgress';
import { useContextFactory } from '@robonen/vue';

export type ProgressState = 'indeterminate' | 'loading' | 'complete';

export type ProgressContext = UseProgressReturn;

const ProgressCtx = useContextFactory<UseProgressReturn>('progress');

export const provideProgressContext = ProgressCtx.provide;
export const injectProgressContext = ProgressCtx.inject;
export const useProgressContext = ProgressCtx.inject;
