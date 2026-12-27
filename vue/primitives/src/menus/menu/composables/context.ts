import type { Ref } from 'vue';
import type { CheckedState } from './constants';
import type { UseMenuReturn } from './useMenu';
import type { UseMenuContentReturn } from './useMenuContent';
import type { UseMenuGroupReturn } from './useMenuGroup';
import type { MenuRadioGroupMembership } from './useMenuRadioGroup';
import { useContextFactory } from '@robonen/vue';

/** What a menu (`MenuRoot` or `MenuSub`) shares with its parts: the whole `useMenu` result. */
export type MenuContext = UseMenuReturn;
/** What a menu's content shares with its items: the whole `useMenuContent` result. */
export type MenuContentContext = UseMenuContentReturn;
/** What a radio group shares with its items. */
export type MenuRadioGroupContext = MenuRadioGroupMembership;
/** What a checkbox or radio item shares with its indicator. */
export interface MenuItemIndicatorContext {
  checked: Readonly<Ref<CheckedState>>;
}
/** What a group (or radio group) shares with its label. */
export type MenuGroupContext = Pick<UseMenuGroupReturn, 'labelId' | 'parts'>;

export const { inject: injectMenuContext, provide: provideMenuContext } = useContextFactory<MenuContext>('menu');
export const { inject: injectMenuContentContext, provide: provideMenuContentContext } = useContextFactory<MenuContentContext>('menu-content');
export const { inject: injectMenuRadioGroupContext, provide: provideMenuRadioGroupContext } = useContextFactory<MenuRadioGroupContext>('menu-radio-group');
export const { inject: injectMenuItemIndicatorContext, provide: provideMenuItemIndicatorContext } = useContextFactory<MenuItemIndicatorContext>('menu-item-indicator');
export const { inject: injectMenuGroupContext, provide: provideMenuGroupContext } = useContextFactory<MenuGroupContext | null>('menu-group');
