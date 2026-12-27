import type { Keymap } from '@robonen/vue';
import type { MaybeRefOrGetter } from 'vue';
import type { RovingAction } from '../../../core/behaviors/useRovingFocus';
import type { UsePopperContentOptions } from '../../../overlays/popper/composables/usePopperContent';
import type { GraceIntent, GraceSide } from './constants';
import type { UseMenuReturn } from './useMenu';
import { hideOthers } from '@robonen/platform/browsers';
import { findTypeaheadMatch } from '@robonen/stdlib';
import { acquireFocusGuard, useBodyScrollLock } from '@robonen/vue';
import { computed, onScopeDispose, onWatcherCleanup, shallowRef, toValue, watch } from 'vue';
import { useDismissable } from '../../../core/behaviors/useDismissable';
import { useFocusScope } from '../../../core/behaviors/useFocusScope';
import { usePresence } from '../../../core/behaviors/usePresence';
import { useRovingFocus } from '../../../core/behaviors/useRovingFocus';
import { definePart, mergeParts, useElement } from '../../../core/parts';
import { usePopperContent } from '../../../overlays/popper/composables/usePopperContent';
import { FIRST_KEYS, LAST_KEYS, SUB_CLOSE_KEYS, isPointerInGraceArea } from './constants';

export interface UseMenuContentOptions extends Omit<UsePopperContentOptions, 'popper' | 'onPlaced'> {
  /** The menu this content belongs to (`useMenu`). */
  menu: UseMenuReturn;
  /** Keep it rendered while closed too (for your own animations). */
  forceMount?: MaybeRefOrGetter<boolean | undefined>;
  /** Arrow keys wrap from the last item to the first and back. @default false */
  loop?: MaybeRefOrGetter<boolean | undefined>;
  /** Lock page scroll while open. @default true when `modal` is true */
  disableOutsideScroll?: MaybeRefOrGetter<boolean | undefined>;
  /** Key bindings for item navigation (`null` disables a key). */
  keymap?: MaybeRefOrGetter<Keymap<RovingAction> | undefined>;
  /** It got its position. */
  onPlaced?: () => void;
  /** Escape pressed. `preventDefault()` keeps it open. */
  onEscapeKeyDown?: (event: KeyboardEvent) => void;
  /** A pointer went down outside. `preventDefault()` keeps it open. */
  onPointerDownOutside?: (event: PointerEvent | MouseEvent) => void;
  /** Focus moved outside. `preventDefault()` keeps it open. */
  onFocusOutside?: (event: FocusEvent) => void;
  /** A pointer down or focus outside. `preventDefault()` keeps it open. */
  onInteractOutside?: (event: PointerEvent | MouseEvent | FocusEvent) => void;
  /** It closes because of Escape or an outside interaction. */
  onDismiss?: () => void;
  /** Focus is about to move in on open. `preventDefault()` keeps it where it is. */
  onOpenAutoFocus?: (event: Event) => void;
  /** Focus is about to go back on close. `preventDefault()` keeps it where it is. */
  onCloseAutoFocus?: (event: Event) => void;
  /** The content itself got focus from the keyboard: the first item gets it next. `preventDefault()` keeps it on the content. */
  onEntryFocus?: (event: Event) => void;
}

/** `--primitives-menu-*` names for the popper's variables (static: Vue skips the diff). */
const MENU_STYLE = Object.freeze({
  '--primitives-menu-content-transform-origin': 'var(--popper-transform-origin)',
  '--primitives-menu-content-available-width': 'var(--popper-available-width)',
  '--primitives-menu-content-available-height': 'var(--popper-available-height)',
  outline: 'none',
});

const isTextField = (el: Element) => el.tagName === 'INPUT' || el.tagName === 'TEXTAREA';
const isMouse = (event: PointerEvent) => event.pointerType === 'mouse';

