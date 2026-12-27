import type { MaybeRefOrGetter } from 'vue';
import type { UseContextMenuReturn } from './useContextMenu';
import { computed, onScopeDispose, toValue, watch } from 'vue';
import { definePart } from '../../../core/parts';

export interface UseContextMenuTriggerOptions {
  /** The context menu it opens (`useContextMenu`). */
  menu: UseContextMenuReturn;
  /** Disables opening the context menu on this region. @default false */
  disabled?: MaybeRefOrGetter<boolean | undefined>;
}

/** Static defensive styles: suppress iOS native callout on long-press and ensure secondary clicks reach the region. */
const TRIGGER_STYLE = Object.freeze({
  WebkitTouchCallout: 'none',
  pointerEvents: 'auto',
});

const isTouchOrPen = (event: PointerEvent) => event.pointerType !== 'mouse';

/**
 * The region that opens a context menu on secondary click (`contextmenu`) or a
 * touch/pen long-press, placing the menu's virtual anchor at the pointer. A
 * nested trigger or consumer handler calling `event.preventDefault()` on
 * `contextmenu` suppresses outer triggers; pointer movement, lift, or cancel
 * aborts a pending long-press.
 */
export function useContextMenuTrigger(options: UseContextMenuTriggerOptions) {
  const { menu } = options;
  const disabled = computed(() => toValue(options.disabled) === true);
  let longPressTimer: ReturnType<typeof setTimeout> | undefined;

  const clearLongPress = () => {
    clearTimeout(longPressTimer);
    longPressTimer = undefined;
  };

  onScopeDispose(clearLongPress);

  watch(disabled, (isDisabled) => {
    if (isDisabled)
      clearLongPress();
  }, { flush: 'sync' });

  const cancelOnTouchOrPen = (event: PointerEvent) => {
    if (isTouchOrPen(event))
      clearLongPress();
  };

  const trigger = definePart(() => ({
    'data-state': menu.open.value ? 'open' : 'closed',
    'data-disabled': disabled.value ? '' : undefined,
    style: TRIGGER_STYLE,
    onContextmenu: (event: MouseEvent) => {
      if (disabled.value || event.defaultPrevented)
        return;

      clearLongPress();
      event.preventDefault();
      menu.isUsingKeyboard.value = false;
      menu.openAt(event.clientX, event.clientY, { reason: 'trigger', source: 'user', event });
    },
    onPointerdown: (event: PointerEvent) => {
      if (disabled.value || event.button !== 0 || !isTouchOrPen(event))
        return;

      clearLongPress();
      const { clientX, clientY } = event;
      longPressTimer = setTimeout(() => {
        longPressTimer = undefined;
        if (!disabled.value) {
          menu.isUsingKeyboard.value = false;
          menu.openAt(clientX, clientY, { reason: 'trigger', source: 'user', event });
        }
      }, menu.pressOpenDelay.value);
    },
    onPointermove: cancelOnTouchOrPen,
    onPointercancel: cancelOnTouchOrPen,
    onPointerup: cancelOnTouchOrPen,
  }), menu.setOpenerRef);

  return {
    disabled,
    element: menu.triggerElement,
    parts: { trigger },
  };
}

export type UseContextMenuTriggerReturn = ReturnType<typeof useContextMenuTrigger>;
