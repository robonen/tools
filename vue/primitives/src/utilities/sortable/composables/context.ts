import type { UseSortableReturn } from './useSortable';
import { useContextFactory } from '@robonen/vue';

export const {
  inject: injectSortableContext,
  provide: provideSortableContext,
} = useContextFactory<UseSortableReturn>('sortable');
