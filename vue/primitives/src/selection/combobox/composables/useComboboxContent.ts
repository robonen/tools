import type { UseVirtualListOptions } from '@robonen/vue';
import type { MaybeRefOrGetter } from 'vue';
import type { UsePopperContentOptions } from '../../../overlays/popper/composables/usePopperContent';
import type { ComboboxMembership, ComboboxMoveStep, UseComboboxReturn } from './useCombobox';
import { hideOthers } from '@robonen/platform/browsers';
import { acquireFocusGuard, useBodyScrollLock, useVirtualList } from '@robonen/vue';
import { computed, nextTick, onScopeDispose, onWatcherCleanup, shallowRef, toValue, watch } from 'vue';
import { useDismissable } from '../../../core/behaviors/useDismissable';
import { useFocusScope } from '../../../core/behaviors/useFocusScope';
import { usePresence } from '../../../core/behaviors/usePresence';
import { definePart, mergeParts, useElement } from '../../../core/parts';
import { usePopperContent } from '../../../overlays/popper/composables/usePopperContent';
import { useConfig, useNonce } from '../../../utilities/config-provider';
import { foldAccents, isTruthy } from './filter';

export type ComboboxPosition = 'popper' | 'inline';

const POPPER_CONTENT_STYLE = Object.freeze({
  display: 'flex',
  flexDirection: 'column' as const,
  outline: 'none',
  '--primitives-combobox-content-transform-origin': 'var(--popper-transform-origin)',
  '--primitives-combobox-content-available-width': 'var(--popper-available-width)',
  '--primitives-combobox-content-available-height': 'var(--popper-available-height)',
  '--primitives-combobox-trigger-width': 'var(--popper-anchor-width)',
  '--primitives-combobox-trigger-height': 'var(--popper-anchor-height)',
});

const INLINE_CONTENT_STYLE = Object.freeze({
  display: 'flex',
  flexDirection: 'column' as const,
  outline: 'none',
});

const HIDDEN_DISPLAY_STYLE = Object.freeze({
  display: 'none',
});

export interface UseComboboxContentOptions extends Omit<UsePopperContentOptions, 'popper'> {
  /** The combobox this popup belongs to (`useCombobox`). */
  combobox: ComboboxMembership;
  /** Positioning mode: floating `'popper'` or static `'inline'`. @default 'popper' */
  position?: MaybeRefOrGetter<ComboboxPosition | undefined>;
  /** Keep mounted while closed for external animations. @default false */
  forceMount?: MaybeRefOrGetter<boolean | undefined>;
  /** Hide the popup (`display: none`) when zero options match the filter. @default false */
  hideWhenEmpty?: MaybeRefOrGetter<boolean | undefined>;
  /** Block pointer events outside the open popup and isolate background from AT. @default false */
  disableOutsidePointerEvents?: MaybeRefOrGetter<boolean | undefined>;
  /** Lock page body scroll while open. @default false */
  bodyLock?: MaybeRefOrGetter<boolean | undefined>;
  /** Alias for `bodyLock`. @default false */
  disableOutsideScroll?: MaybeRefOrGetter<boolean | undefined>;
  onCloseAutoFocus?: (event: Event) => void;
  onEscapeKeyDown?: (event: KeyboardEvent) => void;
  onPointerDownOutside?: (event: PointerEvent | MouseEvent) => void;
  onFocusOutside?: (event: FocusEvent) => void;
  onInteractOutside?: (event: PointerEvent | MouseEvent | FocusEvent) => void;
}

/**
 * Popup `role="listbox"` container of a combobox: coordinates `usePresence`,
 * `'popper'` or `'inline'` placement, non-trapping `useFocusScope` (keeping
 * focus on `ComboboxInput`), `useDismissable` with anchor/input/trigger
 * exclusion, portaled focus guards, optional `bodyLock` and
 * `disableOutsidePointerEvents`, and `hideWhenEmpty` / `data-empty`.
 */
