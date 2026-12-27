import type { GraceSide } from './constants';
import type { UseMenuReturn } from './useMenu';
import type { UseMenuItemOptions } from './useMenuItem';
import { onScopeDispose, watch } from 'vue';
import { definePart, mergeParts } from '../../../core/parts';
import { usePopperAnchor } from '../../../overlays/popper/composables/usePopperAnchor';
import { SUB_CLOSE_KEYS, SUB_OPEN_KEYS, graceAreaOf } from './constants';
import { useMenuItem } from './useMenuItem';

export interface UseMenuSubTriggerOptions extends Omit<UseMenuItemOptions, 'activate' | 'onSelect'> {
  /** The submenu it opens (`useMenu` with a `parent`). */
  menu: UseMenuReturn;
}

/** How long the pointer rests on the trigger before the submenu opens (ms). */
const OPEN_DELAY = 100;
/** How long the way to an open submenu stays clear after the pointer leaves the trigger (ms). */
const GRACE_TIMEOUT = 300;

/**
 * The item that opens a submenu, and the element the submenu is placed
 * against. Resting the pointer on it, choosing it, or its open key (Enter,
 * Space, the arrow toward the submenu) opens the submenu; the arrow back
 * closes it. While the pointer travels from it toward the open submenu, the
 * items it crosses don't take focus.
 */
export function useMenuSubTrigger(options: UseMenuSubTriggerOptions) {
  const { menu: sub, content } = options;

  const base = useMenuItem({
    ...options,
    activate: (event) => {
      // Choosing it opens the submenu instead of closing the menu.
      event.preventDefault();

      if (!sub.open.value)
        sub.setOpen(true, { reason: 'trigger', source: 'user' });
    },
  });

  const anchor = usePopperAnchor({ popper: sub.popper });
  let openTimer: ReturnType<typeof setTimeout> | undefined;

  const clearOpenTimer = () => {
    clearTimeout(openTimer);
    openTimer = undefined;
  };

  onScopeDispose(clearOpenTimer);

  // Cancel any pending hover-open when the parent menu closes or the submenu opens/closes.
  watch([content.menu.open, sub.open], ([parentOpen]) => {
    if (!parentOpen || sub.open.value)
      clearOpenTimer();
  }, { flush: 'sync' });

  const itemRef = base.parts.item.value.ref;
  const anchorRef = anchor.parts.anchor.value.ref;
  const setTriggerRef = (value: unknown) => {
    sub.setTriggerRef(value);
    itemRef?.(value);
    anchorRef?.(value);
  };

  let top: UseMenuReturn = sub;
  while (top.parent)
    top = top.parent;
  const inMenubar = 'menubar' in top;

  const trigger = definePart(() => mergeParts({
    id: sub.triggerId.value,
    'aria-haspopup': 'menu',
    'aria-expanded': sub.open.value,
    'aria-controls': sub.open.value ? sub.contentId.value : undefined,
    'data-state': sub.open.value ? 'open' : 'closed',
    'data-primitives-menubar-subtrigger': inMenubar ? '' : undefined,
    onPointermove: (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' || base.disabled.value || content.onItemEnter(event))
        return;

      if (!sub.open.value && openTimer === undefined && content.menu.open.value) {
        content.setGraceIntent(null);
        openTimer = setTimeout(() => {
          openTimer = undefined;
          if (content.menu.open.value)
            sub.setOpen(true, { reason: 'hover', source: 'user' });
        }, OPEN_DELAY);
      }
    },
    onPointerleave: (event: PointerEvent) => {
      if (event.pointerType !== 'mouse')
        return;

      clearOpenTimer();
      const subContent = sub.contentElement.value;
      const rect = subContent?.getBoundingClientRect();

      // Toward an open submenu: the items on the way keep out for a while.
      if (subContent && rect?.width) {
        const side = (subContent.dataset['side'] as GraceSide | undefined) ?? 'right';
        content.setGraceIntent({ area: graceAreaOf(event, rect, side), side }, GRACE_TIMEOUT);
        return;
      }

      if (content.onTriggerLeave(event))
        return;

      content.setGraceIntent(null);
      sub.setOpen(false, { reason: 'hover', source: 'user', event });
    },
    onKeydown: (event: KeyboardEvent) => {
      if (base.disabled.value || (content.isTypingAhead.value && event.key === ' '))
        return;

      const dir = sub.dir.value;

      if ((SUB_OPEN_KEYS[dir] as readonly string[]).includes(event.key)) {
        event.preventDefault();
        clearOpenTimer();
        sub.setOpen(true, { reason: 'keyboard', source: 'user', event });
      }
      else if (sub.open.value && (SUB_CLOSE_KEYS[dir] as readonly string[]).includes(event.key)) {
        event.preventDefault();
        clearOpenTimer();
        sub.setOpen(false, { reason: 'keyboard', source: 'user', event });
      }
    },
  }, base.parts.item.value, anchor.parts.anchor.value), setTriggerRef);

  return {
    ...base,
    parts: { trigger },
  };
}

export type UseMenuSubTriggerReturn = ReturnType<typeof useMenuSubTrigger>;
