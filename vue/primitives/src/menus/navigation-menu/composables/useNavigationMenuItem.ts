import type { MaybeRefOrGetter } from 'vue';
import type { UseNavigationMenuReturn } from './useNavigationMenu';
import { focusFirst, getTabbableCandidates } from '@robonen/platform/browsers';
import { useId } from '@robonen/vue';
import { computed, shallowRef, toValue } from 'vue';
import { definePart, useElement } from '../../../core/parts';

export interface UseNavigationMenuItemOptions {
  /** The navigation menu this item belongs to (`useNavigationMenu`). */
  menu: UseNavigationMenuReturn;
  /** Unique item value; auto-generated when omitted. */
  value?: MaybeRefOrGetter<string | undefined>;
}

/**
 * One entry in a `useNavigationMenu` list (`<li>`), pairing a
 * `useNavigationMenuTrigger` + `useNavigationMenuContent` (or a standalone
 * `useNavigationMenuLink`) under a shared `value`, and coordinating keyboard
 * entry/exit between the trigger and its content panel.
 */
export function useNavigationMenuItem(options: UseNavigationMenuItemOptions) {
  const { menu } = options;
  const element = useElement<HTMLElement>();
  const autoId = useId(undefined, 'primitives-navigation-menu-item');
  const value = computed(() => toValue(options.value) ?? autoId.value);

  const open = computed(() => menu.value.value !== '' && menu.value.value === value.value);
  const triggerId = computed(() => `${menu.baseId.value}-trigger-${value.value}`);
  const contentId = computed(() => `${menu.baseId.value}-content-${value.value}`);

  const triggerElement = shallowRef<HTMLElement | null>(null);
  const contentElement = shallowRef<HTMLElement | null>(null);
  const contentRendered = shallowRef(false);
  const wasEscapeClose = shallowRef(false);

  function focusContent(side: 'start' | 'end' = 'start'): boolean {
    const el = contentElement.value;
    if (!el)
      return false;

    const candidates = getTabbableCandidates(el);
    if (candidates.length === 0)
      return false;

    return focusFirst(side === 'start' ? candidates : [...candidates].reverse());
  }

  function closeAndFocusTrigger(event?: Event) {
    menu.dismiss({ reason: 'trigger', source: 'user', event });
    triggerElement.value?.focus({ preventScroll: true });
  }

  const item = definePart(() => ({
    'data-primitives-navigation-menu-item': '',
    onKeydown: (event: KeyboardEvent) => {
      if (event.key !== 'Enter' && event.key !== ' ' && event.key !== 'Spacebar')
        return;

      // Only intercept Enter/Space on the trigger itself when open; links and inputs inside inline content act normally.
      if (!open.value || event.target !== triggerElement.value)
        return;

      event.preventDefault();
      closeAndFocusTrigger(event);
    },
  }), element.setRef);

  return {
    menu,
    value,
    open,
    triggerId,
    contentId,
    element: element.el,
    triggerElement,
    contentElement,
    contentRendered,
    wasEscapeClose,
    focusContent,
    closeAndFocusTrigger,
    parts: { item },
  };
}

export type UseNavigationMenuItemReturn = ReturnType<typeof useNavigationMenuItem>;