export function useComboboxContent(options: UseComboboxContentOptions) {
  const { combobox } = options;
  const wrapperElement = useElement<HTMLElement>();
  const element = useElement<HTMLElement>();
  const viewportElement = shallowRef<HTMLElement | null>(null);

  const position = computed<ComboboxPosition>(() => toValue(options.position) ?? 'popper');
  const isPopper = computed(() => position.value === 'popper');
  const blockOutsidePointer = computed(() => isTruthy(toValue(options.disableOutsidePointerEvents)));
  const lockScroll = computed(() =>
    isTruthy(toValue(options.bodyLock) ?? toValue(options.disableOutsideScroll)));
  const hideWhenEmpty = computed(() => isTruthy(toValue(options.hideWhenEmpty)));
  const isEmpty = computed(() => combobox.filteredCount.value === 0);

  const presence = usePresence(combobox.open);
  const rendered = computed(() => presence.isPresent.value || isTruthy(toValue(options.forceMount)));
  onScopeDispose(combobox.registerPresence(() => presence.isPresent.value));
  const active = computed(() => (combobox.open.value ? element.el.value : null));

  watch(active, (el) => {
    combobox.contentElement.value = el;
  }, { immediate: true, flush: 'sync' });

  onScopeDispose(() => {
    if (combobox.contentElement.value === element.el.value)
      combobox.contentElement.value = null;
  });

  const popperContent = usePopperContent({
    ...options,
    popper: combobox.popper,
    open: () => isPopper.value && rendered.value,
    side: () => toValue(options.side) ?? 'bottom',
    sideOffset: () => toValue(options.sideOffset) ?? 4,
    align: () => toValue(options.align) ?? 'start',
    dir: combobox.dir,
  });

  const focusScope = useFocusScope({
    element: active,
    trapped: false,
    loop: false,
    onMountAutoFocus: (event) => {
      // Focus belongs to ComboboxInput while the listbox opens.
      event.preventDefault();
    },
    onUnmountAutoFocus: (event) => {
      options.onCloseAutoFocus?.(event);
      event.preventDefault();
    },
  });

  const dismissable = useDismissable({
    element: active,
    enabled: () => combobox.open.value,
    disableOutsidePointerEvents: blockOutsidePointer,
    onEscapeKeyDown: options.onEscapeKeyDown,
    onPointerDownOutside: options.onPointerDownOutside,
    onFocusOutside: options.onFocusOutside,
    onInteractOutside: (event) => {
      const target = event.target as Node | null;
      if (
        target
        && (combobox.anchorElement.value?.contains(target)
          || combobox.inputElement.value?.contains(target)
          || combobox.triggerElement.value?.contains(target))
      ) {
        event.preventDefault();
      }
      options.onInteractOutside?.(event);
    },
    onDismiss: (reason, event) => {
      combobox.setOpen(false, {
        reason: reason === 'escape' ? 'escape' : 'outside',
        source: 'user',
        event,
      });
    },
  });

  watch(
    () => combobox.open.value && isPopper.value && active.value !== null,
    (shouldGuard) => {
      if (shouldGuard)
        onWatcherCleanup(acquireFocusGuard());
    },
    { immediate: true, flush: 'post' },
  );

  const { scrollBody } = useConfig();

  watch(
    () => lockScroll.value && combobox.open.value && active.value !== null,
    (locked) => {
      if (locked)
        onWatcherCleanup(useBodyScrollLock(scrollBody.value));
    },
    { immediate: true, flush: 'post' },
  );

  watch(
    () => {
      if (!blockOutsidePointer.value || !combobox.open.value || !active.value)
        return null;
      return [
        active.value,
        combobox.anchorElement.value,
        combobox.inputElement.value,
        combobox.triggerElement.value,
      ].filter((el): el is HTMLElement => el !== null);
    },
    (targets) => {
      if (targets && targets.length > 0)
        onWatcherCleanup(hideOthers(targets));
    },
    { immediate: true, flush: 'post' },
  );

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
    const hideStyle = hideWhenEmpty.value && isEmpty.value ? HIDDEN_DISPLAY_STYLE : undefined;
    if (isPopper.value) {
      return hideStyle
        ? mergeParts(popperContent.parts.wrapper.value, { style: hideStyle })
        : popperContent.parts.wrapper.value;
    }
    return {
      'data-primitives-combobox-content-wrapper': '',
      style: hideStyle,
    };
  }, setWrapperRef);

  const content = definePart(() => {
    const hideStyle = hideWhenEmpty.value && isEmpty.value ? HIDDEN_DISPLAY_STYLE : undefined;
    const base: Record<string, unknown> = {
      id: combobox.contentId.value,
      role: isEmpty.value ? 'region' : 'listbox',
      'aria-label': isEmpty.value ? 'Suggestions' : undefined,
      'aria-multiselectable': !isEmpty.value && combobox.multiple.value ? true : undefined,
      dir: combobox.dir.value,
      tabindex: focusScope.tabindex,
      'data-state': combobox.open.value ? 'open' : 'closed',
      'data-empty': isEmpty.value ? '' : undefined,
      'data-position': position.value,
      'data-primitives-combobox-content': '',
      style: [
        isPopper.value ? POPPER_CONTENT_STYLE : INLINE_CONTENT_STYLE,
        dismissable.style.value,
        hideStyle,
      ],
    };

    return isPopper.value
      ? mergeParts(popperContent.parts.content.value, base)
      : base;
  }, setContentRef);

  return {
    combobox,
    position,
    isPopper,
    isEmpty,
    rendered,
    popper: popperContent,
    wrapperElement: wrapperElement.el,
    element: element.el,
    viewportElement,
    parts: {
      wrapper,
      content,
      liveRegion: combobox.parts.liveRegion,
    },
  };
}

