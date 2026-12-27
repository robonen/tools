import type { UseMenuContentOptions, UseMenuReturn } from '../../menu';
import type { UseMenubarMenuReturn } from './useMenubarMenu';
import { definePart, mergeParts } from '../../../core/parts';
import { useMenuContent } from '../../menu';
import { SUBTRIGGER_ATTR } from './context';

export interface UseMenubarContentOptions extends Omit<UseMenuContentOptions, 'menu'> {
  /** The menubar menu (or submenu) this content belongs to. */
  menu: UseMenubarMenuReturn | UseMenuReturn;
}

/** `--primitives-menubar-*` names for the popper's variables (static: Vue skips the diff). */
const MENUBAR_STYLE = Object.freeze({
  '--primitives-menubar-content-transform-origin': 'var(--popper-transform-origin)',
  '--primitives-menubar-content-available-width': 'var(--popper-available-width)',
  '--primitives-menubar-content-available-height': 'var(--popper-available-height)',
  '--primitives-menubar-trigger-width': 'var(--popper-anchor-width)',
  '--primitives-menubar-trigger-height': 'var(--popper-anchor-height)',
});

function resolveMenubarMenu(menu: UseMenuReturn): UseMenubarMenuReturn | null {
  let top: UseMenuReturn = menu;
  while (top.parent)
    top = top.parent;
  return 'menubar' in top ? (top as UseMenubarMenuReturn) : null;
}

/**
 * The floating list of a menubar menu (or one of its submenus): a
 * `useMenuContent` named by its bar trigger, exposing the
 * `--primitives-menubar-*` CSS variables, switching to the adjacent menubar
 * menu on horizontal arrow keys (RTL-aware, loop-aware, without hijacking
 * submenu triggers), and returning focus to the trigger when the bar closes
 * unless the user clicked or focused outside.
 */
export function useMenubarContent(options: UseMenubarContentOptions) {
  const { menu } = options;
  const isSub = menu.parent !== undefined;
  const menubarMenu = resolveMenubarMenu(menu);
  const rootMenu = isSub ? null : menubarMenu;
  let interactedOutside = false;

  const isAnyEnabledBarTrigger = (target: Node | null) =>
    Boolean(target && menubarMenu?.menubar.roving.entries().some(entry => !entry.disabled && entry.element?.contains(target)));

  const base = useMenuContent({
    ...options,
    menu,
    onEntryFocus: (event) => {
      options.onEntryFocus?.(event);

      if (!event.defaultPrevented && rootMenu && rootMenu.isUsingKeyboard.value && rootMenu.entrySide.value === 'last') {
        rootMenu.entrySide.value = 'first';
        const items = base.roving.entries().filter(entry => !entry.disabled && entry.element).map(entry => entry.element!);
        const last = items.at(-1);

        if (last) {
          event.preventDefault();
          last.focus({ preventScroll: true });
        }
      }
    },
    onPointerDownOutside: (event) => {
      if (rootMenu && isAnyEnabledBarTrigger(event.target as Node | null))
        event.preventDefault();

      options.onPointerDownOutside?.(event);
    },
    onFocusOutside: (event) => {
      if (rootMenu && isAnyEnabledBarTrigger(event.target as Node | null))
        event.preventDefault();

      options.onFocusOutside?.(event);
    },
    onInteractOutside: (event) => {
      if (rootMenu && !event.defaultPrevented && !isAnyEnabledBarTrigger(event.target as Node | null))
        interactedOutside = true;

      options.onInteractOutside?.(event);
    },
    onCloseAutoFocus: (event) => {
      options.onCloseAutoFocus?.(event);

      if (!rootMenu)
        return;

      if (!event.defaultPrevented) {
        if (!interactedOutside && rootMenu.menubar.value.value === undefined)
          rootMenu.triggerElement.value?.focus({ preventScroll: true });

        event.preventDefault();
      }

      interactedOutside = false;
    },
  });

  function onKeydown(event: KeyboardEvent) {
    if (!menubarMenu || event.defaultPrevented)
      return;

    const target = event.target as HTMLElement | null;
    const contentEl = event.currentTarget as HTMLElement | null;

    if (!target || !contentEl || target.closest('[data-primitives-menu-content]') !== contentEl)
      return;

    const dir = menubarMenu.dir.value;
    const nextKey = dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
    const prevKey = dir === 'rtl' ? 'ArrowRight' : 'ArrowLeft';
    const isSubTrigger = Boolean(target.closest(`[${SUBTRIGGER_ATTR}], [aria-haspopup="menu"]`));

    if (event.key === nextKey) {
      if (isSubTrigger)
        return;

      event.preventDefault();
      menu.isUsingKeyboard.value = true;
      menubarMenu.menubar.openAdjacent(menubarMenu.value.value, 1, { reason: 'keyboard', source: 'user', event });
    }
    else if (!isSub && event.key === prevKey) {
      event.preventDefault();
      menu.isUsingKeyboard.value = true;
      menubarMenu.menubar.openAdjacent(menubarMenu.value.value, -1, { reason: 'keyboard', source: 'user', event });
    }
  }

  const content = definePart(() => {
    const extra: Record<string, unknown> = {
      style: MENUBAR_STYLE,
      onKeydown,
    };

    if (rootMenu) {
      extra.id = rootMenu.contentId.value;
      extra['aria-labelledby'] = rootMenu.triggerId.value;
    }

    return mergeParts(base.parts.content.value, extra);
  });

  return {
    ...base,
    parts: { wrapper: base.parts.wrapper, content },
  };
}

export type UseMenubarContentReturn = ReturnType<typeof useMenubarContent>;
