import type { MaybeRefOrGetter } from 'vue';
import type { UseToolbarReturn } from './useToolbar';
import { useId } from '@robonen/vue';
import { computed, toValue } from 'vue';
import { definePart } from '../../../core/parts';

export interface UseToolbarLinkOptions {
  /** The toolbar this link belongs to (`useToolbar`). */
  toolbar: UseToolbarReturn;
  /** Optional element id (also used as its `currentTabStopId` key). */
  id?: MaybeRefOrGetter<string | undefined>;
  /** Disables the link and skips it during roving arrow navigation. @default false */
  disabled?: MaybeRefOrGetter<boolean | undefined>;
}

/**
 * An anchor control within a `useToolbar`: joins the toolbar's single roving
 * tab stop and triggers a click on Space (which native `<a>` elements do not
 * activate on by default).
 */
export function useToolbarLink(options: UseToolbarLinkOptions) {
  const { toolbar } = options;
  const itemId = useId(() => toValue(options.id), 'toolbar-link');
  const disabled = computed(() => toolbar.disabled.value || toValue(options.disabled) === true);

  const rovingItem = toolbar.roving.item({
    key: () => itemId.value,
    disabled: () => disabled.value,
  });

  const link = definePart(() => {
    const isDisabled = disabled.value;

    return {
      id: itemId.value,
      'aria-disabled': isDisabled ? true : undefined,
      tabindex: rovingItem.tabindex.value,
      'data-disabled': isDisabled ? '' : undefined,
      'data-orientation': toolbar.orientation.value,
      onClick: (event: MouseEvent) => {
        if (isDisabled)
          event.preventDefault();
      },
      onKeydown: (event: KeyboardEvent) => {
        if (event.key === 'Tab' && event.shiftKey) {
          toolbar.onItemShiftTab();
          return;
        }

        if (event.target !== event.currentTarget || isDisabled)
          return;

        if (event.key === ' ' && !event.ctrlKey && !event.altKey && !event.metaKey) {
          event.preventDefault();
          (event.currentTarget as HTMLElement | null)?.click();
          return;
        }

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
    parts: { link },
  };
}

export type UseToolbarLinkReturn = ReturnType<typeof useToolbarLink>;
