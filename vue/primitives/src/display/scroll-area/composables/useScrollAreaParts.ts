import type { KeymapOverrides } from '@robonen/vue';
import type { MaybeRefOrGetter, ShallowRef } from 'vue';
import type { UseScrollAreaReturn } from './useScrollArea';
import type { ScrollAreaOrientation, ScrollAreaSizes, ScrollAreaType } from './utils';
import { clamp, debounce } from '@robonen/stdlib';
import { useKeymap } from '@robonen/vue';
import { computed, onScopeDispose, readonly, shallowRef, toValue, watch, watchEffect } from 'vue';
import { usePresence } from '../../../core/behaviors/usePresence';
import { definePart, useElement } from '../../../core/parts';
import { useNonce } from '../../../utilities/config-provider';
import {
  getScrollPositionFromPointer,
  getThumbOffsetFromScroll,
  getThumbRatio,
  getThumbSize,
  isScrollingWithinScrollbarBounds,
  toInt,
} from './utils';

const VIEWPORT_CSS = '[data-scroll-area-viewport]{scrollbar-width:none;-ms-overflow-style:none;-webkit-overflow-scrolling:touch;}[data-scroll-area-viewport]::-webkit-scrollbar{display:none;}';
const VIEWPORT_STYLE_ID = 'primitives-scroll-area-viewport-style';
let viewportStyleUsers = 0;

export interface UseScrollAreaViewportOptions {
  /** Enclosing scroll area (`useScrollArea`). */
  scrollArea: UseScrollAreaReturn;
  /** Optional explicit DOM `id` overriding the generated `viewportId`. */
  id?: MaybeRefOrGetter<string | undefined>;
  /** Optional CSP `nonce` for the scrollbar-hiding `<style>` tag (falls back to `ConfigProvider`). */
  nonce?: MaybeRefOrGetter<string | undefined>;
  /** `tabindex` on the scrollable region so keyboard users can focus and native-scroll. @default 0 */
  tabindex?: MaybeRefOrGetter<number | undefined>;
}

/**
 * Scrollable viewport region: hides native OS scrollbars via a single
 * reference-counted `<style>` tag in `document.head` (supporting CSP `nonce`
 * with `ConfigProvider` fallback), registers viewport and inner content
 * elements on `scrollArea`, and only constrains `min-width: fit-content` when
 * horizontal scrolling is enabled so `text-overflow: ellipsis` works in
 * vertical-only scroll areas.
 */
export function useScrollAreaViewport(options: UseScrollAreaViewportOptions) {
  const { scrollArea } = options;
  const element = useElement<HTMLElement>();
  const contentElement = useElement<HTMLElement>();
  const resolvedNonce = useNonce(computed(() => toValue(options.nonce)));

  watchEffect(() => {
    scrollArea.setViewportId(toValue(options.id));
  }, { flush: 'sync' });

  watch(contentElement.el, (el, _prev, onCleanup) => {
    scrollArea.setContentElement(el);
    onCleanup(() => {
      if (scrollArea.content.value === el)
        scrollArea.setContentElement(null);
    });
  }, { immediate: true, flush: 'sync' });

  watch(element.el, (el, _prev, onCleanup) => {
    scrollArea.setViewportElement(el);
    if (!el)
      return;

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
      if (scrollArea.viewport.value === el)
        scrollArea.setViewportElement(null);
      viewportStyleUsers = Math.max(0, viewportStyleUsers - 1);
      if (viewportStyleUsers === 0)
        doc.getElementById(VIEWPORT_STYLE_ID)?.remove();
    });
  }, { immediate: true, flush: 'sync' });

  onScopeDispose(() => {
    scrollArea.setViewportId(undefined);
  });

  const viewport = definePart(() => {
    const tab = toValue(options.tabindex);
    return {
      id: scrollArea.viewportId.value,
      'data-scroll-area-viewport': '',
      tabindex: tab === undefined ? 0 : tab,
      style: {
        overflowX: scrollArea.scrollbarXEnabled.value ? ('scroll' as const) : ('hidden' as const),
        overflowY: scrollArea.scrollbarYEnabled.value ? ('scroll' as const) : ('hidden' as const),
      },
    };
  }, element.setRef);

  const content = definePart(() => ({
    'data-scroll-area-content': '',
    style: scrollArea.scrollbarXEnabled.value
      ? { minWidth: 'fit-content', display: 'table' }
      : undefined,
  }), contentElement.setRef);

  return {
    element: element.el,
    contentElement: contentElement.el,
    nonce: resolvedNonce,
    parts: {
      viewport,
      content,
    },
  };
}

