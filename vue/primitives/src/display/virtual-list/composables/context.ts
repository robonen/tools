import type { UseVirtualListPrimitiveReturn } from './useVirtualList';
import { useContextFactory } from '@robonen/vue';

export const {
  inject: injectVirtualListContext,
  provide: provideVirtualListContext,
} = useContextFactory<UseVirtualListPrimitiveReturn>('virtual-list');
