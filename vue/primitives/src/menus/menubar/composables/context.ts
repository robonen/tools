import type { UseMenubarReturn } from './useMenubar';
import type { UseMenubarMenuReturn } from './useMenubarMenu';
import { useContextFactory } from '@robonen/vue';

/**
 * Marker attribute placed on a sub-trigger inside a menubar. Cross-menu arrow
 * navigation checks it so the submenu's open key is not hijacked to switch
 * menubar menus.
 */
export const SUBTRIGGER_ATTR = 'data-primitives-menubar-subtrigger';

export type MenubarContext = UseMenubarReturn;
export type MenubarMenuContext = UseMenubarMenuReturn;

export const {
  inject: injectMenubarContext,
  provide: provideMenubarContext,
} = useContextFactory<UseMenubarReturn>('menubar');

export const {
  inject: injectMenubarMenuContext,
  provide: provideMenubarMenuContext,
} = useContextFactory<UseMenubarMenuReturn>('menubar-menu');