export type UseComboboxContentReturn = ReturnType<typeof useComboboxContent>;

export interface UseComboboxViewportOptions {
  /** The combobox content (`useComboboxContent`). */
  content: UseComboboxContentReturn;
  /** Optional CSP `nonce` for the scrollbar-hiding `<style>` tag (falls back to `ConfigProvider`). */
  nonce?: MaybeRefOrGetter<string | undefined>;
}

const VIEWPORT_STYLE = Object.freeze({
  position: 'relative' as const,
  flex: 1,
  overflow: 'hidden auto',
  maxHeight: 'var(--primitives-combobox-content-available-height, 300px)',
});

const VIEWPORT_CSS = '[data-primitives-combobox-viewport]{scrollbar-width:none;-ms-overflow-style:none;-webkit-overflow-scrolling:touch;}[data-primitives-combobox-viewport]::-webkit-scrollbar{display:none;}';
const VIEWPORT_STYLE_ID = 'primitives-combobox-viewport-style';
let viewportStyleUsers = 0;

/**
 * Scrollable viewport (`role="presentation"`) inside `ComboboxContent`: hides
 * native scrollbars via a reference-counted `<style>` tag supporting CSP
 * `nonce` (including `ConfigProvider` fallback) and exposes its element to
 * `ComboboxVirtualizer`.
 */
export function useComboboxViewport(options: UseComboboxViewportOptions) {
  const { content } = options;
  const element = useElement<HTMLElement>();
  const resolvedNonce = useNonce(computed(() => toValue(options.nonce)));

  watch(element.el, (el, _prev, onCleanup) => {
    content.viewportElement.value = el;
    if (!el)
      return;

    // Vapor binds template refs on cloned `<template>` fragments before insertion, where `el.ownerDocument.head` is null.
    const doc = el.ownerDocument?.head ? el.ownerDocument : globalThis.document;
    if (!doc?.head)
      return;

    viewportStyleUsers += 1;
    let styleEl = doc.getElementById(VIEWPORT_STYLE_ID) as HTMLStyleElement | null;
    if (!styleEl) {
      styleEl = doc.createElement('style');
      styleEl.id = VIEWPORT_STYLE_ID;
      if (resolvedNonce.value)
        styleEl.nonce = resolvedNonce.value;
      styleEl.textContent = VIEWPORT_CSS;
      doc.head.appendChild(styleEl);
    }
    else if (resolvedNonce.value && !styleEl.nonce) {
      styleEl.nonce = resolvedNonce.value;
    }

    onCleanup(() => {
      if (content.viewportElement.value === el)
        content.viewportElement.value = null;
      viewportStyleUsers = Math.max(0, viewportStyleUsers - 1);
      if (viewportStyleUsers === 0)
        doc.getElementById(VIEWPORT_STYLE_ID)?.remove();
    });
  }, { immediate: true, flush: 'sync' });

  const viewport = definePart(() => ({
    role: 'presentation',
    'data-primitives-combobox-viewport': '',
    style: VIEWPORT_STYLE,
  }), element.setRef);

  return {
    element: element.el,
    nonce: resolvedNonce,
    parts: { viewport },
  };
}

