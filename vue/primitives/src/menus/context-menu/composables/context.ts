import type { UseContextMenuReturn } from './useContextMenu';
import { useContextFactory } from '@robonen/vue';

export type ContextMenuContext = UseContextMenuReturn;

export const {
  provide: provideContextMenuContext,
  inject: injectContextMenuContext,
} = useContextFactory<ContextMenuContext>('ContextMenu');