/**
 * The list of a menu (`role="menu"`), placed against its anchor with
 * `usePopperContent` (below and to the start for a menu, beside its trigger
 * for a submenu): render the `wrapper` part with the `content` part inside it
 * while `rendered` is true. Items join it with `useMenuItem`.
 *
 * On open it takes focus, and passes it to the first item when the menu was
 * opened from the keyboard. Arrow keys move between the items (Home, End,
 * PageUp and PageDown jump to the ends), typing jumps to the item that starts
 * with what was typed, Tab stays inside. Escape and an outside interaction
 * close it. The open menu of a modal menu traps focus, blocks outside pointer
 * events, locks page scroll and hides the rest of the page from assistive
 * technology. While the pointer travels from a submenu trigger toward its open
 * submenu, the items it crosses don't take focus.
 */
export function useMenuContent(options: UseMenuContentOptions) {
  const { menu } = options;
  const isSub = menu.parent !== undefined;
  const element = useElement<HTMLElement>();
  const presence = usePresence(menu.open);
  const rendered = computed(() => presence.isPresent.value || toValue(options.forceMount) === true);

  onScopeDispose(menu.registerPresence(() => presence.isPresent.value));

  // Behaviors run while the menu is open, releasing immediately on close (even while animating out).
  const active = computed(() => (menu.open.value ? element.el.value : null));
  const modal = computed(() => !isSub && menu.modal.value);
  const lockScroll = computed(() => !isSub && (toValue(options.disableOutsideScroll) ?? modal.value));

  watch(active, (el) => {
    menu.contentElement.value = el;
  }, { flush: 'sync' });

  onScopeDispose(() => {
    if (menu.contentElement.value === element.el.value)
      menu.contentElement.value = null;
  });

  const popperContent = usePopperContent({
    ...options,
    popper: menu.popper,
    side: () => toValue(options.side) ?? (isSub ? (menu.dir.value === 'rtl' ? 'left' : 'right') : 'bottom'),
    sideOffset: () => toValue(options.sideOffset) ?? (isSub ? 2 : 0),
    align: () => toValue(options.align) ?? 'start',
    alignOffset: () => toValue(options.alignOffset) ?? (isSub ? -5 : 0),
    onPlaced: () => options.onPlaced?.(),
  });

  const roving = useRovingFocus<symbol>({
    orientation: 'vertical',
    dir: menu.dir,
    loop: () => toValue(options.loop) === true,
    keymap: () => toValue(options.keymap),
  });

  /** The enabled items in page order. */
  const enabledItems = () => roving.entries().filter(entry => !entry.disabled && entry.element).map(entry => entry.element!);

  // Typeahead: what was typed in the last second.
  const search = shallowRef('');
  let searchTimer: ReturnType<typeof setTimeout> | undefined;
  const isTypingAhead = computed(() => search.value !== '');

  function resetSearch() {
    clearTimeout(searchTimer);
    search.value = '';
  }

  function typeahead(char: string) {
    search.value += char;
    clearTimeout(searchTimer);
    searchTimer = setTimeout(resetSearch, 1000);

    const items = enabledItems();
    const current = items.find(item => item.hasAttribute('data-highlighted'));
    const match = findTypeaheadMatch(items, search.value, current, item =>
      item.dataset['primitiveMenuItemTextValue'] ?? item.textContent?.trim() ?? '');

    match?.focus({ preventScroll: true });
  }

  // Pointer travel toward an open submenu.
  let pointerDir: GraceSide = 'right';
  let lastPointerX = 0;
  let graceIntent: GraceIntent | null = null;
  let graceTimer: ReturnType<typeof setTimeout> | undefined;

  onScopeDispose(() => {
    clearTimeout(searchTimer);
    clearTimeout(graceTimer);
  });

  const isMovingToSubmenu = (event: PointerEvent) =>
    graceIntent !== null && pointerDir === graceIntent.side && isPointerInGraceArea(event, graceIntent.area);

  /** Sets the grace area toward an open submenu (`null` clears it); it lapses after `timeout` ms. */
  function setGraceIntent(intent: GraceIntent | null, timeout?: number) {
    clearTimeout(graceTimer);
    graceIntent = intent;

    if (intent && timeout !== undefined) {
      graceTimer = setTimeout(() => {
        graceIntent = null;
      }, timeout);
    }
  }

  const focusContent = () => element.el.value?.focus({ preventScroll: true });

  // A focus that follows a mouse down on the content itself is not an entry from the keyboard.
  let clickFocus = false;

  function onFocus(event: FocusEvent) {
    if (event.target !== event.currentTarget || clickFocus) {
      clickFocus = false;
      return;
    }

    const entry = new CustomEvent('menu.entryFocus', { cancelable: true });
    options.onEntryFocus?.(entry);

    // Opened by a pointer: focus stays on the content until a key is pressed.
    if (!menu.isUsingKeyboard.value)
      entry.preventDefault();

    if (!entry.defaultPrevented)
      enabledItems()[0]?.focus({ preventScroll: true });
  }

  const focusScope = useFocusScope({
    element: active,
    trapped: () => modal.value && menu.open.value,
    loop: () => toValue(options.loop) === true,
    onMountAutoFocus: (event) => {
      options.onOpenAutoFocus?.(event);

      if (event.defaultPrevented)
        return;

      event.preventDefault();

      // A submenu opened by pointer hover leaves focus on its trigger until the pointer enters it.
      if (!isSub || menu.isUsingKeyboard.value)
        focusContent();
    },
    onUnmountAutoFocus: (event) => {
      // A submenu closes into its menu: the trigger takes focus where needed.
      if (isSub)
        event.preventDefault();

      options.onCloseAutoFocus?.(event);
    },
  });

  const dismissable = useDismissable({
    element: active,
    disableOutsidePointerEvents: () => modal.value && menu.open.value,
    onEscapeKeyDown: event => options.onEscapeKeyDown?.(event),
    onPointerDownOutside: (event) => {
      const target = event.target as Node | null;
      if (target && menu.treeElements.value.some(el => el.contains(target)))
        event.preventDefault();

      options.onPointerDownOutside?.(event);
    },
    onFocusOutside: (event) => {
      const target = event.target as Node | null;
      const isDescendantMenu = target !== null && menu.treeElements.value.some(el => el.contains(target));
      const isAncestorContainer = (current = menu.parent): boolean => {
        for (let ancestor = current; ancestor; ancestor = ancestor.parent) {
          if (ancestor.contentElement.value === target)
            return true;
        }
        return false;
      };

      // Focus is trapped in a modal menu; a parent menu stays open while focus is in any of its open submenus,
      // and a submenu stays open when focus is on its trigger or an ancestor menu container.
      if (modal.value || isDescendantMenu || (isSub && (menu.triggerElement.value?.contains(target) || isAncestorContainer())))
        event.preventDefault();

      options.onFocusOutside?.(event);
    },
    onInteractOutside: event => options.onInteractOutside?.(event),
    onDismiss: (reason, event) => {
      options.onDismiss?.();
      menu.setOpen(false, { reason, source: 'user', event });

      // Escape closes only the submenu: its trigger keeps the keyboard in the menu.
      if (isSub && reason === 'escape')
        menu.triggerElement.value?.focus();
    },
  });

  // Modal: the rest of the page is hidden from assistive technology (keeping portaled submenus visible),
  // does not scroll, and Tab can't leave it.
  watch(() => (modal.value && active.value ? menu.treeElements.value : null), (targets) => {
    if (targets && targets.length > 0)
      onWatcherCleanup(hideOthers(targets));
  }, { immediate: true, flush: 'post' });

  watch(() => modal.value && menu.open.value && active.value !== null, (isModalOpen) => {
    if (isModalOpen)
      onWatcherCleanup(acquireFocusGuard());
  }, { immediate: true, flush: 'post' });

  watch(() => lockScroll.value && menu.open.value && active.value !== null, (locked) => {
    if (locked)
      onWatcherCleanup(useBodyScrollLock());
  }, { immediate: true, flush: 'post' });

  function onKeydown(event: KeyboardEvent) {
    const target = event.target as HTMLElement;
    const contentEl = event.currentTarget as HTMLElement;
    const inside = target.closest('[data-primitives-menu-content]') === contentEl;

    // A submenu's close key goes back to its trigger.
    if (isSub && contentEl.contains(target) && (SUB_CLOSE_KEYS[menu.dir.value] as readonly string[]).includes(event.key)) {
      menu.setOpen(false, { reason: 'keyboard', source: 'user', event });
      menu.triggerElement.value?.focus({ preventScroll: true });
      event.preventDefault();
      return;
    }

    focusScope.onKeydown(event);

    if (inside && event.key === 'Tab')
      event.preventDefault();

    if (event.defaultPrevented)
      return;

    const isChar = event.key.length === 1 && !event.ctrlKey && !event.altKey && !event.metaKey;

    if (isChar && event.key !== ' ' && inside && !isTextField(target)) {
      typeahead(event.key);
      event.stopPropagation();
    }

    const first = FIRST_KEYS.includes(event.key);

    if (first || LAST_KEYS.includes(event.key)) {
      event.stopPropagation();

      if (target === contentEl) {
        event.preventDefault();
        const items = enabledItems();
        (first ? items[0] : items.at(-1))?.focus({ preventScroll: true });
      }
    }
  }

  const popperContentRef = popperContent.parts.content.value.ref;
  const setContentRef = (value: unknown) => {
    popperContentRef?.(value);
    element.setRef(value);
    presence.setRef(value);
  };

  const content = definePart(() => {
    const part: Record<string, unknown> = {
      role: 'menu',
      'aria-orientation': 'vertical',
      'data-primitives-menu-content': '',
      'data-state': menu.open.value ? 'open' : 'closed',
      dir: menu.dir.value,
      tabindex: focusScope.tabindex,
      style: [MENU_STYLE, dismissable.style.value],
      onKeydown,
      onFocus,
      onMousedown: () => {
        clickFocus = true;
      },
      onBlur: (event: FocusEvent) => {
        if (!element.el.value?.contains(event.relatedTarget as Node | null))
          resetSearch();
      },
      onPointermove: (event: PointerEvent) => {
        if (!isMouse(event) || lastPointerX === event.clientX)
          return;

        if ((event.currentTarget as HTMLElement).contains(event.target as Node)) {
          pointerDir = event.clientX > lastPointerX ? 'right' : 'left';
          lastPointerX = event.clientX;
        }
      },
    };

    // A submenu is named by its trigger (a menu's opener names it from outside).
    if (isSub) {
      part.id = menu.contentId.value;
      part['aria-labelledby'] = menu.triggerId.value;
    }

    return mergeParts(popperContent.parts.content.value, part);
  }, setContentRef);

  return {
    menu,
    rendered,
    element: element.el,
    roving,
    /** Whether a typeahead search is running (Space then types, it doesn't choose). */
    isTypingAhead,
    /** Focuses the content itself. */
    focusContent,
    setGraceIntent,
    /** The pointer entered an item: `true` while it travels toward an open submenu (the item keeps out). */
    onItemEnter: (event: PointerEvent) => isMovingToSubmenu(event),
    /** The pointer left an item: focus goes back to the content, unless it travels toward an open submenu. */
    onItemLeave: (event: PointerEvent) => {
      if (!isMovingToSubmenu(event))
        focusContent();
    },
    /** The pointer left a submenu trigger: `true` while it travels toward the submenu. */
    onTriggerLeave: (event: PointerEvent) => isMovingToSubmenu(event),
    /** The popper content (`usePopperContent`): the arrow (`usePopperArrow`) joins it. */
    popper: popperContent,
    parts: { wrapper: popperContent.parts.wrapper, content },
  };
}

export type UseMenuContentReturn = ReturnType<typeof useMenuContent>;
