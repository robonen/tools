import type { Middleware, Placement, ReferenceElement } from '@floating-ui/vue';
import type { MaybeRefOrGetter } from 'vue';
import type { Align, Side } from './placement';
import type { UsePopperReturn } from './usePopper';
import { arrow as arrowMiddleware, autoUpdate, flip, hide, limitShift, offset, shift, size, useFloating } from '@floating-ui/vue';
import { toArray } from '@robonen/stdlib';
import { useResizeObserver } from '@robonen/vue';
import { computed, shallowRef, toValue, watch, watchEffect } from 'vue';
import { definePart, useElement } from '../../../core/parts';
import { getSideAndAlignFromPlacement, isNotNull, transformOrigin } from './placement';

const NO_ANIMATION_STYLE = Object.freeze({ animation: 'none' });

export interface UsePopperContentOptions {
  /** The popper this content belongs to (`usePopper`). */
  popper: Pick<UsePopperReturn, 'anchor'>;
  /** The preferred side of the anchor. @default 'bottom' */
  side?: MaybeRefOrGetter<Side | undefined>;
  /** The distance (px) from the anchor. @default 0 */
  sideOffset?: MaybeRefOrGetter<number | undefined>;
  /** Flip to the opposite side on a collision. @default true */
  sideFlip?: MaybeRefOrGetter<boolean | undefined>;
  /** The preferred alignment against the anchor. @default 'center' */
  align?: MaybeRefOrGetter<Align | undefined>;
  /** The offset (px) from the alignment edge. @default 0 */
  alignOffset?: MaybeRefOrGetter<number | undefined>;
  /** Flip the alignment on a collision. @default true */
  alignFlip?: MaybeRefOrGetter<boolean | undefined>;
  /** Move to stay inside the boundary. @default true */
  avoidCollisions?: MaybeRefOrGetter<boolean | undefined>;
  /** The collision boundary. @default the viewport */
  collisionBoundary?: MaybeRefOrGetter<Array<Element | null> | Element | null | undefined>;
  /** The distance (px) from the boundary that counts as a collision. @default 0 */
  collisionPadding?: MaybeRefOrGetter<number | Partial<Record<Side, number>> | undefined>;
  /** The padding (px) between the arrow and the content edges. @default 0 */
  arrowPadding?: MaybeRefOrGetter<number | undefined>;
  /** Hide the arrow when it can't point at the anchor's center. @default true */
  hideShiftedArrow?: MaybeRefOrGetter<boolean | undefined>;
  /** `'always'` keeps it next to the anchor even when that overflows. @default 'partial' */
  sticky?: MaybeRefOrGetter<'always' | 'partial' | undefined>;
  /** Hide it while the anchor is scrolled out of view. @default false */
  hideWhenDetached?: MaybeRefOrGetter<boolean | undefined>;
  /** @default 'fixed' */
  positionStrategy?: MaybeRefOrGetter<'absolute' | 'fixed' | undefined>;
  /** `'always'` updates the position every frame. @default 'optimized' */
  updatePositionStrategy?: MaybeRefOrGetter<'always' | 'optimized' | undefined>;
  /** Don't update the position on layout shifts. @default false */
  disableUpdateOnLayoutShift?: MaybeRefOrGetter<boolean | undefined>;
  /** Keep it inside the viewport over keeping the side. @default false */
  prioritizePosition?: MaybeRefOrGetter<boolean | undefined>;
  /** Place it against this instead of the popper's anchor. */
  reference?: MaybeRefOrGetter<ReferenceElement | undefined>;
  /** It got its first position (and again after it lost and regained one). */
  onPlaced?: () => void;
}

/**
 * The floating element: placed on a side of the anchor and kept there on
 * scroll, resize and layout shifts while it is in the page, moved or flipped
 * to stay inside the boundary. Two parts: `wrapper`, the positioned element,
 * and `content` inside it, with `data-side` / `data-align` (where it ended up)
 * for styling and animations. The wrapper carries `--popper-transform-origin`,
 * `--popper-available-width/height` and `--popper-anchor-width/height`.
 */
