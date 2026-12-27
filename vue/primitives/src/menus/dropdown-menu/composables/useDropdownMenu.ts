import type { ChangeInit } from '@robonen/vue';
import type { MenuChangeReason, UseMenuOptions } from '../../menu';
import { useId } from '@robonen/vue';
import { shallowRef, toValue } from 'vue';
import { useElement } from '../../../core/parts';
import { useMenu } from '../../menu';

export interface UseDropdownMenuOptions extends Omit<UseMenuOptions, 'parent' | 'kind' | 'opener' | 'onAgentOpen'> {}

/**
 * A button-triggered menu of actions (WAI-ARIA menu button): a `useMenu` paired
 * with a persistent trigger (`useDropdownMenuTrigger`) and floating content
 * (`useDropdownMenuContent`). Clicking or pressing Enter, Space, ArrowDown or
 * ArrowUp on the trigger opens the menu below it; choosing an item or pressing
 * Escape closes it and returns focus to the trigger.
 *
 * @example
 * const dropdown = useDropdownMenu();
 * const { parts: { trigger } } = useDropdownMenuTrigger({ menu: dropdown });
 * const content = useDropdownMenuContent({ menu: dropdown });
 */
export function useDropdownMenu(options: UseDropdownMenuOptions = {}) {
  const menu = useMenu({
    ...options,
    kind: 'dropdown-menu',
  });

  const triggerId = useId(() => {
    const base = toValue(options.id);
    return base === undefined ? undefined : `${base}-trigger`;
  }, 'dropdown-menu-trigger');

  const triggerElement = useElement<HTMLElement>();
  /** Which end of the item list takes focus when opened from the trigger's keys (`ArrowUp` focuses the last item). */
  const entrySide = shallowRef<'first' | 'last'>('first');

  const toggle = (details?: ChangeInit<MenuChangeReason>) => menu.setOpen(!menu.open.value, details);

  return {
    ...menu,
    triggerId,
    triggerElement: triggerElement.el,
    setTriggerRef: triggerElement.setRef,
    entrySide,
    toggle,
  };
}

export type UseDropdownMenuReturn = ReturnType<typeof useDropdownMenu>;
