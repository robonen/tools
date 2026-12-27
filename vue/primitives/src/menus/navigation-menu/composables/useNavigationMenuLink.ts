import type { MaybeRefOrGetter } from 'vue';
import type { UseNavigationMenuReturn } from './useNavigationMenu';
import type { UseNavigationMenuContentReturn } from './useNavigationMenuContent';
import { useId } from '@robonen/vue';
import { computed, toValue } from 'vue';
import { definePart, useElement } from '../../../core/parts';
import { COLLECTION_ITEM_ATTR, EVENT_ROOT_CONTENT_DISMISS, LINK_SELECT_EVENT } from './context';

export interface UseNavigationMenuLinkOptions {
  /** Surrounding navigation menu (optional; enables roving focus for top-level bar links). */
  menu?: UseNavigationMenuReturn | null;
  /** Surrounding content panel (`null` when the link sits directly in the top-level list). */
  content?: UseNavigationMenuContentReturn | null;
  /** Marks the link as the current page (`aria-current="page"`, `data-active`). @default false */
  active?: MaybeRefOrGetter<boolean | undefined>;
  /** Disables the link. @default false */
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  /**
   * Fired when the link is clicked. Call `event.preventDefault()` to keep the
   * open navigation menu from closing; `event.detail.originalEvent` holds the
   * originating click.
   */
  onSelect?: (event: CustomEvent<{ originalEvent: Event }>) => void;
}

/**
 * A navigable link (`<a>`) placed either directly in a `NavigationMenuList`
 * (where it participates in the bar's roving focus) or inside a
 * `NavigationMenuContent` panel (where arrow keys navigate across it and
 * clicking it dismisses the open menu unless `onSelect` calls
 * `preventDefault()`).
 */
export function useNavigationMenuLink(options: UseNavigationMenuLinkOptions = {}) {
  const menu = options.menu ?? null;
  const inContent = Boolean(options.content);
  const active = computed(() => toValue(options.active) === true);
  const disabled = computed(() => toValue(options.disabled) === true);

  const linkKey = useId(undefined, 'navigation-menu-link');
  const rovingItem = menu && !inContent
    ? menu.roving.item({ key: () => linkKey.value, disabled: () => disabled.value })
    : null;
  const fallbackEl = useElement<HTMLElement>();
  const element = rovingItem ? rovingItem.element : fallbackEl.el;
  const setRef = rovingItem ? rovingItem.ref : fallbackEl.setRef;

  const link = definePart(() => ({
    'aria-current': active.value ? 'page' : undefined,
    'aria-disabled': disabled.value ? true : undefined,
    tabindex: rovingItem ? rovingItem.tabindex.value : undefined,
    'data-active': active.value ? '' : undefined,
    'data-disabled': disabled.value ? '' : undefined,
    [COLLECTION_ITEM_ATTR]: '',
    onClick: (event: MouseEvent) => {
      if (disabled.value) {
        event.preventDefault();
        return;
      }

      const currentTarget = event.currentTarget as HTMLElement | null;
      if (!currentTarget)
        return;

      const selectEvent = new CustomEvent<{ originalEvent: Event }>(LINK_SELECT_EVENT, {
        bubbles: true,
        cancelable: true,
        detail: { originalEvent: event },
      });

      if (options.onSelect) {
        currentTarget.addEventListener(
          LINK_SELECT_EVENT,
          e => options.onSelect?.(e as CustomEvent<{ originalEvent: Event }>),
          { once: true },
        );
      }

      currentTarget.dispatchEvent(selectEvent);

      if (!selectEvent.defaultPrevented && !event.metaKey) {
        const dismissEvent = new CustomEvent(EVENT_ROOT_CONTENT_DISMISS, {
          bubbles: true,
          cancelable: true,
        });
        (event.target ?? currentTarget).dispatchEvent(dismissEvent);
      }
    },
    onKeydown: rovingItem
      ? (event: KeyboardEvent) => {
          if (!disabled.value)
            rovingItem.onKeydown(event);
        }
      : undefined,
    onFocus: rovingItem?.onFocus,
    onBlur: rovingItem?.onBlur,
  }), setRef);

  return {
    active,
    disabled,
    element,
    parts: { link },
  };
}

export type UseNavigationMenuLinkReturn = ReturnType<typeof useNavigationMenuLink>;
