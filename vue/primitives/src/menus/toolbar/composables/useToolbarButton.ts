import type { MaybeRefOrGetter } from 'vue';
import type { UseToolbarReturn } from './useToolbar';
import { useId } from '@robonen/vue';
import { computed, toValue } from 'vue';
import { definePart } from '../../../core/parts';

export interface UseToolbarButtonOptions {
  /** The toolbar this button belongs to (`useToolbar`). */
  toolbar: UseToolbarReturn;
  /** Optional element id (also used as its `currentTabStopId` key). */
  id?: MaybeRefOrGetter<string | undefined>;
  /** Disables the button and skips it during roving arrow navigation. @default false */
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  /**
   * Whether the element will be a native `<button>`, until it is bound (then
   * its tag decides). Non-button elements omit `type` and `disabled` in favor
   * of `aria-disabled`. @default true
   */
  nativeButton?: MaybeRefOrGetter<boolean | undefined>;
}

/**
 * A focusable button control within a `useToolbar`: holds `tabindex="0"` while
 * it is the toolbar's active stop (`-1` otherwise), moves focus across sibling
 * controls on arrow keys, Home, End, PageUp, and PageDown, and signals
 * `Shift+Tab` so backward tabbing exits the toolbar cleanly.
 */
export function useToolbarButton(options: UseToolbarButtonOptions) {
  const { toolbar } = options;
  const itemId = useId(() => toValue(options.id), 'toolbar-item');
  const disabled = computed(() => toolbar.disabled.value || toValue(options.disabled) === true);

  const rovingItem = toolbar.roving.item({
    key: () => itemId.value,
    disabled: () => disabled.value,
  });

  const native = computed(() => {
    const el = rovingItem.element.value;
    return el ? el.tagName === 'BUTTON' : toValue(options.nativeButton) !== false;
  });

  const button = definePart(() => {
    const isNative = native.value;
    const isDisabled = disabled.value;

    return {
      id: itemId.value,
      type: isNative ? 'button' : undefined,
      'aria-disabled': !isNative && isDisabled ? true : undefined,
      disabled: isNative ? (isDisabled || undefined) : undefined,
      tabindex: rovingItem.tabindex.value,
      'data-disabled': isDisabled ? '' : undefined,
      'data-orientation': toolbar.orientation.value,
      onKeydown: (event: KeyboardEvent) => {
        if (event.key === 'Tab' && event.shiftKey) {
          toolbar.onItemShiftTab();
          return;
        }

        if (event.target !== event.currentTarget || isDisabled)
          return;

        rovingItem.onKeydown(event);
      },
      onFocus: (event: FocusEvent) => {
        rovingItem.onFocus();
        if (!isDisabled)
          toolbar.onItemFocus(itemId.value, event);
      },
      onBlur: rovingItem.onBlur,
    };
  }, rovingItem.ref);

  return {
    id: itemId,
    disabled,
    element: rovingItem.element,
    parts: { button },
  };
}

export type UseToolbarButtonReturn = ReturnType<typeof useToolbarButton>;
