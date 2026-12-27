import type { MaybeRefOrGetter } from 'vue';
import type { UseDropdownMenuReturn } from './useDropdownMenu';
import { computed, toValue } from 'vue';
import { definePart, mergeParts } from '../../../core/parts';
import { usePopperAnchor } from '../../../overlays/popper/composables/usePopperAnchor';

export interface UseDropdownMenuTriggerOptions {
  /** The dropdown menu it opens (`useDropdownMenu`). */
  menu: UseDropdownMenuReturn;
  /** Disables opening the menu from the trigger. @default false */
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  /**
   * Whether the trigger will be a native `<button>`, until it is bound (then
   * its tag decides). Non-button elements omit `type` and `disabled` in favor
   * of `aria-disabled`. @default true
   */
  nativeButton?: MaybeRefOrGetter<boolean | undefined>;
}

/**
 * The button that opens and closes a dropdown menu, and the popper anchor the
 * menu is placed against. Primary pointer-down toggles the menu; Enter, Space
 * and ArrowDown open it on the first item, ArrowUp on the last.
 */
export function useDropdownMenuTrigger(options: UseDropdownMenuTriggerOptions) {
  const { menu } = options;
  const anchor = usePopperAnchor({ popper: menu.popper });
  const disabled = computed(() => toValue(options.disabled) === true);

  const native = computed(() => {
    const el = menu.triggerElement.value;
    return el ? el.tagName === 'BUTTON' : toValue(options.nativeButton) !== false;
  });

  const anchorPart = anchor.parts.anchor;
  const anchorRef = anchorPart.value.ref;
  const setTriggerRef = (value: unknown) => {
    anchorRef?.(value);
    menu.setTriggerRef(value);
  };

  const trigger = definePart(() => {
    const isNative = native.value;
    const isDisabled = disabled.value;
    const isOpen = menu.open.value;

    return mergeParts(anchorPart.value, {
      id: menu.triggerId.value,
      type: isNative ? 'button' : undefined,
      'aria-haspopup': 'menu',
      'aria-expanded': isOpen,
      'aria-controls': isOpen ? menu.contentId.value : undefined,
      'aria-disabled': !isNative && isDisabled ? true : undefined,
      disabled: isNative ? (isDisabled || undefined) : undefined,
      'data-state': isOpen ? 'open' : 'closed',
      'data-disabled': isDisabled ? '' : undefined,
      onPointerdown: (event: PointerEvent) => {
        if (isDisabled || event.button !== 0 || event.ctrlKey)
          return;

        const wasOpen = menu.open.value;
        menu.entrySide.value = 'first';
        menu.setOpen(!wasOpen, { reason: 'trigger', source: 'user', event });

        // Keep focus off the trigger on open so the content takes it cleanly.
        if (!wasOpen)
          event.preventDefault();
      },
      onKeydown: (event: KeyboardEvent) => {
        if (isDisabled)
          return;

        if (event.key === 'Enter' || event.key === ' ' || event.key === 'ArrowDown' || event.key === 'ArrowUp') {
          event.preventDefault();
          menu.isUsingKeyboard.value = true;
          menu.entrySide.value = event.key === 'ArrowUp' ? 'last' : 'first';
          menu.setOpen(true, { reason: 'trigger', source: 'user', event });
        }
      },
    });
  }, setTriggerRef);

  return {
    disabled,
    element: menu.triggerElement,
    parts: { trigger },
  };
}

export type UseDropdownMenuTriggerReturn = ReturnType<typeof useDropdownMenuTrigger>;
