import type { MaybeRefOrGetter } from 'vue';
import type { UseNavigationMenuItemReturn } from './useNavigationMenuItem';
import { focusFirst, getActiveElement, getTabbableCandidates } from '@robonen/platform/browsers';
import { rotate } from '@robonen/stdlib';
import { useEventListener } from '@robonen/vue';
import { computed, onScopeDispose, shallowRef, toValue, watch } from 'vue';
import { useDismissable } from '../../../core/behaviors/useDismissable';
import { usePresence } from '../../../core/behaviors/usePresence';
import { definePart, useElement } from '../../../core/parts';
import { COLLECTION_ITEM_ATTR, EVENT_ROOT_CONTENT_DISMISS } from './context';

export type NavigationMenuMotion = 'from-start' | 'from-end' | 'to-start' | 'to-end';

export interface UseNavigationMenuContentOptions {
  /** The navigation menu item whose trigger reveals this panel (`useNavigationMenuItem`). */
  item: UseNavigationMenuItemReturn;
  /** Keep mounted regardless of open state. @default false */
  forceMount?: MaybeRefOrGetter<boolean | undefined>;
  /** Block pointer events outside the panel while open. @default false */
  disableOutsidePointerEvents?: MaybeRefOrGetter<boolean | undefined>;
  onEscapeKeyDown?: (event: KeyboardEvent) => void;
  onPointerDownOutside?: (event: PointerEvent | MouseEvent) => void;
  onFocusOutside?: (event: FocusEvent) => void;
  onInteractOutside?: (event: PointerEvent | MouseEvent | FocusEvent) => void;
  onDismiss?: () => void;
  onPointerEnterContent?: () => void;
  onPointerLeaveContent?: () => void;
}

const IGNORED_ARROW_TAGS = new Set(['INPUT', 'TEXTAREA']);

function resolveArrowIntent(
  event: KeyboardEvent,
  dir: 'ltr' | 'rtl',
): 'prev' | 'next' | 'first' | 'last' | undefined {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey)
    return undefined;

  switch (event.key) {
    case 'Home':
    case 'PageUp':
      return 'first';
    case 'End':
    case 'PageDown':
      return 'last';
    case 'ArrowUp':
      return 'prev';
    case 'ArrowDown':
      return 'next';
    case 'ArrowLeft':
      return dir === 'rtl' ? 'next' : 'prev';
    case 'ArrowRight':
      return dir === 'rtl' ? 'prev' : 'next';
    default:
      return undefined;
  }
}

/**
 * The panel revealed when a `useNavigationMenuItem` is active: teleports into
 * `NavigationMenuViewport` when one is mounted (inline otherwise), stays
 * mounted during item-to-item viewport crossfades with `data-motion`, supports
 * arrow-key and `Tab`/`Shift+Tab` navigation across its links (without
 * hijacking text fields or nested submenus), and closes on Escape or outside
 * interaction.
 */
