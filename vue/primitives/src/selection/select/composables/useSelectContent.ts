import type { Keymap } from '@robonen/vue';
import type { MaybeRefOrGetter } from 'vue';
import type { RovingAction } from '../../../core/behaviors/useRovingFocus';
import type { UsePopperContentOptions } from '../../../overlays/popper/composables/usePopperContent';
import type { UseSelectReturn } from './useSelect';
import { getActiveElement, hideOthers } from '@robonen/platform/browsers';
import { clamp, findTypeaheadMatch } from '@robonen/stdlib';
import { acquireFocusGuard, useBodyScrollLock } from '@robonen/vue';
import { computed, nextTick, onScopeDispose, onWatcherCleanup, readonly, shallowRef, toValue, watch } from 'vue';
import { useDismissable } from '../../../core/behaviors/useDismissable';
import { useFocusScope } from '../../../core/behaviors/useFocusScope';
import { usePresence } from '../../../core/behaviors/usePresence';
import { useRovingFocus } from '../../../core/behaviors/useRovingFocus';
import { definePart, mergeParts, useElement } from '../../../core/parts';
import { usePopperContent } from '../../../overlays/popper/composables/usePopperContent';
import { useNonce } from '../../../utilities/config-provider/useNonce';

export type SelectPosition = 'item-aligned' | 'popper';

export const CONTENT_MARGIN = 10;

const VIEWPORT_SCROLLBAR_CSS
  = '[data-primitives-select-viewport]{scrollbar-width:none;-ms-overflow-style:none;-webkit-overflow-scrolling:touch;}'
    + '[data-primitives-select-viewport]::-webkit-scrollbar{display:none;}';

let viewportStyleUsers = 0;
let viewportStyleEl: HTMLStyleElement | null = null;

function retainViewportStylesheet(nonce: string | undefined) {
  if (typeof document === 'undefined')
    return () => {};

  viewportStyleUsers++;
  if (!viewportStyleEl) {
    let existing = document.head.querySelector<HTMLStyleElement>('#primitives-select-viewport');
    if (!existing) {
      existing = document.createElement('style');
      existing.id = 'primitives-select-viewport';
      if (nonce)
        existing.nonce = nonce;
      existing.textContent = VIEWPORT_SCROLLBAR_CSS;
      document.head.append(existing);
    }
    viewportStyleEl = existing;
  }

  let released = false;
  return () => {
    if (released)
      return;
    released = true;
    viewportStyleUsers--;
    if (viewportStyleUsers <= 0) {
      viewportStyleUsers = 0;
      viewportStyleEl?.remove();
      viewportStyleEl = null;
    }
  };
}

interface WrapperPlacement {
  minWidth: string;
  left: string;
  right: string;
  top: string;
  bottom: string;
  height: string;
  minHeight: string;
  maxHeight: string;
  margin: string;
  justifyContent: string;
}

const EMPTY_PLACEMENT: WrapperPlacement = {
  minWidth: '',
  left: '',
  right: '',
  top: '',
  bottom: '',
  height: '',
  minHeight: '',
  maxHeight: '',
  margin: '',
  justifyContent: '',
};

const POPPER_CONTENT_STYLE = Object.freeze({
  display: 'flex',
  flexDirection: 'column' as const,
  outline: 'none',
  '--primitives-select-content-transform-origin': 'var(--popper-transform-origin)',
  '--primitives-select-content-available-width': 'var(--popper-available-width)',
  '--primitives-select-content-available-height': 'var(--popper-available-height)',
  '--primitives-select-trigger-width': 'var(--popper-anchor-width)',
  '--primitives-select-trigger-height': 'var(--popper-anchor-height)',
});

const ALIGNED_CONTENT_STYLE = Object.freeze({
  display: 'flex',
  flexDirection: 'column' as const,
  boxSizing: 'border-box' as const,
  maxHeight: '100%',
  outline: 'none',
});

