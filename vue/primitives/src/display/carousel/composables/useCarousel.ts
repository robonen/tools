import type { ChangeDetails, ChangeInit, KeymapOverrides, UseVirtualListAlign } from '@robonen/vue';
import type { CSSProperties, ComputedRef, MaybeRefOrGetter, ShallowRef } from 'vue';
import type { Direction } from '../../../utilities/config-provider';
import { byDocumentOrder, capturePointer, getOwnerDocument, releasePointer } from '@robonen/platform/browsers';
import { clamp, wrapIndex } from '@robonen/stdlib';
import {
  isFocusedElementEditable,
  useControllable,
  useEventListener,
  useId,
  useIntervalFn,
  useKeymap,
  usePreferredReducedMotion,
  useVirtualList,
} from '@robonen/vue';
import { computed, onScopeDispose, shallowRef, toValue, triggerRef, watch } from 'vue';
import { useAgentDescriptor } from '../../../core/agent/descriptor';
import { HIDDEN_STYLE } from '../../../core/behaviors/hiddenStyle';
import { nativeButtonAttrs, useNativeButton } from '../../../core/behaviors/useNativeButton';
import { definePart, useElement } from '../../../core/parts';
import { useDirection } from '../../../utilities/config-provider';

export type CarouselOrientation = 'horizontal' | 'vertical';
export type CarouselAlign = UseVirtualListAlign;
export type CarouselChangeReason = 'prev' | 'next' | 'indicator' | 'scroll' | 'drag' | 'keyboard' | 'autoplay' | 'programmatic';
export type CarouselKeyAction = 'prev' | 'next' | 'first' | 'last';

export interface CarouselAutoplayOptions {
  /** Milliseconds between slide advances. @default 4000 */
  delay?: number;
  /** Pause autoplay while pointer hovers over the carousel. @default true */
  pauseOnHover?: boolean;
  /** Pause autoplay while focus is inside the carousel. @default true */
  pauseOnFocus?: boolean;
  /** Permanently stop autoplay on user navigation. @default false */
  stopOnInteraction?: boolean;
}

export interface RegisteredCarouselSlide {
  id: string;
  element: ShallowRef<HTMLElement | null>;
  registrationIndex: number;
}

export interface CarouselVirtualBridge {
  count: ComputedRef<number>;
  scrollTo: (index: number, options?: { align?: CarouselAlign; behavior?: ScrollBehavior }) => void;
}

const HORIZONTAL_KEYMAP: Record<string, CarouselKeyAction> = {
  ArrowLeft: 'prev',
  ArrowRight: 'next',
  Home: 'first',
  End: 'last',
};

const VERTICAL_KEYMAP: Record<string, CarouselKeyAction> = {
  ArrowUp: 'prev',
  ArrowDown: 'next',
  Home: 'first',
  End: 'last',
};

const TRACK_STYLE_ROW = Object.freeze({ display: 'flex', flexDirection: 'row' as const });
const TRACK_STYLE_COL = Object.freeze({ display: 'flex', flexDirection: 'column' as const });