export function usePopperContent(options: UsePopperContentOptions) {
  const { popper } = options;
  const floating = useElement<HTMLElement>();
  const contentElement = useElement<HTMLElement>();
  const arrowElement = shallowRef<HTMLElement | null>(null);
  const arrowWidth = shallowRef(0);
  const arrowHeight = shallowRef(0);

  useResizeObserver(arrowElement, ([entry]) => {
    if (!entry)
      return;

    const box = entry.borderBoxSize[0];

    if (box) {
      arrowWidth.value = box.inlineSize;
      arrowHeight.value = box.blockSize;
    }
    else {
      const rect = entry.target.getBoundingClientRect();
      arrowWidth.value = rect.width;
      arrowHeight.value = rect.height;
    }
  });

  const placement = computed<Placement>(() => {
    const side = toValue(options.side) ?? 'bottom';
    const align = toValue(options.align) ?? 'center';
    return (align === 'center' ? side : `${side}-${align}`) as Placement;
  });

  const middleware = computed<Middleware[]>(() => {
    const padding = toValue(options.collisionPadding) ?? 0;
    const boundary = toArray(toValue(options.collisionBoundary));
    const overflow = {
      padding: typeof padding === 'number' ? padding : { top: 0, right: 0, bottom: 0, left: 0, ...padding },
      boundary: boundary.filter(isNotNull),
      altBoundary: boundary.length > 0,
    };
    const avoidCollisions = toValue(options.avoidCollisions) !== false;
    const prioritize = toValue(options.prioritizePosition) === true;
    const flipping = avoidCollisions && flip({
      ...overflow,
      mainAxis: toValue(options.sideFlip) !== false,
      crossAxis: toValue(options.alignFlip) !== false,
    });
    const arrow = arrowElement.value;

    return [
      offset({ mainAxis: (toValue(options.sideOffset) ?? 0) + arrowHeight.value, alignmentAxis: toValue(options.alignOffset) ?? 0 }),
      prioritize && flipping,
      avoidCollisions && shift({
        ...overflow,
        mainAxis: true,
        crossAxis: prioritize,
        limiter: (toValue(options.sticky) ?? 'partial') === 'partial' ? limitShift() : undefined,
      }),
      !prioritize && flipping,
      size({
        ...overflow,
        apply: ({ elements, rects, availableWidth, availableHeight }) => {
          const style = elements.floating.style;
          style.setProperty('--popper-available-width', `${availableWidth}px`);
          style.setProperty('--popper-available-height', `${availableHeight}px`);
          style.setProperty('--popper-anchor-width', `${rects.reference.width}px`);
          style.setProperty('--popper-anchor-height', `${rects.reference.height}px`);
        },
      }),
      arrow && arrowMiddleware({ element: arrow, padding: toValue(options.arrowPadding) ?? 0 }),
      transformOrigin({ arrowWidth: arrowWidth.value, arrowHeight: arrowHeight.value }),
      toValue(options.hideWhenDetached) === true && hide({ strategy: 'referenceHidden', ...overflow }),
    ].filter(Boolean) as Middleware[];
  });

  const reference = computed(() => toValue(options.reference) ?? popper.anchor.value);

  // The floating element joins positioning after the render: Vapor sets refs before it inserts the
  // element (a teleported one sits in a fragment then), and the listeners need its place in the page.
  const placedFloating = shallowRef<HTMLElement | null>(null);

  watch(floating.el, (el) => {
    placedFloating.value = el;
  }, { immediate: true, flush: 'post' });

  const { floatingStyles, placement: placed, isPositioned, middlewareData, update } = useFloating(reference, placedFloating, {
    strategy: () => toValue(options.positionStrategy) ?? 'fixed',
    placement,
    middleware,
    // Listens only while both elements are in the page.
    whileElementsMounted: (...args) => autoUpdate(...args, {
      layoutShift: toValue(options.disableUpdateOnLayoutShift) !== true,
      animationFrame: toValue(options.updatePositionStrategy) === 'always',
    }),
  });

  const sideAndAlign = computed(() => getSideAndAlignFromPlacement(placed.value));
  const placedSide = computed(() => sideAndAlign.value[0]);
  const placedAlign = computed(() => sideAndAlign.value[1]);

  watch(isPositioned, (positioned) => {
    if (positioned)
      options.onPlaced?.();
  }, { flush: 'post', immediate: true });

  const shouldHideArrow = computed(() => toValue(options.hideShiftedArrow) !== false && middlewareData.value.arrow?.centerOffset !== 0);
  const arrowX = computed(() => middlewareData.value.arrow?.x ?? 0);
  const arrowY = computed(() => middlewareData.value.arrow?.y ?? 0);

  // The wrapper sits on the content's layer.
  const zIndex = shallowRef('');

  watchEffect(() => {
    const el = contentElement.el.value;

    if (el)
      zIndex.value = globalThis.getComputedStyle(el).zIndex;
  });

  const wrapper = definePart(() => {
    const data = middlewareData.value;
    const referenceHidden = data.hide?.referenceHidden;

    return {
      'data-popper-content-wrapper': '',
      style: {
        ...floatingStyles.value,
        // Off screen until the first position, so it never flashes at 0,0.
        transform: isPositioned.value ? floatingStyles.value.transform : 'translate(0, -200%)',
        minWidth: 'max-content',
        zIndex: zIndex.value,
        '--popper-transform-origin': `${data.transformOrigin?.x ?? ''} ${data.transformOrigin?.y ?? ''}`.trim(),
        visibility: referenceHidden ? 'hidden' : undefined,
        pointerEvents: referenceHidden ? 'none' : undefined,
      },
    };
  }, floating.setRef);

  const content = definePart(() => ({
    'data-side': placedSide.value,
    'data-align': placedAlign.value,
    // The entry animation waits for the first position.
    style: isPositioned.value ? undefined : NO_ANIMATION_STYLE,
  }), contentElement.setRef);

  return {
    placedSide,
    placedAlign,
    isPositioned,
    arrowX,
    arrowY,
    shouldHideArrow,
    /** The content element (inside the wrapper). */
    element: contentElement.el,
    /** Repositions now, e.g. after the content changed its size in a way nothing observes. */
    update,
    /** Registers the arrow (`usePopperArrow` does it). */
    setArrow: (el: HTMLElement | null) => {
      arrowElement.value = el;
    },
    parts: { wrapper, content },
  };
}

export type UsePopperContentReturn = ReturnType<typeof usePopperContent>;