export interface UseSelectContentOptions<V = unknown> extends Omit<UsePopperContentOptions, 'popper' | 'onPlaced'> {
  /** The select this popup belongs to (`useSelect`). */
  select: UseSelectReturn<V>;
  /** Positioning mode: MacOS `'item-aligned'` or floating `'popper'`. @default 'item-aligned' */
  position?: MaybeRefOrGetter<SelectPosition | undefined>;
  /** Keep mounted while closed for external animations. @default false */
  forceMount?: MaybeRefOrGetter<boolean | undefined>;
  /** Wrap keyboard navigation at the ends of the option list. @default false */
  loop?: MaybeRefOrGetter<boolean | undefined>;
  /** Block pointer events outside the open popup. @default `select.modal` */
  disableOutsidePointerEvents?: MaybeRefOrGetter<boolean | undefined>;
  /** Lock page scroll while open (`bodyLock` alias supported on the shell). @default `select.modal` */
  disableOutsideScroll?: MaybeRefOrGetter<boolean | undefined>;
  /** Key bindings for option navigation. */
  keymap?: MaybeRefOrGetter<Keymap<RovingAction> | undefined>;
  onPlaced?: () => void;
  onOpenAutoFocus?: (event: Event) => void;
  onCloseAutoFocus?: (event: Event) => void;
  onEscapeKeyDown?: (event: KeyboardEvent) => void;
  onPointerDownOutside?: (event: PointerEvent | MouseEvent) => void;
  onFocusOutside?: (event: FocusEvent) => void;
  onInteractOutside?: (event: PointerEvent | MouseEvent | FocusEvent) => void;
  onDismiss?: () => void;
}

/**
 * Floating listbox panel (`role="listbox"`) for `useSelect`: supports both
 * MacOS-style `'item-aligned'` centering (with collision clamping, RTL math,
 * and expand-on-scroll) and collision-aware `'popper'` placement, plus modal
 * isolation, roving focus, cycling typeahead, and exit animations.
 */
