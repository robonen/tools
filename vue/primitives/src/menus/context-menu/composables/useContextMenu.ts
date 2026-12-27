import type { ChangeInit } from '@robonen/vue';
import type { MaybeRefOrGetter } from 'vue';
import type { MenuChangeReason, UseMenuOptions } from '../../menu';
import { computed, readonly, shallowRef, toValue } from 'vue';
import { useElement } from '../../../core/parts';
import { useMenu } from '../../menu';

export interface UseContextMenuOptions extends Omit<UseMenuOptions, 'parent' | 'kind' | 'opener' | 'onAgentOpen'> {
  /**
   * Duration in milliseconds from a touch or pen press until the menu opens
   * (long-press). Secondary click opens immediately. @default 700
   */
  pressOpenDelay?: MaybeRefOrGetter<number | undefined>;
}

/**
 * A menu of actions opened at the pointer on secondary click (`contextmenu`)
 * or a touch/pen long-press: a `useMenu` anchored to a virtual cursor point set
 * by `useContextMenuTrigger`, with its floating list driven by
 * `useContextMenuContent`.
 *
 * @example
 * const contextMenu = useContextMenu();
 * const { parts: { trigger } } = useContextMenuTrigger({ menu: contextMenu });
 * const content = useContextMenuContent({ menu: contextMenu });
 */
export function useContextMenu(options: UseContextMenuOptions = {}) {
  const triggerElement = useElement<HTMLElement>();
  const pressOpenDelay = computed(() => toValue(options.pressOpenDelay) ?? 700);
  const point = shallowRef({ x: 0, y: 0 });
  let hasPoint = false;

  // Monomorphic scratch rect mutated in place when floating-ui polls the virtual reference.
  const scratchRect = {
    x: 0,
    y: 0,
    width: 0,
    height: 0,
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    toJSON: () => {},
  };

  const virtualReference = {
    getBoundingClientRect: () => {
      const { x, y } = point.value;
      scratchRect.x = x;
      scratchRect.y = y;
      scratchRect.top = y;
      scratchRect.right = x;
      scratchRect.bottom = y;
      scratchRect.left = x;
      return scratchRect as DOMRect;
    },
  };

  const menu = useMenu({
    ...options,
    kind: 'context-menu',
    opener: () => triggerElement.el.value,
    onAgentOpen: (next) => {
      if (next && !hasPoint && triggerElement.el.value) {
        const rect = triggerElement.el.value.getBoundingClientRect();
        hasPoint = true;
        point.value = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
      }
    },
  });

  menu.popper.setAnchor(virtualReference);

  function openAt(x: number, y: number, details?: ChangeInit<MenuChangeReason>): boolean {
    hasPoint = true;
    point.value = { x, y };
    menu.popper.setAnchor(virtualReference);
    return menu.setOpen(true, details);
  }

  return {
    ...menu,
    triggerElement: triggerElement.el,
    setOpenerRef: triggerElement.setRef,
    pressOpenDelay,
    point: readonly(point),
    openAt,
  };
}

export type UseContextMenuReturn = ReturnType<typeof useContextMenu>;