export type UseComboboxViewportReturn = ReturnType<typeof useComboboxViewport>;

export interface UseComboboxVirtualizerOptions<V = string> {
  /** The root combobox (`useCombobox`). */
  combobox: UseComboboxReturn<V>;
  /** The enclosing combobox content (`useComboboxContent`). */
  content: UseComboboxContentReturn;
  /** Full option array to filter and virtualize. */
  options: MaybeRefOrGetter<readonly V[]>;
  /** Extract searchable text for each option. */
  textContent?: (option: V) => string;
  /** Predicate marking an option as disabled during keyboard navigation. */
  disabled?: (option: V) => boolean;
  /** Estimated row height in pixels (number or `(option, index) => number`). @default 36 */
  estimateSize?: UseVirtualListOptions<V>['estimateSize'];
  /** Extra rows rendered above and below the viewport. @default 5 */
  overscan?: number;
  /** Assumed viewport height before measurement (also used for SSR window). @default 240 */
  initialContainerSize?: number;
  /** Stable key extractor for dynamic height caching across filter updates. */
  getItemKey?: (option: V, index: number) => PropertyKey;
}

/**
 * Virtualized list adapter for `ComboboxViewport` powered by `@robonen/vue`'s
 * Fenwick-tree `useVirtualList`: filters `options` in memory, mounts only the
 * visible window of `ComboboxItem`s with `aria-setsize` / `aria-posinset`, and
 * scrolls off-screen options into view on `ArrowUp`/`ArrowDown`/`Home`/`End`/
 * `PageUp`/`PageDown`.
 */