export function useNavigationMenuContent(options: UseNavigationMenuContentOptions) {
  const { item } = options;
  const { menu } = item;
  const element = useElement<HTMLElement>();

  // Latch the previously-active item while the shared viewport stays open so crossfades see both panels.
  const isLastActive = shallowRef(false);

  watch(menu.value, (next, prev) => {
    const val = item.value.value;
    if (prev === val && next !== val)
      isLastActive.value = true;
    if (next === val || next === '')
      isLastActive.value = false;
  }, { flush: 'sync' });

  watch(menu.viewportElement, (vp) => {
    if (!vp)
      isLastActive.value = false;
  }, { flush: 'sync' });

  const shouldShow = computed(() =>
    item.open.value || (isLastActive.value && menu.viewportElement.value !== null));

  const presence = usePresence(shouldShow);
  const isPresent = presence.isPresent;
  const rendered = computed(() =>
    isPresent.value || toValue(options.forceMount) === true || !menu.unmountOnHide.value);

  watch([rendered, element.el], ([isRendered, el]) => {
    item.contentRendered.value = isRendered && el !== null;
    item.contentElement.value = el;
  }, { immediate: true, flush: 'sync' });

  watch([item.open, element.el], ([isOpen, el]) => {
    if (isOpen && el)
      menu.activeContentElement.value = el;
    else if (menu.activeContentElement.value === el)
      menu.activeContentElement.value = null;
  }, { immediate: true, flush: 'sync' });

  onScopeDispose(() => {
    if (item.contentElement.value === element.el.value) {
      item.contentElement.value = null;
      item.contentRendered.value = false;
    }
    if (menu.activeContentElement.value === element.el.value)
      menu.activeContentElement.value = null;
  });

  const activeLayer = computed(() => (item.open.value ? element.el.value : null));

  const dismissable = useDismissable({
    element: activeLayer,
    disableOutsidePointerEvents: () => toValue(options.disableOutsidePointerEvents) === true,
    onEscapeKeyDown: (event) => {
      options.onEscapeKeyDown?.(event);
      if (event.defaultPrevented)
        return;
      item.wasEscapeClose.value = true;
    },
    onPointerDownOutside: (event) => {
      options.onPointerDownOutside?.(event);
      if (event.defaultPrevented)
        return;

      const target = event.target as Node | null;
      const onTrigger = menu.isTriggerTarget(target);
      const onRootViewport = menu.isRootMenu && Boolean(target && menu.viewportElement.value?.contains(target));

      if (onTrigger || onRootViewport || !menu.isRootMenu)
        event.preventDefault();
    },
    onFocusOutside: (event) => {
      options.onFocusOutside?.(event);
      if (event.defaultPrevented)
        return;

      const target = event.target as Node | null;
      if (target && menu.element.value?.contains(target))
        event.preventDefault();
    },
    onInteractOutside: event => options.onInteractOutside?.(event),
    onDismiss: (reason, event) => {
      options.onDismiss?.();
      const el = element.el.value;
      const focusInside = Boolean(el && el.contains(getActiveElement(el.ownerDocument)));

      menu.dismiss({ reason, source: 'user', event });

      if (reason === 'escape' || focusInside)
        item.triggerElement.value?.focus({ preventScroll: true });
    },
  });

  // When a link inside a portaled viewport panel dispatches `EVENT_ROOT_CONTENT_DISMISS`,
  // the event bubbles through `viewport` -> `nav` (closing the root menu) and hits this panel
  // first so we can restore focus to the trigger if focus was inside the closing panel.
  if (menu.isRootMenu) {
    useEventListener(element.el, EVENT_ROOT_CONTENT_DISMISS, (event: Event) => {
      const el = element.el.value;
      const focusInside = Boolean(el && el.contains(getActiveElement(el.ownerDocument)));
      menu.dismiss({ reason: 'select', source: 'user', event });
      if (focusInside)
        item.triggerElement.value?.focus({ preventScroll: true });
    });
  }

  const motion = computed<NavigationMenuMotion | undefined>(() => {
    const values = menu.triggerOrder();
    if (menu.dir.value === 'rtl')
      values.reverse();

    const val = item.value.value;
    const index = values.indexOf(val);
    if (index === -1)
      return undefined;

    const prevIndex = values.indexOf(menu.previousValue.value);
    const isSelected = val === menu.value.value;

    if (isSelected) {
      if (prevIndex === -1 || prevIndex === index)
        return undefined;
      return index > prevIndex ? 'from-end' : 'from-start';
    }

    if (menu.previousValue.value === val) {
      const curIndex = values.indexOf(menu.value.value);
      if (curIndex === -1)
        return undefined;
      return curIndex > index ? 'to-start' : 'to-end';
    }

    return undefined;
  });

  function onKeydown(event: KeyboardEvent) {
    const target = event.target as HTMLElement | null;
    if (target?.closest('[data-primitives-navigation-menu]') !== menu.element.value && target?.closest('[data-primitives-navigation-menu-viewport]') !== menu.viewportElement.value)
      return;

    const root = element.el.value;
    if (!root)
      return;

    const doc = root.ownerDocument;
    const focused = getActiveElement(doc) as HTMLElement | null;
    const isModified = event.altKey || event.ctrlKey || event.metaKey;

    if (event.key === 'Tab' && !isModified) {
      const candidates = getTabbableCandidates(root);
      const idx = focused ? candidates.indexOf(focused) : -1;

      if (event.shiftKey) {
        const prevCandidates = idx > 0 ? candidates.slice(0, idx).reverse() : [];
        if (focusFirst(prevCandidates)) {
          event.preventDefault();
        }
        else {
          // Shift+Tab from the first item inside content returns directly to its trigger.
          event.preventDefault();
          item.triggerElement.value?.focus({ preventScroll: true });
        }
        return;
      }

      const nextCandidates = idx === -1 ? candidates : candidates.slice(idx + 1);
      if (focusFirst(nextCandidates))
        event.preventDefault();

      return;
    }

    if (focused && IGNORED_ARROW_TAGS.has(focused.nodeName))
      return;

    const intent = resolveArrowIntent(event, menu.dir.value);
    if (!intent)
      return;

    const links = [...root.querySelectorAll<HTMLElement>(`[${COLLECTION_ITEM_ATTR}]`)];
    if (links.length === 0)
      return;

    const focusedIndex = focused ? links.indexOf(focused) : -1;

    if (intent === 'first') {
      if (focusFirst(links))
        event.preventDefault();
      return;
    }

    if (intent === 'last') {
      if (focusFirst([...links].reverse()))
        event.preventDefault();
      return;
    }

    if (focusedIndex === -1) {
      if (focusFirst(links))
        event.preventDefault();
      return;
    }

    const rotated = rotate(links, focusedIndex);
    const candidates = intent === 'prev' ? rotated.slice(1).reverse() : rotated.slice(1);
    if (focusFirst(candidates))
      event.preventDefault();
  }

  const setContentRef = (value: unknown) => {
    element.setRef(value);
    presence.setRef(value);
  };

  const content = definePart(() => {
    const isOpen = item.open.value;
    const inactiveLatched = !isOpen && isPresent.value;

    return {
      id: item.contentId.value,
      'aria-labelledby': item.triggerId.value,
      'aria-hidden': inactiveLatched ? 'true' : undefined,
      inert: inactiveLatched ? true : undefined,
      hidden: !isPresent.value ? true : undefined,
      'data-state': isOpen ? 'open' : 'closed',
      'data-motion': motion.value,
      'data-orientation': menu.orientation.value,
      'data-primitives-navigation-menu-content': item.value.value,
      style: [
        dismissable.style.value,
        !isOpen && menu.isRootMenu ? { pointerEvents: 'none' as const } : undefined,
      ],
      onKeydown,
      onPointerenter: () => {
        menu.onContentEnter();
        options.onPointerEnterContent?.();
      },
      onPointerleave: (event: PointerEvent) => {
        if (event.pointerType !== 'mouse')
          return;
        menu.onContentLeave();
        options.onPointerLeaveContent?.();
      },
    };
  }, setContentRef);

  return {
    item,
    menu,
    open: item.open,
    isPresent,
    rendered,
    motion,
    viewport: menu.viewportElement,
    element: element.el,
    parts: { content },
  };
}

export type UseNavigationMenuContentReturn = ReturnType<typeof useNavigationMenuContent>;