export interface UseCarouselOptions {
  /** Controlled active slide index (`0`-based). */
  modelValue?: MaybeRefOrGetter<number | undefined>;
  /** Initial uncontrolled slide index. @default 0 */
  defaultValue?: number;
  /** Scroll axis (`'horizontal' | 'vertical'`). @default 'horizontal' */
  orientation?: MaybeRefOrGetter<CarouselOrientation | undefined>;
  /** Reading direction (`'ltr' | 'rtl'`, inherits from `ConfigProvider`). */
  dir?: MaybeRefOrGetter<Direction | undefined>;
  /** Wrap from last slide to first and vice versa. @default false */
  loop?: MaybeRefOrGetter<boolean | undefined>;
  /** Number of slides to step on `prev()` / `next()`. @default 1 */
  slidesPerScroll?: MaybeRefOrGetter<number | undefined>;
  /** Alignment when scrolling to a slide (`'start' | 'center' | 'end' | 'auto'`). @default 'start' */
  align?: MaybeRefOrGetter<CarouselAlign | undefined>;
  /** Enable pointer drag scrolling on the viewport. @default true */
  draggable?: MaybeRefOrGetter<boolean | undefined>;
  /** Autoplay config: `true` (4000ms), delay in ms, or options object. @default false */
  autoplay?: MaybeRefOrGetter<boolean | number | CarouselAutoplayOptions | undefined>;
  /** Explicit slide count override (auto-populated by `CarouselVirtualizer` or `CarouselSlide`). */
  slideCount?: MaybeRefOrGetter<number | undefined>;
  /** Disable interactive controls. @default false */
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  /** Optional explicit DOM id. */
  id?: MaybeRefOrGetter<string | undefined>;
  /** Custom keyboard mapping. */
  keymap?: MaybeRefOrGetter<KeymapOverrides<CarouselKeyAction> | undefined>;
  onBeforeChange?: (index: number, details: ChangeDetails<CarouselChangeReason>) => void;
  onChange?: (index: number, details: ChangeDetails<CarouselChangeReason>) => void;
}