export function useComboboxVirtualizer<V = string>(options: UseComboboxVirtualizerOptions<V>) {
  const { combobox, content } = options;

  const textOf = (opt: V): string => {
    if (options.textContent)
      return options.textContent(opt);
    if (typeof opt === 'string' || typeof opt === 'number' || typeof opt === 'boolean')
      return String(opt);
    if (opt && typeof opt === 'object' && 'label' in opt && typeof (opt as { label?: unknown }).label === 'string')
      return (opt as { label: string }).label;
    return '';
  };

  const isOptDisabled = (opt: V): boolean => options.disabled?.(opt) === true;

  const filteredOptions = computed<readonly V[]>(() => {
    const raw = toValue(options.options);
    if (!combobox.isFiltering.value)
      return raw;

    const term = combobox.searchTerm.value;
    const customFn = combobox.filterFunction();
    if (customFn) {
      const candidates = raw.map((opt, idx) => ({ id: String(idx), textValue: textOf(opt) }));
      const matched = customFn(candidates, term);
      const out: V[] = [];
      for (let i = 0; i < matched.length; i++) {
        const idx = Number(matched[i]!.id);
        if (Number.isInteger(idx) && idx >= 0 && idx < raw.length)
          out.push(raw[idx]!);
      }
      return out;
    }

    const foldedNeedle = foldAccents(term);
    if (!foldedNeedle)
      return raw;

    const out: V[] = [];
    for (let i = 0; i < raw.length; i++) {
      const opt = raw[i]!;
      if (foldAccents(textOf(opt)).includes(foldedNeedle))
        out.push(opt);
    }
    return out;
  });

  const virtual = useVirtualList<V>(filteredOptions, {
    scrollElement: () => content.viewportElement.value,
    estimateSize: options.estimateSize ?? 36,
    overscan: options.overscan ?? 5,
    initialContainerSize: options.initialContainerSize ?? 240,
    getItemKey: options.getItemKey,
  });

  const activeIndex = shallowRef<number>(-1);

  const activeOption = computed<V | undefined>(() => {
    const list = filteredOptions.value;
    const idx = activeIndex.value;
    return idx >= 0 && idx < list.length ? list[idx] : undefined;
  });

  function findNextEnabledIndex(from: number, dir: 1 | -1, shouldLoop: boolean): number {
    const list = filteredOptions.value;
    const len = list.length;
    if (len === 0)
      return -1;

    let idx = from;
    for (let steps = 0; steps < len; steps++) {
      idx += dir;
      if (idx < 0 || idx >= len) {
        if (!shouldLoop)
          return -1;
        idx = (idx + len) % len;
      }
      if (!isOptDisabled(list[idx]!))
        return idx;
    }
    return -1;
  }

  function focusVirtualIndex(nextIdx: number, shouldScroll = true) {
    const list = filteredOptions.value;
    if (nextIdx < 0 || nextIdx >= list.length) {
      activeIndex.value = -1;
      combobox.highlightedValue.value = undefined;
      combobox.highlightedId.value = undefined;
      return;
    }
    const opt = list[nextIdx]!;
    activeIndex.value = nextIdx;
    combobox.highlightedValue.value = opt;
    if (shouldScroll)
      virtual.scrollTo(nextIdx, { align: 'auto' });
  }

  combobox.setVirtualAdapter({
    totalCount: () => filteredOptions.value.length,
    highlightedValue: () => activeOption.value,
    highlightSelectedOrFirst: () => {
      const list = filteredOptions.value;
      if (list.length === 0) {
        focusVirtualIndex(-1, false);
        return;
      }
      const firstSel = combobox.values.value[0];
      if (firstSel !== undefined) {
        const idx = list.findIndex(opt => !isOptDisabled(opt) && combobox.same(opt, firstSel));
        if (idx !== -1) {
          focusVirtualIndex(idx, true);
          return;
        }
      }
      const firstEnabled = findNextEnabledIndex(-1, 1, false);
      focusVirtualIndex(firstEnabled, false);
    },
    move: (step: ComboboxMoveStep, shouldLoop: boolean) => {
      const list = filteredOptions.value;
      const len = list.length;
      if (len === 0) {
        focusVirtualIndex(-1, false);
        return;
      }

      if (step === 'first') {
        focusVirtualIndex(findNextEnabledIndex(-1, 1, false), true);
        return;
      }
      if (step === 'last') {
        focusVirtualIndex(findNextEnabledIndex(len, -1, false), true);
        return;
      }

      const cur = activeIndex.value;
      if (cur === -1) {
        const target = step > 0
          ? findNextEnabledIndex(-1, 1, false)
          : findNextEnabledIndex(len, -1, false);
        focusVirtualIndex(target, true);
        return;
      }

      if (Math.abs(step) > 1) {
        const clamped = Math.max(0, Math.min(len - 1, cur + step));
        if (!isOptDisabled(list[clamped]!)) {
          focusVirtualIndex(clamped, true);
          return;
        }
        const fallback = findNextEnabledIndex(clamped, step > 0 ? 1 : -1, false);
        if (fallback !== -1)
          focusVirtualIndex(fallback, true);
        return;
      }

      const next = findNextEnabledIndex(cur, step > 0 ? 1 : -1, shouldLoop);
      if (next !== -1)
        focusVirtualIndex(next, true);
    },
    commitHighlighted: (event: KeyboardEvent) => {
      const opt = activeOption.value;
      if (opt === undefined || isOptDisabled(opt))
        return false;
      // If the highlighted virtual row is currently mounted, run its cancelable `select` handler;
      // otherwise commit directly through `combobox.select`.
      const id = combobox.highlightedId.value;
      if (id) {
        const el = content.element.value?.querySelector<HTMLElement>(`[id="${id}"]`);
        if (el) {
          el.click();
          return true;
        }
      }
      combobox.select(opt, { reason: 'keyboard', source: 'user', event }, textOf(opt));
      return true;
    },
  });

  watch(filteredOptions, (nextList) => {
    if (!combobox.open.value)
      return;
    if (nextList.length === 0) {
      focusVirtualIndex(-1, false);
      return;
    }
    void nextTick(() => {
      const firstEnabled = findNextEnabledIndex(-1, 1, false);
      focusVirtualIndex(firstEnabled, false);
    });
  });

  onScopeDispose(() => {
    combobox.setVirtualAdapter(null);
  });

  const wrapper = definePart(() => ({
    'data-primitives-combobox-virtualizer': '',
    style: virtual.wrapperProps.value.style,
  }));

  return {
    filteredOptions,
    virtualItems: virtual.list,
    totalSize: virtual.totalSize,
    range: virtual.range,
    scrollTo: virtual.scrollTo,
    parts: { wrapper },
  };
}

export type UseComboboxVirtualizerReturn<V = string> = ReturnType<typeof useComboboxVirtualizer<V>>;
