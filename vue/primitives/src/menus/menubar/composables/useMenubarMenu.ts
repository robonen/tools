import type { MaybeRefOrGetter } from 'vue';
import type { MenubarChangeReason, UseMenubarReturn } from './useMenubar';
import { useId } from '@robonen/vue';
import { computed, shallowRef, toValue } from 'vue';
import { useElement } from '../../../core/parts';
import { useMenu } from '../../menu';

export interface UseMenubarMenuOptions {
  /** The menubar this menu belongs to (`useMenubar`). */
  menubar: UseMenubarReturn;
  /** Unique identifier of this menu in the bar; generated automatically when omitted. */
  value?: MaybeRefOrGetter<string | undefined>;
  /** Base id for the trigger and content elements. */
  id?: MaybeRefOrGetter<string | undefined>;
}

/**
 * One pull-down menu inside a menubar: pairs a `useMenubarTrigger` with a
 * `useMenubarContent` and syncs its open state with `menubar.value`. Non-modal
 * so pointer hover and horizontal arrows can move freely across sibling menus.
 */
export function useMenubarMenu(options: UseMenubarMenuOptions) {
  const { menubar } = options;
  const autoValue = useId(undefined, 'menubar-menu');
  const value = computed(() => toValue(options.value) ?? autoValue.value);

  const idOf = (part: string) => () => {
    const base = toValue(options.id);
    return base === undefined ? undefined : `${base}-${part}`;
  };
  const triggerId = useId(idOf('trigger'), 'menubar-trigger');
  const contentId = useId(idOf('content'), 'menubar-content');

  const triggerElement = useElement<HTMLElement>();
  /** Which end of the item list takes focus when opened from the trigger's keys (`ArrowUp` focuses the last item). */
  const entrySide = shallowRef<'first' | 'last'>('first');

  const menu = useMenu({
    open: () => menubar.isOpen(value.value),
    dir: menubar.dir,
    modal: false,
    id: options.id,
    kind: 'menu',
    onChange: (next, details) => {
      const reason: MenubarChangeReason = details.reason === 'parent' ? 'escape' : details.reason;

      if (next)
        menubar.openMenu(value.value, { reason, source: details.source, event: details.event });
      else
        menubar.closeMenu(value.value, { reason, source: details.source, event: details.event });
    },
  });

  return {
    ...menu,
    menubar,
    value,
    triggerId,
    contentId,
    triggerElement: triggerElement.el,
    setTriggerRef: triggerElement.setRef,
    entrySide,
  };
}

export type UseMenubarMenuReturn = ReturnType<typeof useMenubarMenu>;
