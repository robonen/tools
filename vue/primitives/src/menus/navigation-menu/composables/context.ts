import type { UseNavigationMenuReturn } from './useNavigationMenu';
import type { UseNavigationMenuContentReturn } from './useNavigationMenuContent';
import type { UseNavigationMenuItemReturn } from './useNavigationMenuItem';
import { useContextFactory } from '@robonen/vue';

export const COLLECTION_ITEM_ATTR = 'data-primitives-collection-item';
export const LINK_SELECT_EVENT = 'navigationMenu.linkSelect';
export const EVENT_ROOT_CONTENT_DISMISS = 'navigationMenu.rootContentDismiss';

export type NavigationMenuContext = UseNavigationMenuReturn;
export type NavigationMenuItemContext = UseNavigationMenuItemReturn;
export type NavigationMenuContentContext = UseNavigationMenuContentReturn;

export const {
  inject: injectNavigationMenuContext,
  provide: provideNavigationMenuContext,
} = useContextFactory<UseNavigationMenuReturn>('navigation-menu');

export const {
  inject: injectNavigationMenuItemContext,
  provide: provideNavigationMenuItemContext,
} = useContextFactory<UseNavigationMenuItemReturn>('navigation-menu-item');

export const {
  inject: injectNavigationMenuContentContext,
  provide: provideNavigationMenuContentContext,
} = useContextFactory<UseNavigationMenuContentReturn | null>('navigation-menu-content');

/** Aliases kept for existing consumers. */
export const useNavigationMenuContext = injectNavigationMenuContext;
export const useNavigationMenuItemContext = injectNavigationMenuItemContext;