export type UseScrollAreaViewportReturn = ReturnType<typeof useScrollAreaViewport>;

export type ScrollbarKeyAction = 'up' | 'down' | 'left' | 'right' | 'pageUp' | 'pageDown' | 'first' | 'last';

const DEFAULT_SCROLLBAR_KEYMAP: Record<string, ScrollbarKeyAction> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  PageUp: 'pageUp',
  PageDown: 'pageDown',
  Home: 'first',
  End: 'last',
};

type GlimpseState = 'hidden' | 'glimpse' | 'scrolling' | 'interacting' | 'idle';
type GlimpseEvent = 'POINTER_ENTER' | 'POINTER_LEAVE' | 'SCROLL' | 'SCROLL_END' | 'HIDE';

const GLIMPSE_TRANSITIONS: Record<GlimpseState, Partial<Record<GlimpseEvent, GlimpseState>>> = {
  hidden: { POINTER_ENTER: 'glimpse', SCROLL: 'scrolling' },
  glimpse: { HIDE: 'hidden', POINTER_LEAVE: 'hidden', SCROLL: 'scrolling', POINTER_ENTER: 'glimpse' },
  scrolling: { SCROLL_END: 'idle', POINTER_ENTER: 'interacting' },
  interacting: { SCROLL: 'interacting', POINTER_LEAVE: 'idle' },
  idle: { HIDE: 'hidden', SCROLL: 'scrolling', POINTER_ENTER: 'interacting' },
};

export interface UseScrollAreaScrollbarOptions {
  /** Enclosing scroll area (`useScrollArea`). */
  scrollArea: UseScrollAreaReturn;
  /** Scrollbar axis (`'vertical' | 'horizontal'`). @default 'vertical' */
  orientation?: MaybeRefOrGetter<ScrollAreaOrientation | undefined>;
  /** Whether this scrollbar axis is active (useful in bare composable usage). @default true */
  enabled?: MaybeRefOrGetter<boolean | undefined>;
  /** Keep mounted regardless of visibility strategy. @default false */
  forceMount?: MaybeRefOrGetter<boolean | undefined>;
  /** Optional visibility strategy override (e.g. `'glimpse'` for `ScrollAreaScrollbarGlimpse`). */
  type?: MaybeRefOrGetter<ScrollAreaType | undefined>;
  /** Custom keyboard mapping overriding APG `role="scrollbar"` defaults. */
  keymap?: MaybeRefOrGetter<KeymapOverrides<ScrollbarKeyAction> | undefined>;
}

/**
 * Single unified composable implementing all 5 scrollbar visibility strategies
 * (`'always' | 'auto' | 'hover' | 'scroll' | 'glimpse'`), `ResizeObserver`
 * track/content measurement, WAI-ARIA `role="scrollbar"` attributes & keyboard
 * navigation (`useKeymap`, RTL-aware), pointer-capture dragging (`scrollBehavior:
 * 'auto'`), and non-passive wheel forwarding.
 */
