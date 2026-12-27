import type { CSSProperties, MaybeRefOrGetter } from 'vue';
import type { Side } from './placement';
import type { UsePopperContentReturn } from './usePopperContent';
import { computed, toValue } from 'vue';
import { definePart, useElement } from '../../../core/parts';

const OPPOSITE_SIDE: Record<Side, Side> = { top: 'bottom', right: 'left', bottom: 'top', left: 'right' };

const TRANSFORM_ORIGIN: Record<Side, string> = { top: '', right: '0 0', bottom: 'center 0', left: '100% 0' };

const TRANSFORM: Record<Side, string> = {
  top: 'translateY(100%)',
  right: 'translateY(50%) rotate(90deg) translateX(-50%)',
  bottom: 'rotate(180deg)',
  left: 'translateY(50%) rotate(-90deg) translateX(50%)',
};

// Drawn in a 12×6 box that stretches to any size (`preserveAspectRatio="none"`).
const ARROW_PATH = 'M0 0L6 6L12 0';
const ARROW_PATH_ROUNDED = 'M0 0L4.58579 4.58579C5.36683 5.36683 6.63316 5.36684 7.41421 4.58579L12 0';

export interface UsePopperArrowOptions {
  /** The content it belongs to (`usePopperContent`). */
  content: Pick<UsePopperContentReturn, 'placedSide' | 'arrowX' | 'arrowY' | 'shouldHideArrow' | 'setArrow'>;
  /** @default 10 */
  width?: MaybeRefOrGetter<number | undefined>;
  /** @default 5 */
  height?: MaybeRefOrGetter<number | undefined>;
  /** The rounded tip for the built-in path. @default false */
  rounded?: MaybeRefOrGetter<boolean | undefined>;
}

/**
 * The arrow that points from the content at the anchor, turned to the side
 * the content ended up on and hidden when it can't reach the anchor's center.
 * Parts: `wrapper` (positioned, measured for the offset), `arrow` (the sized
 * box inside) and `svg` (`arrow` plus the `viewBox` for the built-in `path`).
 */
export function usePopperArrow(options: UsePopperArrowOptions) {
  const { content } = options;
  const element = useElement<Element>();

  const wrapper = definePart(() => {
    const side = content.placedSide.value;
    const x = content.arrowX.value;
    const y = content.arrowY.value;

    return {
      style: {
        position: 'absolute',
        left: x ? `${x}px` : undefined,
        top: y ? `${y}px` : undefined,
        [OPPOSITE_SIDE[side]]: 0,
        transformOrigin: TRANSFORM_ORIGIN[side],
        transform: TRANSFORM[side],
        visibility: content.shouldHideArrow.value ? 'hidden' : undefined,
      } as CSSProperties,
    };
  }, (el) => {
    content.setArrow(el instanceof HTMLElement ? el : null);
  });

  const arrow = definePart(() => ({
    style: { display: 'block' },
    width: toValue(options.width) ?? 10,
    height: toValue(options.height) ?? 5,
  }), element.setRef);

  const svg = definePart(() => ({ ...arrow.value, viewBox: '0 0 12 6', preserveAspectRatio: 'none' }));

  return {
    /** The arrow element (inside the wrapper). */
    element: element.el,
    path: computed(() => (toValue(options.rounded) ? ARROW_PATH_ROUNDED : ARROW_PATH)),
    parts: { wrapper, arrow, svg },
  };
}

export type UsePopperArrowReturn = ReturnType<typeof usePopperArrow>;
