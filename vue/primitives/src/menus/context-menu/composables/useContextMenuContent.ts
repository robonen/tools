import type { UseMenuContentOptions, UseMenuReturn } from '../../menu';
import type { UseContextMenuReturn } from './useContextMenu';
import { toValue } from 'vue';
import { definePart, mergeParts } from '../../../core/parts';
import { useMenuContent } from '../../menu';

export interface UseContextMenuContentOptions extends Omit<
  UseMenuContentOptions,
  'menu' | 'side' | 'sideOffset' | 'align' | 'arrowPadding' | 'updatePositionStrategy'
> {
  /** The context menu (or submenu) this content belongs to. */
  menu: UseContextMenuReturn | UseMenuReturn;
  /** Preferred side (submenus only; root content is cursor-anchored). */
  side?: UseMenuContentOptions['side'];
  /** Distance from the anchor (submenus only; root content uses a 2px cursor gap). */
  sideOffset?: UseMenuContentOptions['sideOffset'];
  /** Alignment against the anchor (submenus only; root content aligns to `'start'`). */
  align?: UseMenuContentOptions['align'];
  /** Padding around the arrow (submenus only). */
  arrowPadding?: UseMenuContentOptions['arrowPadding'];
  /** Position update cadence (submenus only; root content uses `'optimized'`). */
  updatePositionStrategy?: UseMenuContentOptions['updatePositionStrategy'];
}

/** `--primitives-context-menu-*` names for the popper's variables (static: Vue skips the diff). */
const CONTEXT_MENU_STYLE = Object.freeze({
  '--primitives-context-menu-content-transform-origin': 'var(--popper-transform-origin)',
  '--primitives-context-menu-content-available-width': 'var(--popper-available-width)',
  '--primitives-context-menu-content-available-height': 'var(--popper-available-height)',
  '--primitives-context-menu-trigger-width': 'var(--popper-anchor-width)',
  '--primitives-context-menu-trigger-height': 'var(--popper-anchor-height)',
});

/**
 * The floating list of a context menu (or one of its submenus): a
 * `useMenuContent` placed at the cursor (`sideOffset: 2`, flipping with `dir`),
 * carrying the `--primitives-context-menu-*` CSS variables, ignoring secondary
 * clicks on the trigger region while open (so re-triggering moves the menu
 * cleanly without dismiss-flicker), and preserving focus when a non-modal menu
 * closes via outside interaction.
 */
export function useContextMenuContent(options: UseContextMenuContentOptions) {
  const { menu } = options;
  const isSub = menu.parent !== undefined;
  const contextMenu = isSub ? null : (menu as UseContextMenuReturn);
  let interactedOutside = false;

  const base = useMenuContent({
    ...options,
    menu,
    side: () => (isSub ? toValue(options.side) : (menu.dir.value === 'rtl' ? 'left' : 'right')),
    sideOffset: () => (isSub ? toValue(options.sideOffset) : 2),
    align: () => (isSub ? toValue(options.align) : 'start'),
    alignOffset: () => toValue(options.alignOffset) ?? (isSub ? undefined : 0),
    avoidCollisions: () => toValue(options.avoidCollisions) ?? true,
    collisionPadding: () => toValue(options.collisionPadding) ?? 0,
    sticky: () => toValue(options.sticky) ?? 'partial',
    hideWhenDetached: () => toValue(options.hideWhenDetached) ?? false,
    updatePositionStrategy: () => (isSub ? toValue(options.updatePositionStrategy) : 'optimized'),
    onInteractOutside: (event) => {
      if (contextMenu) {
        const trigger = contextMenu.triggerElement.value;
        const target = event.target as Node | null;

        if ('button' in event && event.button === 2 && trigger && target && trigger.contains(target)) {
          event.preventDefault();
          options.onInteractOutside?.(event);
          return;
        }

        if (!event.defaultPrevented && !contextMenu.modal.value)
          interactedOutside = true;
      }

      options.onInteractOutside?.(event);
    },
    onCloseAutoFocus: (event) => {
      if (contextMenu && !event.defaultPrevented && interactedOutside)
        event.preventDefault();

      interactedOutside = false;
      options.onCloseAutoFocus?.(event);
    },
  });

  const content = definePart(() => mergeParts(base.parts.content.value, { style: CONTEXT_MENU_STYLE }));

  return {
    ...base,
    parts: { wrapper: base.parts.wrapper, content },
  };
}

export type UseContextMenuContentReturn = ReturnType<typeof useContextMenuContent>;
