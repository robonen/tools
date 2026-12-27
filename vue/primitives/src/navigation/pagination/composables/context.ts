import type { UsePaginationReturn } from './usePagination';
import { useContextFactory } from '@robonen/vue';

export type PaginationContext = UsePaginationReturn;

export const PaginationCtx = useContextFactory<UsePaginationReturn>('pagination');

export const providePaginationContext = PaginationCtx.provide;
export const injectPaginationContext = PaginationCtx.inject;