export function useSelectContent<V = unknown>(options: UseSelectContentOptions<V>) {
  const { select } = options;
  const wrapperElement = useElement<HTMLElement>();
  const element = useElement<HTMLElement>();
  const viewportElement = shallowRef<HTMLElement | null>(null);
  const selectedItemEl = shallowRef<HTMLElement | null>(null);
  const selectedItemTextEl = shallowRef<HTMLElement | null>(null);
  const firstEnabledItemEl = shallowRef<HTMLElement | null>(null);

  const positionMode = computed<SelectPosition>(() => toValue(options.position) ?? 'item-aligned');
  const isPopper = computed(() => positionMode.value === 'popper');

  const presence = usePresence(select.open);
  const rendered = computed(() => presence.isPresent.value || toValue(options.forceMount) === true);
  onScopeDispose(select.registerPresence(() => presence.isPresent.value));

  const active = computed(() => (select.open.value ? element.el.value : null));
  const modal = computed(() => select.modal.value);
  const disableOutsideEvents = computed(() => toValue(options.disableOutsidePointerEvents) ?? modal.value);
  const lockScroll = computed(() => toValue(options.disableOutsideScroll) ?? modal.value);

  const isPositioned = shallowRef(false);
  const shouldExpandOnScroll = shallowRef(false);
  const alignedZIndex = shallowRef('');
  let shouldRepositionOnScrollBtn = true;
  let autoFocusPrevented = false;

  watch(active, (el) => {
    select.contentElement.value = el;
    if (!el) {
      isPositioned.value = false;
      shouldExpandOnScroll.value = false;
      shouldRepositionOnScrollBtn = true;
      autoFocusPrevented = false;
      selectedItemEl.value = null;
      selectedItemTextEl.value = null;
      firstEnabledItemEl.value = null;
    }
  }, { flush: 'sync' });

  onScopeDispose(() => {
    if (select.contentElement.value === element.el.value)
      select.contentElement.value = null;
  });

  // Popper mode --------------------------------------------------------------

  const popperContent = usePopperContent({
    ...options,
    popper: select.popper,
    side: () => toValue(options.side) ?? 'bottom',
    sideOffset: () => toValue(options.sideOffset) ?? 4,
    align: () => toValue(options.align) ?? 'start',
    onPlaced: () => {
      if (isPopper.value) {
        isPositioned.value = true;
        options.onPlaced?.();
      }
    },
  });

  // Item-aligned mode --------------------------------------------------------

  function itemTextOf(itemEl: HTMLElement | null): HTMLElement | null {
    const id = itemEl?.getAttribute('aria-labelledby');
    return id ? (itemEl?.ownerDocument.getElementById(id) ?? null) : null;
  }

  function commitWrapperPlacement(wrapper: HTMLElement, placement: Partial<WrapperPlacement>) {
    Object.assign(wrapper.style, EMPTY_PLACEMENT, placement);
  }

  function placeItemAligned() {
    if (isPopper.value || !select.open.value)
      return;

    const trigger = select.triggerElement.value;
    const valueNode = select.valueElement.value;
    const wrapper = wrapperElement.el.value;
    const content = element.el.value;
    const viewport = viewportElement.value;
    const anchorItem = selectedItemEl.value ?? firstEnabledItemEl.value;
    const anchorText = (selectedItemEl.value ? selectedItemTextEl.value : null) ?? itemTextOf(anchorItem) ?? anchorItem;

    if (!trigger || !wrapper || !content) {
      isPositioned.value = true;
      options.onPlaced?.();
      return;
    }

    const win = content.ownerDocument.defaultView ?? globalThis.window;
    const winW = win?.innerWidth ?? 1024;
    const winH = win?.innerHeight ?? 768;

    if (!viewport || !valueNode || !anchorItem || !anchorText) {
      const rect = trigger.getBoundingClientRect();
      const rightEdge = winW - CONTENT_MARGIN;
      commitWrapperPlacement(wrapper, {
        minWidth: `${rect.width}px`,
        left: `${clamp(rect.left, CONTENT_MARGIN, Math.max(CONTENT_MARGIN, rightEdge - rect.width))}px`,
        top: `${rect.bottom}px`,
        maxHeight: `${Math.max(0, winH - rect.bottom - CONTENT_MARGIN)}px`,
      });
      isPositioned.value = true;
      options.onPlaced?.();
      return;
    }

    // Batch all layout reads before mutating wrapper.style.
    const triggerRect = trigger.getBoundingClientRect();
    const contentRect = content.getBoundingClientRect();
    const valueNodeRect = valueNode.getBoundingClientRect();
    const itemTextRect = anchorText.getBoundingClientRect();

    const items = Array.from(viewport.querySelectorAll<HTMLElement>('[data-primitives-select-item]'));
    const itemsHeight = viewport.scrollHeight;
    const viewportOffsetTop = viewport.offsetTop;
    const viewportOffsetHeight = viewport.offsetHeight;
    const contentClientHeight = content.clientHeight;
    const selectedItemHeight = anchorItem.offsetHeight;
    const selectedItemOffsetTop = anchorItem.offsetTop;

    const contentStyles = win.getComputedStyle(content);
    const contentBorderTop = Number.parseInt(contentStyles.borderTopWidth, 10) || 0;
    const contentPadTop = Number.parseInt(contentStyles.paddingTop, 10) || 0;
    const contentBorderBottom = Number.parseInt(contentStyles.borderBottomWidth, 10) || 0;
    const contentPadBottom = Number.parseInt(contentStyles.paddingBottom, 10) || 0;
    alignedZIndex.value = contentStyles.zIndex !== 'auto' ? contentStyles.zIndex : '';

    const viewportStyles = win.getComputedStyle(viewport);
    const viewportPadTop = Number.parseInt(viewportStyles.paddingTop, 10) || 0;
    const viewportPadBottom = Number.parseInt(viewportStyles.paddingBottom, 10) || 0;

    const placement: Partial<WrapperPlacement> = {};
    const availableHeight = Math.max(0, winH - CONTENT_MARGIN * 2);

    if (select.dir.value !== 'rtl') {
      const itemTextOffset = itemTextRect.left - contentRect.left;
      const left = valueNodeRect.left - itemTextOffset;
      const leftDelta = triggerRect.left - left;
      const minContentWidth = Math.max(triggerRect.width, triggerRect.width + leftDelta);
      const contentWidth = Math.max(minContentWidth, contentRect.width);
      const rightEdge = winW - CONTENT_MARGIN;

      placement.minWidth = `${minContentWidth}px`;
      placement.left = `${clamp(left, CONTENT_MARGIN, Math.max(CONTENT_MARGIN, rightEdge - contentWidth))}px`;
    }
    else {
      const itemTextOffset = contentRect.right - itemTextRect.right;
      const right = winW - valueNodeRect.right - itemTextOffset;
      const rightDelta = winW - triggerRect.right - right;
      const minContentWidth = Math.max(triggerRect.width, triggerRect.width + rightDelta);
      const contentWidth = Math.max(minContentWidth, contentRect.width);
      const leftEdge = winW - CONTENT_MARGIN;

      placement.minWidth = `${minContentWidth}px`;
      placement.right = `${clamp(right, CONTENT_MARGIN, Math.max(CONTENT_MARGIN, leftEdge - contentWidth))}px`;
    }

    const fullContentHeight = contentBorderTop + contentPadTop + itemsHeight + contentPadBottom + contentBorderBottom;
    const topEdgeToTriggerMid = triggerRect.top + triggerRect.height / 2 - CONTENT_MARGIN;
    const triggerMidToBottomEdge = availableHeight - topEdgeToTriggerMid;

    const halfItem = selectedItemHeight / 2;
    const itemOffsetMid = selectedItemOffsetTop + halfItem;
    const contentTopToItemMid = contentBorderTop + contentPadTop + itemOffsetMid;
    const itemMidToContentBottom = fullContentHeight - contentTopToItemMid;

    let scrollTop: number | undefined;

    if (contentTopToItemMid <= topEdgeToTriggerMid) {
      const isLast = anchorItem === items.at(-1);
      const viewportOffsetBottom = Math.max(0, contentClientHeight - viewportOffsetTop - viewportOffsetHeight);
      const clampedBottom = Math.max(
        triggerMidToBottomEdge,
        halfItem + (isLast ? viewportPadBottom : 0) + viewportOffsetBottom + contentBorderBottom,
      );
      placement.bottom = '0px';
      placement.height = `${contentTopToItemMid + clampedBottom}px`;
    }
    else {
      const isFirst = anchorItem === items[0];
      const clampedTop = Math.max(
        topEdgeToTriggerMid,
        contentBorderTop + viewportOffsetTop + (isFirst ? viewportPadTop : 0) + halfItem,
      );
      placement.top = '0px';
      placement.height = `${clampedTop + itemMidToContentBottom}px`;
      scrollTop = contentTopToItemMid - topEdgeToTriggerMid + viewportOffsetTop;
    }

    placement.margin = `${CONTENT_MARGIN}px 0`;
    placement.minHeight = `${Math.min(selectedItemHeight * 5, fullContentHeight)}px`;
    placement.maxHeight = `${availableHeight}px`;

    commitWrapperPlacement(wrapper, placement);
    if (scrollTop !== undefined)
      viewport.scrollTop = scrollTop;

    isPositioned.value = true;
    options.onPlaced?.();

    if (typeof requestAnimationFrame === 'function')
      requestAnimationFrame(() => { shouldExpandOnScroll.value = true; });
    else
      shouldExpandOnScroll.value = true;
  }

  watch(
    () => [isPopper.value, select.open.value, element.el.value, wrapperElement.el.value, select.triggerElement.value] as const,
    ([popperOn, isOpen, contentEl, wrapperEl, triggerEl], _prev, onCleanup) => {
      if (popperOn || !isOpen || !contentEl || !wrapperEl)
        return;

      void nextTick(() => {
        placeItemAligned();
      });

      let ro: ResizeObserver | undefined;
      if (triggerEl && typeof ResizeObserver !== 'undefined') {
        ro = new ResizeObserver(() => placeItemAligned());
        ro.observe(triggerEl);
      }

      const win = contentEl.ownerDocument.defaultView;
      const onResize = () => placeItemAligned();
      win?.addEventListener('resize', onResize);

      onCleanup(() => {
        ro?.disconnect();
        win?.removeEventListener('resize', onResize);
      });
    },
    { immediate: true, flush: 'post' },
  );

  // Roving focus & typeahead -------------------------------------------------

  const roving = useRovingFocus<symbol>({
    orientation: 'vertical',
    dir: select.dir,
    loop: () => toValue(options.loop) === true,
    keymap: () => toValue(options.keymap),
  });

  const enabledItems = () => roving.entries().filter(entry => !entry.disabled && entry.element).map(entry => entry.element!);

  function focusSelectedOrFirst() {
    const candidates = [selectedItemEl.value, firstEnabledItemEl.value, enabledItems()[0], element.el.value];
    for (const candidate of candidates) {
      if (!candidate)
        continue;
      const before = getActiveElement();
      candidate.focus({ preventScroll: true });
      if (getActiveElement() === candidate || getActiveElement() !== before)
        return;
    }
  }

  watch(isPositioned, (placed) => {
    if (placed && select.open.value && !autoFocusPrevented)
      focusSelectedOrFirst();
  });

  function onScrollUpButtonMounted() {
    if (!isPopper.value && shouldRepositionOnScrollBtn) {
      shouldRepositionOnScrollBtn = false;
      placeItemAligned();
      if (!autoFocusPrevented)
        focusSelectedOrFirst();
    }
  }

  const search = shallowRef('');
  let searchTimer: ReturnType<typeof setTimeout> | undefined;
  const isTypingAhead = computed(() => search.value !== '');

  function resetSearch() {
    clearTimeout(searchTimer);
    search.value = '';
  }

  onScopeDispose(() => {
    clearTimeout(searchTimer);
  });

  function typeahead(char: string) {
    search.value += char;
    clearTimeout(searchTimer);
    searchTimer = setTimeout(resetSearch, 1000);

    const items = enabledItems();
    if (items.length === 0)
      return;

    const activeEl = getActiveElement() as HTMLElement | null;
    const current = activeEl && items.includes(activeEl) ? activeEl : items.find(item => item.hasAttribute('data-highlighted'));
    const match = findTypeaheadMatch(items, search.value, current, item =>
      item.dataset['primitivesSelectText'] ?? item.textContent?.trim() ?? '');
    match?.focus({ preventScroll: true });
  }

  // Focus scope, dismissable & modal isolation -------------------------------

  const focusScope = useFocusScope({
    element: active,
    trapped: () => modal.value && select.open.value,
    loop: () => toValue(options.loop) === true,
    onMountAutoFocus: (event) => {
      options.onOpenAutoFocus?.(event);
      if (event.defaultPrevented) {
        autoFocusPrevented = true;
        return;
      }
      autoFocusPrevented = false;
      // Wait for positioning (`watch(isPositioned)`) to focus the selected option without scroll jumps.
      event.preventDefault();
      element.el.value?.focus({ preventScroll: true });
    },
    onUnmountAutoFocus: (event) => {
      options.onCloseAutoFocus?.(event);
      if (event.defaultPrevented)
        return;
      event.preventDefault();
      select.triggerElement.value?.focus({ preventScroll: true });
    },
  });

  const dismissable = useDismissable({
    element: active,
    disableOutsidePointerEvents: () => disableOutsideEvents.value && select.open.value,
    onEscapeKeyDown: event => options.onEscapeKeyDown?.(event),
    onPointerDownOutside: (event) => {
      const target = event.target as Node | null;
      if (target && select.triggerElement.value?.contains(target))
        event.preventDefault();
      options.onPointerDownOutside?.(event);
    },
    onFocusOutside: (event) => {
      if (modal.value)
        event.preventDefault();
      options.onFocusOutside?.(event);
    },
    onInteractOutside: event => options.onInteractOutside?.(event),
    onDismiss: (reason, event) => {
      options.onDismiss?.();
      select.setOpen(false, { reason, source: 'user', event });
    },
  });

  watch(() => (modal.value && active.value ? [active.value, ...(select.triggerElement.value ? [select.triggerElement.value] : [])] : null), (targets) => {
    if (targets && targets.length > 0)
      onWatcherCleanup(hideOthers(targets));
  }, { immediate: true, flush: 'post' });

  watch(() => modal.value && select.open.value && active.value !== null, (isOpenModal) => {
    if (isOpenModal)
      onWatcherCleanup(acquireFocusGuard());
  }, { immediate: true, flush: 'post' });

  watch(() => lockScroll.value && select.open.value && active.value !== null, (locked) => {
    if (locked)
      onWatcherCleanup(useBodyScrollLock());
  }, { immediate: true, flush: 'post' });

  function onKeydown(event: KeyboardEvent) {
    focusScope.onKeydown(event);

    if (event.key === 'Tab') {
      event.preventDefault();
      return;
    }

    if (event.defaultPrevented)
      return;

    const target = event.target as HTMLElement;
    const contentEl = event.currentTarget as HTMLElement;
    const hasModifier = event.ctrlKey || event.altKey || event.metaKey;

    if (!hasModifier && event.key.length === 1) {
      if (isTypingAhead.value && event.key === ' ') {
        typeahead(' ');
        event.preventDefault();
        return;
      }
      if (event.key !== ' ') {
        typeahead(event.key);
        return;
      }
    }

    // If focus is currently on the listbox container itself, direct arrows/Home/End into items.
    if (target === contentEl) {
      const items = enabledItems();
      if (items.length === 0)
        return;
      if (event.key === 'ArrowDown' || event.key === 'Home' || event.key === 'PageUp') {
        event.preventDefault();
        items[0]?.focus({ preventScroll: true });
      }
      else if (event.key === 'ArrowUp' || event.key === 'End' || event.key === 'PageDown') {
        event.preventDefault();
        items.at(-1)?.focus({ preventScroll: true });
      }
    }
  }

  function registerItemAnchor(el: HTMLElement | null, isSelected: boolean, isDisabled: boolean) {
    if (isDisabled)
      return;
    if (el && !firstEnabledItemEl.value)
      firstEnabledItemEl.value = el;
    else if (!el && firstEnabledItemEl.value && !firstEnabledItemEl.value.isConnected)
      firstEnabledItemEl.value = null;

    if (isSelected)
      selectedItemEl.value = el;
  }

  function registerItemTextAnchor(el: HTMLElement | null, isSelected: boolean) {
    if (isSelected)
      selectedItemTextEl.value = el;
  }

  const focusContent = () => {
    element.el.value?.focus({ preventScroll: true });
  };

  // Parts --------------------------------------------------------------------

  const popperWrapperRef = popperContent.parts.wrapper.value.ref;
  const setWrapperRef = (val: unknown) => {
    wrapperElement.setRef(val);
    if (isPopper.value)
      popperWrapperRef?.(val);
  };

  const popperContentRef = popperContent.parts.content.value.ref;
  const setContentRef = (val: unknown) => {
    element.setRef(val);
    presence.setRef(val);
    if (isPopper.value)
      popperContentRef?.(val);
  };

  const wrapper = definePart(() => {
    if (isPopper.value)
      return popperContent.parts.wrapper.value;

    return {
      'data-primitives-select-content-wrapper': '',
      style: {
        display: 'flex',
        flexDirection: 'column' as const,
        position: 'fixed' as const,
        zIndex: alignedZIndex.value || undefined,
      },
    };
  }, setWrapperRef);

  const content = definePart(() => {
    const base: Record<string, unknown> = {
      id: select.contentId.value,
      role: 'listbox',
      'aria-multiselectable': select.multiple.value || undefined,
      'aria-labelledby': select.triggerId.value,
      dir: select.dir.value,
      tabindex: focusScope.tabindex,
      'data-state': select.open.value ? 'open' : 'closed',
      'data-position': positionMode.value,
      'data-primitives-select-content': '',
      style: [isPopper.value ? POPPER_CONTENT_STYLE : ALIGNED_CONTENT_STYLE, dismissable.style.value],
      onContextmenu: (event: MouseEvent) => {
        event.preventDefault();
      },
      onKeydown,
      onBlur: (event: FocusEvent) => {
        if (!element.el.value?.contains(event.relatedTarget as Node | null))
          resetSearch();
      },
    };

    return isPopper.value
      ? mergeParts(popperContent.parts.content.value, base)
      : base;
  }, setContentRef);

  return {
    select,
    position: positionMode,
    isPopper,
    rendered,
    isPositioned: readonly(isPositioned),
    isTypingAhead,
    shouldExpandOnScroll,
    roving,
    popper: popperContent,
    wrapperElement: wrapperElement.el,
    element: element.el,
    viewportElement,
    focusContent,
    focusSelectedOrFirst,
    registerItemAnchor,
    registerItemTextAnchor,
    onScrollUpButtonMounted,
    parts: { wrapper, content },
  };
}

