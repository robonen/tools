import type { MaybeRefOrGetter } from 'vue';
import type { UseNavigationMenuItemReturn } from './useNavigationMenuItem';
import { computed, onScopeDispose, shallowRef, toValue } from 'vue';
import { definePart } from '../../../core/parts';

export interface UseNavigationMenuTriggerOptions {
  /** The navigation menu item this trigger opens (`useNavigationMenuItem`). */
  item: UseNavigationMenuItemReturn;
  /** Disables interaction with this trigger. @default false */
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  /**
   * Whether the trigger will be a native `<button>`, until it is bound (then
   * its tag decides). Non-button elements omit `type` and `disabled` in favor
   * of `aria-disabled`. @default true
   */
  nativeButton?: MaybeRefOrGetter<boolean | undefined>;
}

/**
 * The button that reveals a `useNavigationMenuItem`'s content panel on hover,
 * click, or keyboard, joins the list's roving focus, enters open content on
 * the cross-axis arrow key or forward `Tab`, and suppresses hover re-open
 * immediately after a click-close or Escape-close.
 */
export function useNavigationMenuTrigger(options: UseNavigationMenuTriggerOptions) {
  const { item } = options;
  const { menu } = item;
  const disabled = computed(() => toValue(options.disabled) === true);

  const rovingItem = menu.roving.item({
    key: () => item.value.value,
    disabled: () => disabled.value,
  });

  const unregister = menu.registerTrigger(
    () => item.value.value,
    () => rovingItem.element.value,
  );
  onScopeDispose(unregister);

  const native = computed(() => {
    const el = rovingItem.element.value;
    return el ? el.tagName === 'BUTTON' : toValue(options.nativeButton) !== false;
  });

  const hasPointerMoveOpened = shallowRef(false);
  const wasClickClose = shallowRef(false);

  const setTriggerRef = (value: unknown) => {
    rovingItem.ref(value);
    item.triggerElement.value = rovingItem.element.value;
  };

  const trigger = definePart(() => {
    const isNative = native.value;
    const isDisabled = disabled.value;
    const isOpen = item.open.value;

    return {
      id: item.triggerId.value,
      type: isNative ? 'button' : undefined,
      'aria-disabled': !isNative && isDisabled ? true : undefined,
      disabled: isNative ? (isDisabled || undefined) : undefined,
      tabindex: rovingItem.tabindex.value,
      'aria-expanded': isOpen,
      'aria-controls': item.contentRendered.value ? item.contentId.value : undefined,
      'data-state': isOpen ? 'open' : 'closed',
      'data-disabled': isDisabled ? '' : undefined,
      'data-primitives-navigation-menu-trigger': '',
      'data-primitives-collection-item': '',
      onPointerenter: () => {
        if (menu.disableHoverTrigger.value)
          return;
        wasClickClose.value = false;
        item.wasEscapeClose.value = false;
      },
      onPointermove: (event: PointerEvent) => {
        if (menu.disableHoverTrigger.value || event.pointerType !== 'mouse')
          return;
        if (isDisabled || wasClickClose.value || item.wasEscapeClose.value || hasPointerMoveOpened.value)
          return;
        menu.onTriggerEnter(item.value.value);
        hasPointerMoveOpened.value = true;
      },
      onPointerleave: (event: PointerEvent) => {
        if (menu.disableHoverTrigger.value || event.pointerType !== 'mouse' || isDisabled)
          return;
        menu.onTriggerLeave();
        hasPointerMoveOpened.value = false;
      },
      onClick: (event: MouseEvent | PointerEvent) => {
        if (isDisabled)
          return;
        const isMouse = !('pointerType' in event) || event.pointerType === 'mouse';
        if (isMouse && menu.disableClickTrigger.value)
          return;

        const wasOpen = item.open.value;
        menu.selectItem(wasOpen ? '' : item.value.value, { reason: 'trigger', source: 'user', event });
        wasClickClose.value = wasOpen;
      },
      onKeydown: (event: KeyboardEvent) => {
        if (isDisabled)
          return;

        // Forward Tab from an open trigger enters its content panel (even when portaled into the viewport).
        if (isOpen && event.key === 'Tab' && !event.shiftKey && !event.altKey && !event.ctrlKey && !event.metaKey) {
          if (item.focusContent('start'))
            event.preventDefault();
          return;
        }

        const verticalEntryKey = menu.dir.value === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
        const entryKey = menu.orientation.value === 'horizontal' ? 'ArrowDown' : verticalEntryKey;

        if (isOpen && event.key === entryKey) {
          if (item.focusContent('start')) {
            event.preventDefault();
            event.stopPropagation();
            return;
          }
        }

        rovingItem.onKeydown(event);
      },
      onFocus: rovingItem.onFocus,
      onBlur: rovingItem.onBlur,
    };
  }, setTriggerRef);

  return {
    open: item.open,
    disabled,
    element: rovingItem.element,
    parts: { trigger },
  };
}

export type UseNavigationMenuTriggerReturn = ReturnType<typeof useNavigationMenuTrigger>;
