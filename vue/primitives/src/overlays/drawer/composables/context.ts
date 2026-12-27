import type { UseDrawerReturn } from './useDrawer';
import { useContextFactory } from '@robonen/vue';

/** What the drawer root shares with its parts: the whole `useDrawer` result (also given as the dialog context). */
export type DrawerContext = UseDrawerReturn;

export const {
  inject: injectDrawerContext,
  provide: provideDrawerContext,
} = useContextFactory<DrawerContext>('drawer');