export function useCarousel(options: UseCarouselOptions = {}) {
  const rootEl = useElement<HTMLElement>();
  const viewportEl = useElement<HTMLElement>();
  const trackEl = useElement<HTMLElement>();
  const prevEl = useElement<HTMLElement>();
  const nextEl = useElement<HTMLElement>();
  const autoplayEl = useElement<HTMLElement>();

  const id = useId(() => toValue(options.id), 'carousel');
  const orientation = computed<CarouselOrientation>(() =>
    toValue(options.orientation) === 'vertical' ? 'vertical' : 'horizontal');
  const dir = useDirection(computed(() => toValue(options.dir)));
  const loop = computed(() => toValue(options.loop) === true);
  const slidesPerScroll = computed(() => Math.max(1, Math.trunc(toValue(options.slidesPerScroll) ?? 1)));
  const align = computed<CarouselAlign>(() => toValue(options.align) ?? 'start');
  const draggable = computed(() => toValue(options.draggable) !== false);
  const disabled = computed(() => toValue(options.disabled) === true);

  const slidesRef = shallowRef<RegisteredCarouselSlide[]>([]);
  const virtualBridge = shallowRef<CarouselVirtualBridge | null>(null);
  let nextSlideReg = 0;

  const orderedSlides = computed<RegisteredCarouselSlide[]>(() => {
    const raw = slidesRef.value;
    if (raw.length <= 1)
      return raw;
    return [...raw].sort((a, b) => {
      const domCmp = byDocumentOrder(a.element.value, b.element.value);
      if (domCmp !== 0)
        return domCmp;
      return a.registrationIndex - b.registrationIndex;
    });
  });

  const slideIndexMap = computed<Map<string, number>>(() => {
    const map = new Map<string, number>();
    const list = orderedSlides.value;
    for (let i = 0; i < list.length; i++)
      map.set(list[i]!.id, i);
    return map;
  });

  const totalCount = computed<number>(() => {
    const explicit = toValue(options.slideCount);
    if (explicit !== undefined && Number.isFinite(explicit))
      return Math.max(0, Math.trunc(explicit));
    if (virtualBridge.value)
      return virtualBridge.value.count.value;
    return slidesRef.value.length;
  });

  const model = useControllable<number, CarouselChangeReason>({
    value: options.modelValue,
    defaultValue: options.defaultValue ?? 0,
    onBeforeChange: options.onBeforeChange,
    onChange: options.onChange,
  });

  const activeIndex = computed<number>(() => {
    const count = totalCount.value;
    if (count === 0)
      return 0;
    return clamp(Math.trunc(model.value.value), 0, count - 1);
  });

  const pageCount = computed<number>(() => {
    const count = totalCount.value;
    if (count === 0)
      return 0;
    return Math.ceil(count / slidesPerScroll.value);
  });

  const progress = computed<number>(() => {
    const count = totalCount.value;
    if (count <= 1)
      return 0;
    return activeIndex.value / (count - 1);
  });

  const canPrev = computed<boolean>(() =>
    !disabled.value && totalCount.value > 1 && (loop.value || activeIndex.value > 0));
  const canNext = computed<boolean>(() =>
    !disabled.value && totalCount.value > 1 && (loop.value || activeIndex.value < totalCount.value - 1));

  // Autoplay configuration & state
  const autoplayConfig = computed<Required<CarouselAutoplayOptions> | null>(() => {
    const raw = toValue(options.autoplay);
    if (!raw)
      return null;
    if (raw === true)
      return { delay: 4000, pauseOnHover: true, pauseOnFocus: true, stopOnInteraction: false };
    if (typeof raw === 'number')
      return { delay: Math.max(200, raw), pauseOnHover: true, pauseOnFocus: true, stopOnInteraction: false };
    return {
      delay: Math.max(200, raw.delay ?? 4000),
      pauseOnHover: raw.pauseOnHover !== false,
      pauseOnFocus: raw.pauseOnFocus !== false,
      stopOnInteraction: raw.stopOnInteraction === true,
    };
  });

  const reducedMotion = usePreferredReducedMotion();
  const userPaused = shallowRef(false);
  const hovering = shallowRef(false);
  const focusedWithin = shallowRef(false);
  const documentHidden = shallowRef(false);

  const isPlaying = computed<boolean>(() => {
    const cfg = autoplayConfig.value;
    if (!cfg || disabled.value || userPaused.value || reducedMotion.value === 'reduce' || totalCount.value <= 1)
      return false;
    if (documentHidden.value)
      return false;
    if (cfg.pauseOnHover && hovering.value)
      return false;
    if (cfg.pauseOnFocus && focusedWithin.value)
      return false;
    return true;
  });

  const autoplayInterval = useIntervalFn(() => {
    if (!isPlaying.value)
      return;
    const count = totalCount.value;
    if (count <= 1)
      return;
    const nextIdx = activeIndex.value + slidesPerScroll.value;
    const target = nextIdx < count ? nextIdx : (loop.value ? 0 : activeIndex.value);
    if (target !== activeIndex.value)
      scrollTo(target, { reason: 'autoplay', source: 'api' });
  }, () => autoplayConfig.value?.delay ?? 4000, { immediate: false });

  watch(isPlaying, (playing) => {
    if (playing)
      autoplayInterval.resume();
    else
      autoplayInterval.pause();
  }, { immediate: true });

  useEventListener(
    () => (autoplayConfig.value ? (getOwnerDocument(rootEl.el.value) ?? undefined) : undefined),
    'visibilitychange',
    () => {
      const doc = getOwnerDocument(rootEl.el.value);
      documentHidden.value = doc?.visibilityState === 'hidden';
    },
  );

  let scrollingInternally = false;

  function scrollViewportToIndex(index: number, behavior: ScrollBehavior = 'auto'): void {
    if (virtualBridge.value) {
      virtualBridge.value.scrollTo(index, { align: align.value, behavior });
      return;
    }

    const vp = viewportEl.el.value;
    const slide = orderedSlides.value[index]?.element.value;
    if (!vp || !slide)
      return;

    const isVert = orientation.value === 'vertical';
    const isRtl = !isVert && dir.value === 'rtl';
    const slideStart = isVert ? slide.offsetTop : slide.offsetLeft;
    const slideSize = isVert ? slide.offsetHeight : slide.offsetWidth;
    const vpSize = isVert ? vp.clientHeight : vp.clientWidth;

    let target = slideStart;
    if (align.value === 'center')
      target = slideStart - (vpSize - slideSize) / 2;
    else if (align.value === 'end')
      target = slideStart - (vpSize - slideSize);

    const clampedTarget = isRtl ? target : Math.max(0, target);
    if (typeof vp.scrollTo === 'function')
      vp.scrollTo(isVert ? { top: clampedTarget, behavior } : { left: clampedTarget, behavior });
    else if (isVert)
      vp.scrollTop = clampedTarget;
    else
      vp.scrollLeft = clampedTarget;
  }

  // Keep viewport in sync when `modelValue` is updated externally (e.g. "Jump #5000").
  watch(activeIndex, (nextIdx) => {
    if (scrollingInternally)
      return;
    scrollViewportToIndex(nextIdx, 'auto');
  }, { flush: 'post' });

  function scrollTo(
    index: number,
    init?: ChangeInit<CarouselChangeReason>,
    behavior: ScrollBehavior = 'auto',
  ): boolean {
    const count = totalCount.value;
    if (count === 0)
      return false;

    const trunc = Math.trunc(index);
    const target = loop.value ? wrapIndex(trunc, count) : clamp(trunc, 0, count - 1);

    const resolvedInit = init ?? { reason: 'programmatic', source: 'api' };
    if (resolvedInit.source === 'user' && autoplayConfig.value?.stopOnInteraction)
      userPaused.value = true;

    scrollingInternally = true;
    const accepted = model.set(target, resolvedInit);
    scrollingInternally = false;
    if (accepted)
      scrollViewportToIndex(target, behavior);
    return accepted;
  }

  function prev(init?: ChangeInit<CarouselChangeReason>): boolean {
    if (!canPrev.value)
      return false;
    return scrollTo(activeIndex.value - slidesPerScroll.value, init ?? { reason: 'prev', source: 'user' });
  }

  function next(init?: ChangeInit<CarouselChangeReason>): boolean {
    if (!canNext.value)
      return false;
    return scrollTo(activeIndex.value + slidesPerScroll.value, init ?? { reason: 'next', source: 'user' });
  }

  function play(): void {
    userPaused.value = false;
  }

  function pause(): void {
    userPaused.value = true;
  }

  function toggleAutoplay(): void {
    userPaused.value = !userPaused.value;
  }

  function registerSlide(slide: Omit<RegisteredCarouselSlide, 'registrationIndex'>): () => void {
    const entry: RegisteredCarouselSlide = { ...slide, registrationIndex: nextSlideReg++ };
    slidesRef.value.push(entry);
    triggerRef(slidesRef);
    return () => {
      const idx = slidesRef.value.indexOf(entry);
      if (idx !== -1) {
        slidesRef.value.splice(idx, 1);
        triggerRef(slidesRef);
      }
    };
  }

  function attachVirtualizer(bridge: CarouselVirtualBridge): () => void {
    virtualBridge.value = bridge;
    return () => {
      if (virtualBridge.value === bridge)
        virtualBridge.value = null;
    };
  }

  // Pointer drag scrolling on viewport
  const isDragging = shallowRef(false);
  let dragPointerId = -1;
  let dragStartPos = 0;
  let dragStartScroll = 0;

  function onViewportPointerdown(event: PointerEvent): void {
    if (!draggable.value || disabled.value || event.button !== 0)
      return;
    const vp = viewportEl.el.value;
    if (!vp)
      return;
    dragPointerId = event.pointerId;
    const isVert = orientation.value === 'vertical';
    dragStartPos = isVert ? event.clientY : event.clientX;
    dragStartScroll = isVert ? vp.scrollTop : vp.scrollLeft;
    isDragging.value = true;
    capturePointer(vp, event.pointerId);
  }

  function onViewportPointermove(event: PointerEvent): void {
    if (!isDragging.value || event.pointerId !== dragPointerId)
      return;
    const vp = viewportEl.el.value;
    if (!vp)
      return;
    const isVert = orientation.value === 'vertical';
    const currentPos = isVert ? event.clientY : event.clientX;
    const delta = dragStartPos - currentPos;
    if (isVert)
      vp.scrollTop = dragStartScroll + delta;
    else
      vp.scrollLeft = dragStartScroll + delta;
  }

  function endViewportDrag(event: PointerEvent): void {
    if (!isDragging.value || event.pointerId !== dragPointerId)
      return;
    const vp = viewportEl.el.value;
    releasePointer(vp, event.pointerId);
    const isVert = orientation.value === 'vertical';
    const endPos = isVert ? event.clientY : event.clientX;
    const moved = dragStartPos - endPos;
    const rtlFlip = !isVert && dir.value === 'rtl' ? -1 : 1;
    dragPointerId = -1;
    isDragging.value = false;

    if (Math.abs(moved) >= 32) {
      if (moved * rtlFlip > 0)
        next({ reason: 'drag', source: 'user', event });
      else
        prev({ reason: 'drag', source: 'user', event });
    }
  }

  // Keyboard navigation
  const { resolve: resolveH } = useKeymap(HORIZONTAL_KEYMAP, () => toValue(options.keymap));
  const { resolve: resolveV } = useKeymap(VERTICAL_KEYMAP, () => toValue(options.keymap));

  function onKeydown(event: KeyboardEvent): void {
    if (disabled.value || isFocusedElementEditable(getOwnerDocument(rootEl.el.value) ?? undefined))
      return;
    const isVert = orientation.value === 'vertical';
    const action = isVert ? resolveV(event) : resolveH(event);
    if (!action)
      return;

    event.preventDefault();
    const rtlFlip = !isVert && dir.value === 'rtl';
    const init: ChangeInit<CarouselChangeReason> = { reason: 'keyboard', source: 'user', event };

    if (action === 'prev') {
      if (rtlFlip)
        next(init);
      else
        prev(init);
    }
    else if (action === 'next') {
      if (rtlFlip)
        prev(init);
      else
        next(init);
    }
    else if (action === 'first')
      scrollTo(0, init);
    else if (action === 'last')
      scrollTo(totalCount.value - 1, init);
  }

  const isPrevNativeButton = useNativeButton(prevEl.el);
  const isNextNativeButton = useNativeButton(nextEl.el);
  const isAutoplayNativeButton = useNativeButton(autoplayEl.el);

  function onRootPointerenter(): void {
    hovering.value = true;
  }
  function onRootPointerleave(): void {
    hovering.value = false;
  }
  function onRootFocusin(): void {
    focusedWithin.value = true;
  }
  function onRootFocusout(event: FocusEvent): void {
    const nextTarget = event.relatedTarget as Node | null;
    if (!nextTarget || !rootEl.el.value?.contains(nextTarget))
      focusedWithin.value = false;
  }
  function onPrevClick(event: MouseEvent): void {
    prev({ reason: 'prev', source: 'user', event });
  }
  function onNextClick(event: MouseEvent): void {
    next({ reason: 'next', source: 'user', event });
  }
  function onAutoplayClick(): void {
    if (!disabled.value)
      toggleAutoplay();
  }

  const root = definePart(() => ({
    id: id.value,
    role: 'region' as const,
    'aria-roledescription': 'carousel',
    dir: dir.value,
    'data-orientation': orientation.value,
    'data-disabled': disabled.value ? '' : undefined,
    'data-dragging': isDragging.value ? '' : undefined,
    'data-playing': isPlaying.value ? '' : undefined,
    onPointerenter: onRootPointerenter,
    onPointerleave: onRootPointerleave,
    onFocusin: onRootFocusin,
    onFocusout: onRootFocusout,
    onKeydown,
  }), rootEl.setRef);

  const viewport = definePart(() => {
    const isVert = orientation.value === 'vertical';
    return {
      tabindex: disabled.value ? undefined : 0,
      'data-carousel-viewport': '',
      'data-orientation': orientation.value,
      'data-dragging': isDragging.value ? '' : undefined,
      style: {
        overflowX: disabled.value || isVert ? ('hidden' as const) : ('auto' as const),
        overflowY: disabled.value || !isVert ? ('hidden' as const) : ('auto' as const),
        scrollSnapType: isDragging.value
          ? 'none'
          : (isVert ? 'y mandatory' : 'x mandatory'),
        touchAction: isVert ? 'pan-x' : 'pan-y',
      },
      onPointerdown: onViewportPointerdown,
      onPointermove: onViewportPointermove,
      onPointerup: endViewportDrag,
      onPointercancel: endViewportDrag,
    };
  }, viewportEl.setRef);

  const track = definePart(() => ({
    'data-carousel-track': '',
    'data-orientation': orientation.value,
    style: orientation.value === 'vertical' ? TRACK_STYLE_COL : TRACK_STYLE_ROW,
  }), trackEl.setRef);

  const prevPart = definePart(() => ({
    ...nativeButtonAttrs(isPrevNativeButton.value, !canPrev.value),
    'data-disabled': !canPrev.value ? '' : undefined,
    onClick: onPrevClick,
  }), prevEl.setRef);

  const nextPart = definePart(() => ({
    ...nativeButtonAttrs(isNextNativeButton.value, !canNext.value),
    'data-disabled': !canNext.value ? '' : undefined,
    onClick: onNextClick,
  }), nextEl.setRef);

  const autoplayToggle = definePart(() => ({
    ...nativeButtonAttrs(isAutoplayNativeButton.value, disabled.value),
    'aria-pressed': isPlaying.value,
    'data-state': isPlaying.value ? 'playing' : 'paused',
    onClick: onAutoplayClick,
  }), autoplayEl.setRef);

  const statusText = computed(() =>
    totalCount.value > 0 ? `Slide ${activeIndex.value + 1} of ${totalCount.value}` : '');

  const status = definePart(() => ({
    'aria-live': isPlaying.value ? ('off' as const) : ('polite' as const),
    'aria-atomic': 'true' as const,
    style: HIDDEN_STYLE,
  }));

  useAgentDescriptor({
    kind: 'carousel',
    element: () => rootEl.el.value,
    disabled: () => disabled.value,
    state: () => ({
      value: activeIndex.value,
      count: totalCount.value,
      canPrev: canPrev.value,
      canNext: canNext.value,
      playing: isPlaying.value,
    }),
    actions: {
      setValue: (raw: unknown) => {
        const idx = typeof raw === 'number' ? raw : Number(raw);
        if (Number.isFinite(idx))
          scrollTo(idx, { reason: 'programmatic', source: 'agent' });
      },
      next: () => {
        next({ reason: 'next', source: 'agent' });
      },
      prev: () => {
        prev({ reason: 'prev', source: 'agent' });
      },
      toggleAutoplay: () => {
        toggleAutoplay();
      },
    },
  });

  return {
    id,
    orientation,
    dir,
    loop,
    align,
    slidesPerScroll,
    disabled,
    activeIndex,
    totalCount,
    pageCount,
    progress,
    canPrev,
    canNext,
    isPlaying,
    isDragging,
    statusText,
    element: rootEl.el,
    viewportElement: viewportEl.el,
    orderedSlides,
    slideIndexMap,
    scrollTo,
    prev,
    next,
    play,
    pause,
    toggleAutoplay,
    registerSlide,
    attachVirtualizer,
    parts: {
      root,
      viewport,
      track,
      prev: prevPart,
      next: nextPart,
      autoplayToggle,
      status,
    },
  };
}