export function useScrollAreaScrollbar(options: UseScrollAreaScrollbarOptions) {
  const { scrollArea } = options;
  const element = useElement<HTMLElement>();
  const thumbElement = shallowRef<HTMLElement | null>(null);

  const orientation = computed<ScrollAreaOrientation>(() =>
    toValue(options.orientation) === 'horizontal' ? 'horizontal' : 'vertical');
  const isHorizontal = computed<boolean>(() => orientation.value === 'horizontal');
  const isEnabled = computed<boolean>(() => toValue(options.enabled) !== false);
  const effectiveType = computed<ScrollAreaType>(() => toValue(options.type) ?? scrollArea.type.value);

  const { resolve: resolveKey } = useKeymap(DEFAULT_SCROLLBAR_KEYMAP, () => toValue(options.keymap));

  const sizes = shallowRef<ScrollAreaSizes>({
    content: 0,
    viewport: 0,
    scrollbar: { size: 0, paddingStart: 0, paddingEnd: 0 },
  });

  const hasOverflow = shallowRef(false);
  const hoverVisible = shallowRef(false);
  const scrollState = shallowRef<'hidden' | 'scrolling' | 'interacting' | 'idle'>('hidden');
  const glimpseState = shallowRef<GlimpseState>('hidden');

  const scrollPos = shallowRef(0);
  const pointerOffset = shallowRef(0);
  const dragRect = shallowRef<DOMRect | null>(null);

  let savedUserSelect = '';
  let savedPointerEvents = '';
  let savedScrollBehavior = '';
  let isDragging = false;
  let hideTimer: ReturnType<typeof setTimeout> | null = null;

  function clearHideTimer(): void {
    if (hideTimer !== null) {
      globalThis.clearTimeout(hideTimer);
      hideTimer = null;
    }
  }

  function scheduleHide(fn: () => void): void {
    clearHideTimer();
    hideTimer = globalThis.setTimeout(() => {
      hideTimer = null;
      fn();
    }, scrollArea.scrollHideDelay.value);
  }

  // Register axis enabled state on root
  watch([isHorizontal, isEnabled], ([horiz, active], prev) => {
    if (prev !== undefined && prev[0] !== horiz && prev[1]) {
      if (prev[0])
        scrollArea.setScrollbarXEnabled(false);
      else
        scrollArea.setScrollbarYEnabled(false);
    }
    if (horiz)
      scrollArea.setScrollbarXEnabled(active);
    else
      scrollArea.setScrollbarYEnabled(active);
  }, { immediate: true, flush: 'sync' });

  const visible = computed<boolean>(() => {
    if (!isEnabled.value)
      return false;
    const mode = effectiveType.value;
    if (mode === 'always')
      return true;
    if (mode === 'auto')
      return hasOverflow.value;
    if (mode === 'hover')
      return hoverVisible.value;
    if (mode === 'scroll')
      return scrollState.value !== 'hidden';
    return glimpseState.value !== 'hidden';
  });

  const presence = usePresence(() => Boolean(toValue(options.forceMount)) || visible.value);

  function setScrollbarRef(v: unknown): void {
    element.setRef(v);
    presence.setRef(v);
  }

  const hasThumb = computed<boolean>(() => {
    const r = getThumbRatio(sizes.value.viewport, sizes.value.content);
    return r > 0 && r < 1;
  });

  const maxScroll = computed<number>(() =>
    Math.max(0, sizes.value.content - sizes.value.viewport));

  const isInteractive = computed<boolean>(() => hasThumb.value && maxScroll.value > 0);

  const ariaValueNow = computed<number>(() => {
    const max = maxScroll.value;
    if (max <= 0)
      return 0;
    const raw = isHorizontal.value && scrollArea.dir.value === 'rtl'
      ? Math.abs(scrollPos.value)
      : scrollPos.value;
    return Math.round(clamp((raw / max) * 100, 0, 100));
  });

  const thumbSizePx = computed<string>(() => `${getThumbSize(sizes.value)}px`);

  function updateThumbPosition(): void {
    const vp = scrollArea.viewport.value;
    const thumb = thumbElement.value;
    if (!vp || !thumb)
      return;
    if (isHorizontal.value) {
      const offset = getThumbOffsetFromScroll(vp.scrollLeft, sizes.value, scrollArea.dir.value);
      thumb.style.transform = `translate3d(${offset}px, 0, 0)`;
    }
    else {
      const offset = getThumbOffsetFromScroll(vp.scrollTop, sizes.value);
      thumb.style.transform = `translate3d(0, ${offset}px, 0)`;
    }
  }

  function syncScroll(): void {
    const vp = scrollArea.viewport.value;
    if (!vp)
      return;
    scrollPos.value = isHorizontal.value ? vp.scrollLeft : vp.scrollTop;
    updateThumbPosition();
  }

  function measure(): void {
    const vp = scrollArea.viewport.value;
    if (!vp)
      return;
    const co = scrollArea.content.value;
    const horiz = isHorizontal.value;
    const contentLen = co
      ? (horiz ? co.scrollWidth : co.scrollHeight)
      : (horiz ? vp.scrollWidth : vp.scrollHeight);
    const viewportLen = horiz ? vp.offsetWidth : vp.offsetHeight;
    hasOverflow.value = horiz ? vp.offsetWidth < Math.max(vp.scrollWidth, contentLen) : vp.offsetHeight < Math.max(vp.scrollHeight, contentLen);

    const sb = element.el.value;
    if (!sb)
      return;
    const cs = globalThis.getComputedStyle(sb);
    sizes.value = {
      content: Math.max(contentLen, horiz ? vp.scrollWidth : vp.scrollHeight),
      viewport: viewportLen,
      scrollbar: {
        size: horiz ? sb.clientWidth : sb.clientHeight,
        paddingStart: horiz ? toInt(cs.paddingLeft) : toInt(cs.paddingTop),
        paddingEnd: horiz ? toInt(cs.paddingRight) : toInt(cs.paddingBottom),
      },
    };
    syncScroll();
  }

  const measureDebounced = debounce(measure, 10);

  function dispatchGlimpse(ev: GlimpseEvent): void {
    const next = GLIMPSE_TRANSITIONS[glimpseState.value][ev];
    if (next && next !== glimpseState.value) {
      glimpseState.value = next;
      if (next === 'glimpse' || next === 'idle')
        scheduleHide(() => dispatchGlimpse('HIDE'));
      else
        clearHideTimer();
    }
  }

  const debouncedScrollEnd = debounce(() => {
    const mode = effectiveType.value;
    if (mode === 'scroll') {
      if (scrollState.value === 'scrolling') {
        scrollState.value = 'idle';
        scheduleHide(() => {
          if (scrollState.value === 'idle')
            scrollState.value = 'hidden';
        });
      }
    }
    else if (mode === 'glimpse') {
      dispatchGlimpse('SCROLL_END');
    }
  }, 100);

  // Observe viewport & content sizes + native viewport scroll
  watch(
    [() => scrollArea.viewport.value, () => scrollArea.content.value, isHorizontal],
    ([vp, co, horiz], _prev, onCleanup) => {
      if (!vp)
        return;

      let prevAxisPos = horiz ? vp.scrollLeft : vp.scrollTop;

      const onViewportScroll = () => {
        const nextPos = horiz ? vp.scrollLeft : vp.scrollTop;
        const moved = nextPos !== prevAxisPos;
        prevAxisPos = nextPos;
        syncScroll();

        if (moved) {
          const mode = effectiveType.value;
          if (mode === 'scroll') {
            clearHideTimer();
            if (scrollState.value !== 'interacting')
              scrollState.value = 'scrolling';
            debouncedScrollEnd();
          }
          else if (mode === 'glimpse') {
            dispatchGlimpse('SCROLL');
            debouncedScrollEnd();
          }
        }
      };

      vp.addEventListener('scroll', onViewportScroll, { passive: true });

      let ro: ResizeObserver | null = null;
      if (typeof ResizeObserver !== 'undefined') {
        ro = new ResizeObserver(measureDebounced);
        ro.observe(vp);
        if (co)
          ro.observe(co);
      }

      measure();

      onCleanup(() => {
        vp.removeEventListener('scroll', onViewportScroll);
        ro?.disconnect();
      });
    },
    { immediate: true, flush: 'post' },
  );

  // Hover & glimpse pointer listeners on the root element (only attached for those modes)
  watch(
    [() => scrollArea.element.value, effectiveType],
    ([rootEl, mode], _prev, onCleanup) => {
      if (!rootEl || (mode !== 'hover' && mode !== 'glimpse'))
        return;

      const onRootEnter = () => {
        if (mode === 'hover') {
          clearHideTimer();
          hoverVisible.value = true;
        }
        else {
          dispatchGlimpse('POINTER_ENTER');
        }
      };

      const onRootLeave = () => {
        if (mode === 'hover') {
          scheduleHide(() => {
            hoverVisible.value = false;
          });
        }
        else {
          dispatchGlimpse('POINTER_LEAVE');
        }
      };

      rootEl.addEventListener('pointerenter', onRootEnter);
      rootEl.addEventListener('pointerleave', onRootLeave);

      onCleanup(() => {
        rootEl.removeEventListener('pointerenter', onRootEnter);
        rootEl.removeEventListener('pointerleave', onRootLeave);
      });
    },
    { immediate: true, flush: 'post' },
  );

  function onWheel(event: WheelEvent): void {
    const sb = element.el.value;
    const vp = scrollArea.viewport.value;
    if (!sb || !vp || !sb.contains(event.target as Node))
      return;
    const max = maxScroll.value;
    if (isHorizontal.value) {
      const next = vp.scrollLeft + event.deltaY;
      vp.scrollLeft = next;
      syncScroll();
      const progress = scrollArea.dir.value === 'rtl' ? Math.abs(next) : next;
      if (isScrollingWithinScrollbarBounds(progress, max))
        event.preventDefault();
    }
    else {
      const next = vp.scrollTop + event.deltaY;
      vp.scrollTop = next;
      syncScroll();
      if (isScrollingWithinScrollbarBounds(next, max))
        event.preventDefault();
    }
  }

  // Register live scrollbar element on root + observe track resize + attach non-passive wheel
  watch(
    [element.el, isHorizontal],
    ([sb, horiz], _prev, onCleanup) => {
      if (horiz)
        scrollArea.setScrollbarXElement(sb);
      else
        scrollArea.setScrollbarYElement(sb);

      if (!sb)
        return;

      sb.addEventListener('wheel', onWheel, { passive: false });

      let sbRo: ResizeObserver | null = null;
      if (typeof ResizeObserver !== 'undefined') {
        sbRo = new ResizeObserver(measureDebounced);
        sbRo.observe(sb);
      }

      measure();

      onCleanup(() => {
        sb.removeEventListener('wheel', onWheel);
        sbRo?.disconnect();
        if (horiz && scrollArea.scrollbarX.value === sb)
          scrollArea.setScrollbarXElement(null);
        else if (!horiz && scrollArea.scrollbarY.value === sb)
          scrollArea.setScrollbarYElement(null);
      });
    },
    { immediate: true, flush: 'post' },
  );

  function restoreDragStyles(): void {
    if (!isDragging)
      return;
    isDragging = false;
    dragRect.value = null;
    pointerOffset.value = 0;
    const doc = element.el.value?.ownerDocument ?? globalThis.document;
    if (doc?.body)
      doc.body.style.webkitUserSelect = savedUserSelect;
    const vp = scrollArea.viewport.value;
    if (vp) {
      vp.style.pointerEvents = savedPointerEvents;
      vp.style.scrollBehavior = savedScrollBehavior;
    }
  }

  function applyDragAt(event: PointerEvent): void {
    const rect = dragRect.value;
    const vp = scrollArea.viewport.value;
    if (!rect || !vp)
      return;
    const pos = isHorizontal.value ? event.clientX - rect.left : event.clientY - rect.top;
    if (isHorizontal.value)
      vp.scrollLeft = getScrollPositionFromPointer(pos, pointerOffset.value, sizes.value, scrollArea.dir.value);
    else
      vp.scrollTop = getScrollPositionFromPointer(pos, pointerOffset.value, sizes.value);
    syncScroll();
  }

  function onPointerDown(event: PointerEvent): void {
    if (event.defaultPrevented || event.button !== 0)
      return;
    const target = event.target as HTMLElement | null;
    target?.setPointerCapture?.(event.pointerId);
    dragRect.value = element.el.value?.getBoundingClientRect() ?? null;
    isDragging = true;

    const doc = element.el.value?.ownerDocument ?? globalThis.document;
    if (doc?.body) {
      savedUserSelect = doc.body.style.webkitUserSelect;
      doc.body.style.webkitUserSelect = 'none';
    }
    const vp = scrollArea.viewport.value;
    if (vp) {
      savedPointerEvents = vp.style.pointerEvents;
      savedScrollBehavior = vp.style.scrollBehavior;
      vp.style.pointerEvents = 'none';
      vp.style.scrollBehavior = 'auto';
    }
    applyDragAt(event);
  }

  function onPointerMove(event: PointerEvent): void {
    if (!dragRect.value)
      return;
    applyDragAt(event);
  }

  function onPointerUp(event: PointerEvent): void {
    const target = event.target as HTMLElement | null;
    if (target?.hasPointerCapture?.(event.pointerId))
      target.releasePointerCapture(event.pointerId);
    restoreDragStyles();
  }

  function onScrollbarPointerEnter(): void {
    const mode = effectiveType.value;
    if (mode === 'scroll') {
      clearHideTimer();
      scrollState.value = 'interacting';
    }
    else if (mode === 'glimpse') {
      dispatchGlimpse('POINTER_ENTER');
    }
  }

  function onScrollbarPointerLeave(): void {
    const mode = effectiveType.value;
    if (mode === 'scroll') {
      scrollState.value = 'idle';
      scheduleHide(() => {
        if (scrollState.value === 'idle')
          scrollState.value = 'hidden';
      });
    }
    else if (mode === 'glimpse') {
      dispatchGlimpse('POINTER_LEAVE');
    }
  }

  function onKeyDown(event: KeyboardEvent): void {
    if (event.defaultPrevented || !isInteractive.value)
      return;
    const vp = scrollArea.viewport.value;
    if (!vp)
      return;

    const action = resolveKey(event);
    if (!action)
      return;

    const horiz = isHorizontal.value;
    const isRtl = scrollArea.dir.value === 'rtl';
    const max = maxScroll.value;
    const step = Math.max(1, Math.round(sizes.value.viewport * 0.05));
    const page = Math.max(step, sizes.value.viewport);

    if (horiz) {
      if (action === 'up' || action === 'down')
        return;
      event.preventDefault();
      if (isRtl) {
        let next = vp.scrollLeft;
        if (action === 'left' || action === 'pageDown')
          next -= action === 'pageDown' ? page : step;
        else if (action === 'right' || action === 'pageUp')
          next += action === 'pageUp' ? page : step;
        else if (action === 'first')
          next = 0;
        else if (action === 'last')
          next = -max;
        vp.scrollLeft = clamp(next, -max, 0);
      }
      else {
        let next = vp.scrollLeft;
        if (action === 'right' || action === 'pageDown')
          next += action === 'pageDown' ? page : step;
        else if (action === 'left' || action === 'pageUp')
          next -= action === 'pageUp' ? page : step;
        else if (action === 'first')
          next = 0;
        else if (action === 'last')
          next = max;
        vp.scrollLeft = clamp(next, 0, max);
      }
    }
    else {
      if (action === 'left' || action === 'right')
        return;
      event.preventDefault();
      let next = vp.scrollTop;
      if (action === 'down' || action === 'pageDown')
        next += action === 'pageDown' ? page : step;
      else if (action === 'up' || action === 'pageUp')
        next -= action === 'pageUp' ? page : step;
      else if (action === 'first')
        next = 0;
      else if (action === 'last')
        next = max;
      vp.scrollTop = clamp(next, 0, max);
    }
    syncScroll();
  }

  function setThumbElement(el: HTMLElement | null): void {
    thumbElement.value = el;
    if (el)
      updateThumbPosition();
  }

  function onThumbPointerDown(point: { x: number; y: number }): void {
    pointerOffset.value = isHorizontal.value ? point.x : point.y;
  }

  function onThumbPointerUp(): void {
    pointerOffset.value = 0;
  }

  onScopeDispose(() => {
    clearHideTimer();
    measureDebounced.cancel();
    debouncedScrollEnd.cancel();
    restoreDragStyles();
    if (isHorizontal.value) {
      scrollArea.setScrollbarXEnabled(false);
      scrollArea.setScrollbarXElement(null);
    }
    else {
      scrollArea.setScrollbarYEnabled(false);
      scrollArea.setScrollbarYElement(null);
    }
  });

  const scrollbar = definePart(() => {
    const isRtl = scrollArea.dir.value === 'rtl';
    const horiz = isHorizontal.value;
    const interactive = isInteractive.value;
    const posStyle = horiz
      ? {
          position: 'absolute' as const,
          bottom: 0,
          left: isRtl ? 'var(--scroll-area-corner-width)' : 0,
          right: isRtl ? 0 : 'var(--scroll-area-corner-width)',
          '--scroll-area-thumb-width': thumbSizePx.value,
        }
      : {
          position: 'absolute' as const,
          top: 0,
          right: isRtl ? undefined : 0,
          left: isRtl ? 0 : undefined,
          bottom: 'var(--scroll-area-corner-height)',
          '--scroll-area-thumb-height': thumbSizePx.value,
        };

    return {
      role: 'scrollbar' as const,
      'aria-orientation': orientation.value,
      'aria-controls': scrollArea.viewportId.value,
      'aria-valuemin': 0,
      'aria-valuemax': 100,
      'aria-valuenow': ariaValueNow.value,
      tabindex: interactive ? 0 : -1,
      'aria-disabled': interactive ? undefined : true,
      'data-orientation': orientation.value,
      'data-state': visible.value ? 'visible' : 'hidden',
      'data-scroll-area-scrollbar': '',
      style: posStyle,
      onPointerdown: onPointerDown,
      onPointermove: onPointerMove,
      onPointerup: onPointerUp,
      onPointercancel: onPointerUp,
      onPointerenter: onScrollbarPointerEnter,
      onPointerleave: onScrollbarPointerLeave,
      onKeydown: onKeyDown,
    };
  }, setScrollbarRef);

  return {
    orientation,
    visible,
    isPresent: presence.isPresent,
    sizes: readonly(sizes),
    hasThumb,
    maxScroll,
    scrollPos: readonly(scrollPos),
    ariaValueNow,
    isInteractive,
    element: element.el,
    thumbElement: thumbElement as Readonly<ShallowRef<HTMLElement | null>>,
    measure,
    setThumbElement,
    onThumbPointerDown,
    onThumbPointerUp,
    updateThumbPosition,
    parts: {
      scrollbar,
    },
  };
}

