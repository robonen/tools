import type { UseToastReturn } from './useToast';
import type { UseToastProviderReturn } from './useToastProvider';
import { useContextFactory } from '@robonen/vue';

export type ToastProviderContext = UseToastProviderReturn;
export type ToastContext = UseToastReturn;

const ProviderCtx = useContextFactory<UseToastProviderReturn>('toast-provider');
export const provideToastProviderContext = ProviderCtx.provide;
export const injectToastProviderContext = ProviderCtx.inject;
export const useToastProviderContext = ProviderCtx.inject;

const ItemCtx = useContextFactory<UseToastReturn>('toast');
export const provideToastContext = ItemCtx.provide;
export const injectToastContext = ItemCtx.inject;
export const useToastContext = ItemCtx.inject;