export type UseCarouselReturn = ReturnType<typeof useCarousel>;

export interface UseCarouselSlideOptions {
  /** Enclosing carousel (`useCarousel`). */
  carousel: UseCarouselReturn;
  /** Optional explicit 0-based index (used in virtualized slides). */
  index?: MaybeRefOrGetter<number | undefined>;
  /** Optional explicit DOM id. */
  id?: MaybeRefOrGetter<string | undefined>;
}

export function useCarouselSlide(options: UseCarouselSlideOptions) {
  const { carousel } = options;
  const element = useElement<HTMLElement>();
  const id = useId(() => toValue(options.id), 'carousel-slide');
  const explicitIndex = computed(() => toValue(options.index));

  if (toValue(options.index) === undefined) {
    const unregister = carousel.registerSlide({ id: id.value, element: element.el });
    onScopeDispose(unregister);
  }

  const index = computed<number>(() => {
    const exp = explicitIndex.value;
    if (exp !== undefined)
      return exp;
    return carousel.slideIndexMap.value.get(id.value) ?? -1;
  });

  const isActive = computed<boolean>(() => index.value >= 0 && index.value === carousel.activeIndex.value);
  const slideStyle = computed(() => ({
    scrollSnapAlign: carousel.align.value === 'auto' ? 'start' : carousel.align.value,
    flexShrink: 0,
  }));

  const slide = definePart(() => {
    const i = index.value;
    const total = carousel.totalCount.value;
    return {
      id: id.value,
      role: 'group' as const,
      'aria-roledescription': 'slide',
      'aria-label': i >= 0 && total > 0 ? `${i + 1} of ${total}` : undefined,
      'data-carousel-slide': '',
      'data-index': i >= 0 ? i : undefined,
      'data-active': isActive.value ? '' : undefined,
      style: slideStyle.value,
    };
  }, element.setRef);

  return {
    id,
    index,
    isActive,
    element: element.el,
    parts: { slide },
  };
}

