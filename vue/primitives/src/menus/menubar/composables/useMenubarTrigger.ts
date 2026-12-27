import type { MaybeRefOrGetter } from 'vue';
import type { UseMenubarMenuReturn } from './useMenubarMenu';
import { computed, shallowRef, toValue } from 'vue';
import { definePart, mergeParts } from '../../../core/parts';
import { usePopperAnchor } from '../../../overlays/popper/composables/usePopperAnchor';

export interface UseMenubarTriggerOptions {
  /** The menubar menu it opens (`useMenubarMenu`). */
  menu: UseMenubarMenuReturn;
  /** Disables opening or focusing this menu trigger. @default false */
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  /** Custom label used for trigger-level typeahead instead of `textContent`. */
  textValue?: MaybeRefOrGetter<string | undefined>;
  /**
   * Whether the trigger will be a native `<button>`, until it is bound (then
   * its tag decides). Non-button elements omit `type` and `disabled` in favor
   * of `aria-disabled`. @default true
   */
  nativeButton?: MaybeRefOrGetter<boolean | undefined>;
}

/**
 * One item in the horizontal menubar (`role="menuitem"`, `aria-haspopup="menu"`):
 * participates in the bar's single roving tab stop, toggles its menu on left
 * pointer-down, switches open menus on mouse hover, opens on Enter, Space,
 * ArrowDown (first item) or ArrowUp (last item), and moves across sibling
 * triggers on ArrowLeft, ArrowRight, Home, and End.
 */
export function useMenubarTrigger(options: UseMenubarTriggerOptions) {
  const { menu } = options;
  const { menubar } = menu;
  const anchor = usePopperAnchor({ popper: menu.popper });
  const disabled = computed(() => menubar.disabled.value || toValue(options.disabled) === true);
  const isFocused = shallowRef(false);

  const rovingItem = menubar.roving.item({
    key: () => menu.value.value,
    disabled: () => disabled.value,
  });

  const native = computed(() => {
    const el = menu.triggerElement.value;
    return el ? el.tagName === 'BUTTON' : toValue(options.nativeButton) !== false;
  });

  let lastPointerX = -1;
  let lastPointerY = -1;

  const anchorPart = anchor.parts.anchor;
  const anchorRef = anchorPart.value.ref;
  const rovingRef = rovingItem.ref;
  const setTriggerRef = (value: unknown) => {
    anchorRef?.(value);
    rovingRef(value);
    menu.setTriggerRef(value);
  };

  const trigger = definePart(() => {
    const isNative = native.value;
    const isDisabled = disabled.value;
    const isOpen = menu.open.value;
    const menuValue = menu.value.value;
    const text = toValue(options.textValue);

    return mergeParts(anchorPart.value, {
      id: menu.triggerId.value,
      type: isNative ? 'button' : undefined,
      role: 'menuitem',
      'aria-haspopup': 'menu',
      'aria-expanded': isOpen,
      'aria-controls': isOpen ? menu.contentId.value : undefined,
      'aria-disabled': !isNative && isDisabled ? true : undefined,
      disabled: isNative ? (isDisabled || undefined) : undefined,
      tabindex: rovingItem.tabindex.value,
      'data-state': isOpen ? 'open' : 'closed',
      'data-highlighted': isFocused.value ? '' : undefined,
      'data-disabled': isDisabled ? '' : undefined,
      'data-value': menuValue,
      'data-text-value': text || undefined,
      onPointerdown: (event: PointerEvent) => {
        if (isDisabled || event.button !== 0 || event.ctrlKey)
          return;

        event.preventDefault();
        menu.isUsingKeyboard.value = false;
        menu.entrySide.value = 'first';
        menubar.toggleMenu(menuValue, { reason: 'trigger', source: 'user', event });
      },
      onPointermove: (event: PointerEvent) => {
        if (isDisabled || event.pointerType !== 'mouse')
          return;

        if (event.clientX === lastPointerX && event.clientY === lastPointerY)
          return;

        lastPointerX = event.clientX;
        lastPointerY = event.clientY;

        if (menubar.value.value !== undefined && !menu.open.value) {
          menu.isUsingKeyboard.value = false;
          menu.entrySide.value = 'first';
          menubar.openMenu(menuValue, { reason: 'hover', source: 'user', event });
          menu.triggerElement.value?.focus({ preventScroll: true });
        }
      },
      onKeydown: (event: KeyboardEvent) => {
        if (isDisabled)
          return;

        if (event.key === 'Enter' || event.key === ' ' || event.key === 'ArrowDown' || event.key === 'ArrowUp') {
          event.preventDefault();
          menu.isUsingKeyboard.value = true;
          menu.entrySide.value = event.key === 'ArrowUp' ? 'last' : 'first';
          menubar.openMenu(menuValue, { reason: 'trigger', source: 'user', event });
          return;
        }

        rovingItem.onKeydown(event);
      },
      onFocus: () => {
        isFocused.value = true;
        rovingItem.onFocus();
        if (!isDisabled)
          menubar.rememberTabStop(menuValue);
      },
      onBlur: (event: FocusEvent) => {
        isFocused.value = false;
        rovingItem.onBlur(event);
      },
    });
  }, setTriggerRef);

  return {
    disabled,
    isFocused,
    element: menu.triggerElement,
    parts: { trigger },
  };
}

export type UseMenubarTriggerReturn = ReturnType<typeof useMenubarTrigger>;