export type UseScrollAreaScrollbarReturn = ReturnType<typeof useScrollAreaScrollbar>;

export interface UseScrollAreaThumbOptions {
  /** Enclosing scrollbar (`useScrollAreaScrollbar`). */
  scrollbar: Pick<
    UseScrollAreaScrollbarReturn,
    'hasThumb' | 'setThumbElement' | 'onThumbPointerDown' | 'onThumbPointerUp' | 'updateThumbPosition'
  >;
  /** Keep mounted regardless of `hasThumb`. @default false */
  forceMount?: MaybeRefOrGetter<boolean | undefined>;
}

const THUMB_STYLE = Object.freeze({
  width: 'var(--scroll-area-thumb-width)',
  height: 'var(--scroll-area-thumb-height)',
});

/**
 * Draggable scrollbar thumb handle: stays synchronized with `scrollbar`'s
 * scroll offset via `translate3d(...)`, exposes `data-state="visible" | "hidden"`,
 * and supports exit animations via `usePresence`.
 */
export function useScrollAreaThumb(options: UseScrollAreaThumbOptions) {
  const { scrollbar } = options;
  const element = useElement<HTMLElement>();
  const present = computed<boolean>(() => Boolean(toValue(options.forceMount)) || scrollbar.hasThumb.value);
  const presence = usePresence(present);

  function setThumbRef(v: unknown): void {
    element.setRef(v);
    presence.setRef(v);
  }

  watch(element.el, (el, _prev, onCleanup) => {
    scrollbar.setThumbElement(el);
    onCleanup(() => {
      scrollbar.setThumbElement(null);
    });
  }, { immediate: true, flush: 'sync' });

  watch(() => scrollbar.hasThumb.value, () => {
    scrollbar.updateThumbPosition();
  });

  function onPointerDown(event: PointerEvent): void {
    if (event.defaultPrevented || event.button !== 0)
      return;
    const target = (element.el.value ?? event.currentTarget) as HTMLElement | null;
    if (!target)
      return;
    const rect = target.getBoundingClientRect();
    scrollbar.onThumbPointerDown({
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    });
  }

  function onPointerUp(): void {
    scrollbar.onThumbPointerUp();
  }

  const thumb = definePart(() => ({
    'data-state': scrollbar.hasThumb.value ? 'visible' : 'hidden',
    'data-scroll-area-thumb': '',
    style: THUMB_STYLE,
    onPointerdown: onPointerDown,
    onPointerup: onPointerUp,
  }), setThumbRef);

  return {
    isPresent: presence.isPresent,
    hasThumb: scrollbar.hasThumb,
    element: element.el,
    parts: {
      thumb,
    },
  };
}