export type UseCarouselSlideReturn = ReturnType<typeof useCarouselSlide>;

export interface UseCarouselIndicatorOptions {
  /** Enclosing carousel (`useCarousel`). */
  carousel: UseCarouselReturn;
  /** Target slide or page index (`0`-based). */
  index: MaybeRefOrGetter<number>;
}

export function useCarouselIndicator(options: UseCarouselIndicatorOptions) {
  const { carousel } = options;
  const element = useElement<HTMLElement>();
  const isNativeButton = useNativeButton(element.el);
  const index = computed(() => Math.max(0, Math.trunc(toValue(options.index))));
  const isActive = computed(() => carousel.activeIndex.value === index.value);

  function onIndicatorClick(event: MouseEvent): void {
    if (!carousel.disabled.value)
      carousel.scrollTo(index.value, { reason: 'indicator', source: 'user', event });
  }

  const indicator = definePart(() => ({
    ...nativeButtonAttrs(isNativeButton.value, carousel.disabled.value),
    'aria-label': `Go to slide ${index.value + 1}`,
    'aria-current': isActive.value ? ('true' as const) : undefined,
    'data-active': isActive.value ? '' : undefined,
    'data-state': isActive.value ? 'active' : 'inactive',
    onClick: onIndicatorClick,
  }), element.setRef);

  return {
    index,
    isActive,
    element: element.el,
    parts: { indicator },
  };
}

