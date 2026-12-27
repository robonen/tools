import type { UseDropdownMenuReturn } from './useDropdownMenu';
import { useContextFactory } from '@robonen/vue';

export type DropdownMenuContext = UseDropdownMenuReturn;

export const {
  provide: provideDropdownMenuContext,
  inject: injectDropdownMenuContext,
} = useContextFactory<DropdownMenuContext>('DropdownMenu');
