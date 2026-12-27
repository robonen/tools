import type { UseMenuContentOptions, UseMenuReturn } from '../../menu';
import type { UseDropdownMenuReturn } from './useDropdownMenu';
import { definePart, mergeParts } from '../../../core/parts';
import { useMenuContent } from '../../menu';

export interface UseDropdownMenuContentOptions extends Omit<UseMenuContentOptions, 'menu'> {
  /** The dropdown menu (or submenu) this content belongs to. */
  menu: UseDropdownMenuReturn | UseMenuReturn;
}

/** `--primitives-dropdown-menu-*` names for the popper's variables (static: Vue skips the diff). */
const DROPDOWN_MENU_STYLE = Object.freeze({
  '--primitives-dropdown-menu-content-transform-origin': 'var(--popper-transform-origin)',
  '--primitives-dropdown-menu-content-available-width': 'var(--popper-available-width)',
  '--primitives-dropdown-menu-content-available-height': 'var(--popper-available-height)',
  '--primitives-dropdown-menu-trigger-width': 'var(--popper-anchor-width)',
  '--primitives-dropdown-menu-trigger-height': 'var(--popper-anchor-height)',
});

/**
 * The floating list of a dropdown menu (or one of its submenus): a
 * `useMenuContent` named by the trigger, carrying the
 * `--primitives-dropdown-menu-*` CSS variables, preventing dismiss races when
 * the trigger is pressed while open, and returning focus to the trigger on
 * close unless the user interacted outside.
 */
export function useDropdownMenuContent(options: UseDropdownMenuContentOptions) {
  const { menu } = options;
  const isSub = menu.parent !== undefined;
  const dropdown = isSub ? null : (menu as UseDropdownMenuReturn);
  let interactedOutside = false;

  const base = useMenuContent({
    ...options,
    menu,
    onEntryFocus: (event) => {
      options.onEntryFocus?.(event);

      if (!event.defaultPrevented && dropdown && dropdown.isUsingKeyboard.value && dropdown.entrySide.value === 'last') {
        dropdown.entrySide.value = 'first';
        const items = base.roving.entries().filter(entry => !entry.disabled && entry.element).map(entry => entry.element!);
        const last = items.at(-1);

        if (last) {
          event.preventDefault();
          last.focus({ preventScroll: true });
        }
      }
    },
    onPointerDownOutside: (event) => {
      if (dropdown) {
        const target = event.target as Node | null;

        // The trigger toggles on pointerdown itself; dismissing here would race and reopen.
        if (target && dropdown.triggerElement.value?.contains(target))
          event.preventDefault();
      }

      options.onPointerDownOutside?.(event);
    },
    onInteractOutside: (event) => {
      if (dropdown && !event.defaultPrevented) {
        const mouse = event as Partial<MouseEvent>;
        const isRightClick = mouse.button === 2 || (mouse.button === 0 && mouse.ctrlKey === true);

        if (!dropdown.modal.value || isRightClick)
          interactedOutside = true;
      }

      options.onInteractOutside?.(event);
    },
    onCloseAutoFocus: (event) => {
      options.onCloseAutoFocus?.(event);

      if (!dropdown)
        return;

      if (!event.defaultPrevented) {
        if (!interactedOutside)
          dropdown.triggerElement.value?.focus({ preventScroll: true });

        event.preventDefault();
      }

      interactedOutside = false;
    },
  });

  const content = definePart(() => {
    const extra: Record<string, unknown> = { style: DROPDOWN_MENU_STYLE };

    if (dropdown) {
      extra.id = dropdown.contentId.value;
      extra['aria-labelledby'] = dropdown.triggerId.value;
    }

    return mergeParts(base.parts.content.value, extra);
  });

  return {
    ...base,
    parts: { wrapper: base.parts.wrapper, content },
  };
}

export type UseDropdownMenuContentReturn = ReturnType<typeof useDropdownMenuContent>;