export type UseSelectContentReturn<V = unknown> = ReturnType<typeof useSelectContent<V>>;

export interface UseSelectViewportOptions {
  /** The select content this viewport scrolls (`useSelectContent`). */
  content: UseSelectContentReturn<unknown>;
  /** Optional CSP `nonce` for the injected scrollbar-hiding `<style>` tag. */
  nonce?: MaybeRefOrGetter<string | undefined>;
}

const VIEWPORT_STYLE = Object.freeze({
  position: 'relative' as const,
  flex: 1,
  overflow: 'hidden auto',
  maxHeight: 'var(--primitives-select-content-available-height, 300px)',
});

/**
 * Scrollable inner region (`role="presentation"`) of `SelectContent`: injects
 * a reference-counted scrollbar-hiding `<style>` tag into `<head>` (with CSP
 * `nonce` support) and grows the item-aligned panel on scroll.
 */
export function useSelectViewport(options: UseSelectViewportOptions) {
  const { content } = options;
  const element = useElement<HTMLElement>();
  const nonce = useNonce(() => toValue(options.nonce));

  const releaseStyle = retainViewportStylesheet(nonce.value);
  onScopeDispose(() => {
    releaseStyle();
    if (content.viewportElement.value === element.el.value)
      content.viewportElement.value = null;
  });

  watch(element.el, (el) => {
    content.viewportElement.value = el;
  }, { immediate: true, flush: 'sync' });

  let prevScrollTop = 0;

  const viewport = definePart(() => ({
    role: 'presentation',
    'data-primitives-select-viewport': '',
    style: VIEWPORT_STYLE,
    onScroll: (event: Event) => {
      const vp = event.currentTarget as HTMLElement;
      const wrapper = content.wrapperElement.value;
      if (!content.isPopper.value && content.shouldExpandOnScroll.value && wrapper) {
        const scrolledBy = Math.abs(prevScrollTop - vp.scrollTop);
        if (scrolledBy > 0) {
          const winH = vp.ownerDocument.defaultView?.innerHeight ?? 768;
          const availableHeight = Math.max(0, winH - CONTENT_MARGIN * 2);
          const cssMinH = Number.parseFloat(wrapper.style.minHeight) || 0;
          const cssH = Number.parseFloat(wrapper.style.height) || 0;
          const prevH = Math.max(cssMinH, cssH);

          if (prevH < availableHeight) {
            const nextH = prevH + scrolledBy;
            const clampedH = Math.min(availableHeight, nextH);
            const diff = nextH - clampedH;
            wrapper.style.height = `${clampedH}px`;
            if (wrapper.style.bottom === '0px') {
              vp.scrollTop = diff > 0 ? diff : 0;
              wrapper.style.justifyContent = 'flex-end';
            }
          }
        }
      }
      prevScrollTop = vp.scrollTop;
    },
  }), element.setRef);

  return {
    element: element.el,
    parts: { viewport },
  };
}