export type UseScrollAreaThumbReturn = ReturnType<typeof useScrollAreaThumb>;

export interface UseScrollAreaCornerOptions {
  /** Enclosing scroll area (`useScrollArea`). */
  scrollArea: UseScrollAreaReturn;
}

/**
 * Junction square where horizontal and vertical scrollbars meet. Measures live
 * `scrollbarX` and `scrollbarY` elements via `ResizeObserver`, publishes
 * `--scroll-area-corner-width` / `--scroll-area-corner-height` on root, swaps
 * left/right edge in RTL, and suppresses itself for overlay `'scroll'` type.
 */
export function useScrollAreaCorner(options: UseScrollAreaCornerOptions) {
  const { scrollArea } = options;
  const element = useElement<HTMLElement>();

  const width = shallowRef(0);
  const height = shallowRef(0);

  const hasBoth = computed<boolean>(() =>
    scrollArea.type.value !== 'scroll'
    && scrollArea.scrollbarXEnabled.value
    && scrollArea.scrollbarYEnabled.value);

  const rendered = computed<boolean>(() => hasBoth.value && width.value > 0 && height.value > 0);

  function measure(): void {
    if (!hasBoth.value) {
      width.value = 0;
      height.value = 0;
      scrollArea.setCornerSize(0, 0);
      return;
    }
    const x = scrollArea.scrollbarX.value;
    const y = scrollArea.scrollbarY.value;
    const w = y ? y.offsetWidth : 0;
    const h = x ? x.offsetHeight : 0;
    width.value = w;
    height.value = h;
    scrollArea.setCornerSize(w, h);
  }

  watch(
    [() => scrollArea.scrollbarX.value, () => scrollArea.scrollbarY.value, hasBoth],
    ([x, y, both], _prev, onCleanup) => {
      measure();
      if (!both || (!x && !y) || typeof ResizeObserver === 'undefined')
        return;

      const ro = new ResizeObserver(measure);
      if (x)
        ro.observe(x);
      if (y)
        ro.observe(y);

      onCleanup(() => {
        ro.disconnect();
      });
    },
    { immediate: true, flush: 'post' },
  );

  onScopeDispose(() => {
    scrollArea.setCornerSize(0, 0);
  });

  const corner = definePart(() => {
    const isRtl = scrollArea.dir.value === 'rtl';
    return {
      'data-scroll-area-corner': '',
      style: {
        width: `${width.value}px`,
        height: `${height.value}px`,
        position: 'absolute' as const,
        right: isRtl ? undefined : 0,
        left: isRtl ? 0 : undefined,
        bottom: 0,
      },
    };
  }, element.setRef);

  return {
    width: readonly(width),
    height: readonly(height),
    rendered,
    element: element.el,
    measure,
    parts: {
      corner,
    },
  };
}

export type UseScrollAreaCornerReturn = ReturnType<typeof useScrollAreaCorner>;