export type UseCarouselIndicatorReturn = ReturnType<typeof useCarouselIndicator>;

export interface UseCarouselVirtualizerOptions<T> {
  /** Enclosing carousel (`useCarousel`). */
  carousel: UseCarouselReturn;
  /** Full dataset of slides (supports 10,000+ items at O(log N) via Fenwick tree). */
  items: MaybeRefOrGetter<readonly T[]>;
  /** Estimated slide size along the scroll axis in px, or per-item estimator. @default 300 */
  estimateSize?: number | ((item: T, index: number) => number);
  /** Extra slides mounted beyond the visible viewport window. @default 3 */
  overscan?: number;
  /** Gap between slides in px. @default 0 */
  gap?: number;
  /** Stable key extractor for dynamic datasets. */
  getItemKey?: (item: T, index: number) => PropertyKey;
}

export interface CarouselVirtualItemProps {
  ref: (el: unknown) => void;
  role: 'group';
  'aria-roledescription': 'slide';
  'aria-label': string;
  'data-carousel-slide': '';
  'data-index': number;
  'data-active': '' | undefined;
  style: CSSProperties;
}

export interface CarouselVirtualItem<T = unknown> {
  data: T;
  index: number;
  key: PropertyKey;
  start: number;
  size: number;
  isActive: boolean;
  props: CarouselVirtualItemProps;
}