export type UseSelectViewportReturn = ReturnType<typeof useSelectViewport>;

export interface UseSelectScrollButtonOptions {
  /** The select content whose viewport to scroll (`useSelectContent`). */
  content: UseSelectContentReturn<unknown>;
  /** Scroll direction: `'up'` (`-1`) or `'down'` (`1`). */
  direction: 'up' | 'down';
}

const SCROLL_BTN_STYLE = Object.freeze({
  cursor: 'default',
  flexShrink: 0,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
});

/**
 * Hover-driven `requestAnimationFrame` auto-scroll button (`aria-hidden="true"`)
 * for `SelectViewport`, visible only while content overflows in `direction`.
 */
export function useSelectScrollButton(options: UseSelectScrollButtonOptions) {
  const { content, direction } = options;
  const element = useElement<HTMLElement>();
  const canScroll = shallowRef(false);
  const delta = direction === 'up' ? -8 : 8;
  let rafId: number | null = null;

  function stopAutoScroll() {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function updateCanScroll() {
    const vp = content.viewportElement.value;
    if (!vp) {
      canScroll.value = false;
      stopAutoScroll();
      return;
    }
    const next = direction === 'up'
      ? vp.scrollTop > 0
      : vp.scrollHeight - vp.scrollTop > vp.clientHeight + 1;
    canScroll.value = next;
    if (!next)
      stopAutoScroll();
  }

  function startAutoScroll() {
    stopAutoScroll();
    const vp = content.viewportElement.value;
    if (!vp)
      return;
    const step = () => {
      vp.scrollTop += delta;
      updateCanScroll();
      if (canScroll.value)
        rafId = requestAnimationFrame(step);
    };
    rafId = requestAnimationFrame(step);
  }

  watch(
    () => [content.viewportElement.value, content.isPositioned.value] as const,
    ([vp], _prev, onCleanup) => {
      updateCanScroll();
      if (!vp)
        return;

      vp.addEventListener('scroll', updateCanScroll, { passive: true });
      let ro: ResizeObserver | undefined;
      if (typeof ResizeObserver !== 'undefined') {
        ro = new ResizeObserver(updateCanScroll);
        ro.observe(vp);
      }

      onCleanup(() => {
        vp.removeEventListener('scroll', updateCanScroll);
        ro?.disconnect();
      });
    },
    { immediate: true, flush: 'post' },
  );

  watch(element.el, (el) => {
    if (el && direction === 'up')
      content.onScrollUpButtonMounted();
  });

  onScopeDispose(stopAutoScroll);

  const button = definePart(() => ({
    'aria-hidden': 'true',
    'data-primitives-select-scroll-button': direction,
    style: SCROLL_BTN_STYLE,
    onPointerenter: startAutoScroll,
    onPointerleave: stopAutoScroll,
  }), element.setRef);

  return {
    rendered: readonly(canScroll),
    element: element.el,
    parts: { button },
  };
}

export type UseSelectScrollButtonReturn = ReturnType<typeof useSelectScrollButton>;
