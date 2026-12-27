import type { MaybeRefOrGetter } from 'vue';
import type { UseMenuContentReturn } from './useMenuContent';
import { computed, onScopeDispose, readonly, shallowRef, toValue } from 'vue';
import { definePart } from '../../../core/parts';
import { ITEM_SELECT } from './constants';

export interface UseMenuItemOptions {
  /** The content it is listed in (`useMenuContent`). */
  content: UseMenuContentReturn;
  /** It can't be chosen or focused. */
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  /** The text typeahead matches. @default its text */
  textValue?: MaybeRefOrGetter<string | undefined>;
  /**
   * It was chosen (click, Enter, Space, or a pointer released on it), with the
   * cancelable `ITEM_SELECT` event: `preventDefault()` keeps the menu open.
   */
  onSelect?: (event: Event) => void;
  /** @internal What choosing it does before `onSelect`; `false` leaves the menu open. */
  activate?: (event: Event, cause?: Event) => boolean | void;
}

const isMouse = (event: PointerEvent) => event.pointerType === 'mouse';

/**
 * An action in a menu (`role="menuitem"`). The pointer and the arrow keys
 * focus it (`data-highlighted`); a click, Enter or Space chooses it, which
 * closes the whole menu unless `onSelect` calls `preventDefault()`. Pressing
 * on the menu's opener and releasing on an item chooses it too.
 */
export function useMenuItem(options: UseMenuItemOptions) {
  const { content } = options;
  const { menu } = content;
  const key = Symbol('menu-item');
  const disabled = computed(() => toValue(options.disabled) === true);
  const roving = content.roving.item({ key: () => key, disabled: () => disabled.value });
  const highlighted = shallowRef(false);
  // A pointer pressed on this item (a release elsewhere-started chooses it).
  let pointerDown = false;

  function select(source: 'user' | 'agent', cause?: Event) {
    if (disabled.value)
      return;

    const el = roving.element.value;
    const event = new CustomEvent(ITEM_SELECT, { bubbles: true, cancelable: true });

    if (options.activate?.(event, cause) === false)
      return;

    // The consumer sees it first, at the item, then the menu's ancestors do.
    const listener = (selected: Event) => options.onSelect?.(selected);

    if (el) {
      el.addEventListener(ITEM_SELECT, listener);
      el.dispatchEvent(event);
      el.removeEventListener(ITEM_SELECT, listener);
    }
    else {
      options.onSelect?.(event);
    }

    if (!event.defaultPrevented)
      menu.root.setOpen(false, { reason: 'select', source, event: cause });
  }

  onScopeDispose(menu.registerItem({
    element: () => roving.element.value,
    disabled: () => disabled.value,
    select: () => select('agent'),
  }));

  const item = definePart(() => {
    const textValue = toValue(options.textValue);

    return {
      role: 'menuitem',
      tabindex: roving.tabindex.value,
      'data-primitives-menu-item': '',
      'data-primitive-menu-item-text-value': textValue,
      'data-highlighted': highlighted.value ? '' : undefined,
      'data-disabled': disabled.value ? '' : undefined,
      'aria-disabled': disabled.value || undefined,
      onPointermove: (event: PointerEvent) => {
        if (!isMouse(event) || disabled.value || content.onItemEnter(event))
          return;

        const el = event.currentTarget as HTMLElement;

        if (el.ownerDocument.activeElement !== el)
          el.focus({ preventScroll: true });
      },
      onPointerleave: (event: PointerEvent) => {
        if (isMouse(event) && !disabled.value)
          content.onItemLeave(event);
      },
      onFocus: () => {
        highlighted.value = true;
        roving.onFocus();
      },
      onBlur: (event: FocusEvent) => {
        highlighted.value = false;
        roving.onBlur(event);
      },
      onKeydown: (event: KeyboardEvent) => {
        if (disabled.value || roving.onKeydown(event))
          return;

        // Space types into a running typeahead search.
        if (content.isTypingAhead.value && event.key === ' ')
          return;

        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          (event.currentTarget as HTMLElement).click();
        }
      },
      onClick: (event: MouseEvent) => select('user', event),
      onPointerdown: () => {
        pointerDown = true;
      },
      onPointerup: (event: PointerEvent) => {
        if (!event.defaultPrevented && !pointerDown)
          (event.currentTarget as HTMLElement).click();

        pointerDown = false;
      },
    };
  }, roving.ref);

  return {
    element: roving.element,
    disabled,
    /** Whether it has focus (`data-highlighted`). */
    highlighted: readonly(highlighted),
    /** Chooses it, as a click does. */
    select: (event?: Event) => select('user', event),
    parts: { item },
  };
}

export type UseMenuItemReturn = ReturnType<typeof useMenuItem>;