/**
 * First-class Fenwick-tree virtualizer for `Carousel` powered by `@robonen/vue`'s
 * `useVirtualList`. Only visible slides + `overscan` are mounted in the DOM,
 * enabling smooth carousels with thousands of slides while keeping `prev()`,
 * `next()`, `scrollTo(index)`, indicators, and keyboard navigation at O(log N).
 */
export function useCarouselVirtualizer<T>(options: UseCarouselVirtualizerOptions<T>) {
  const { carousel } = options;
  const itemsRef = computed(() => toValue(options.items));
  const count = computed(() => itemsRef.value.length);

  const virtual = useVirtualList<T>(itemsRef, {
    axis: carousel.orientation.value === 'vertical' ? 'y' : 'x',
    estimateSize: options.estimateSize ?? 300,
    overscan: options.overscan ?? 3,
    gap: options.gap ?? 0,
    getItemKey: options.getItemKey,
    scrollElement: carousel.viewportElement,
  });

  const detach = carousel.attachVirtualizer({
    count,
    scrollTo: (index, opts) => {
      virtual.scrollTo(index, {
        align: opts?.align ?? carousel.align.value,
        behavior: opts?.behavior ?? 'auto',
      });
    },
  });
  onScopeDispose(detach);

  const items = computed<Array<CarouselVirtualItem<T>>>((prev) => {
    const list = virtual.list.value;
    const total = count.value;
    const active = carousel.activeIndex.value;
    const snapAlign = carousel.align.value === 'auto' ? 'start' : carousel.align.value;
    if (list.length === 0)
      return prev && prev.length === 0 ? prev : [];

    const prevLen = prev ? prev.length : 0;
    const prevStart = prevLen > 0 ? prev![0]!.index : -1;
    let allSame = prevLen === list.length;
    const out: Array<CarouselVirtualItem<T>> = [];

    for (let i = 0; i < list.length; i++) {
      const entry = list[i]!;
      const isAct = entry.index === active;
      const baseStyle = entry.props.style;
      const prevIdx = entry.index - prevStart;
      const candidate = prevIdx >= 0 && prevIdx < prevLen ? prev![prevIdx] : undefined;

      if (
        candidate
        && candidate.index === entry.index
        && Object.is(candidate.key, entry.key)
        && Object.is(candidate.data, entry.data)
        && candidate.start === entry.start
        && candidate.size === entry.size
        && candidate.isActive === isAct
        && candidate.props['aria-label'] === `${entry.index + 1} of ${total}`
        && candidate.props.style.scrollSnapAlign === snapAlign
        && candidate.props.style.transform === baseStyle.transform
      ) {
        out.push(candidate);
        if (allSame && prev![i] !== candidate)
          allSame = false;
      }
      else {
        allSame = false;
        const reusableStyle = candidate
          && candidate.props.style.transform === baseStyle.transform
          && candidate.props.style.scrollSnapAlign === snapAlign
          && candidate.props.style.width === baseStyle.width
          && candidate.props.style.height === baseStyle.height
          ? candidate.props.style
          : {
              position: baseStyle.position,
              top: baseStyle.top,
              left: baseStyle.left,
              width: baseStyle.width,
              height: baseStyle.height,
              transform: baseStyle.transform,
              scrollSnapAlign: snapAlign,
            };
        out.push({
          data: entry.data,
          index: entry.index,
          key: entry.key,
          start: entry.start,
          size: entry.size,
          isActive: isAct,
          props: {
            ref: entry.props.ref,
            role: 'group',
            'aria-roledescription': 'slide',
            'aria-label': `${entry.index + 1} of ${total}`,
            'data-carousel-slide': '',
            'data-index': entry.index,
            'data-active': isAct ? '' : undefined,
            style: reusableStyle,
          },
        });
      }
    }
    return allSame ? prev! : out;
  });

  const wrapper = definePart(() => ({
    'data-carousel-virtual-track': '',
    'data-orientation': carousel.orientation.value,
    style: virtual.wrapperProps.value.style,
  }));

  return {
    items,
    totalSize: virtual.totalSize,
    range: virtual.range,
    isScrolling: virtual.isScrolling,
    scrollTo: virtual.scrollTo,
    parts: { wrapper },
  };
}

export type UseCarouselVirtualizerReturn<T = unknown> = ReturnType<typeof useCarouselVirtualizer<T>>;
