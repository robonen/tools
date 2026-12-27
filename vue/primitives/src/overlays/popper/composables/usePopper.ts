import type { ReferenceElement } from '@floating-ui/vue';
import { shallowRef } from 'vue';

/**
 * Anything with a box to position against: an element, or a virtual reference
 * (a point, a text range, an element outside the component).
 */
export interface Measurable {
  getBoundingClientRect: () => DOMRect;
}

/**
 * The building block of anchored overlays (tooltips, popovers, menus,
 * selects): holds the anchor that `usePopperContent` places the floating
 * element against. Set it with `usePopperAnchor`, or call `setAnchor` with
 * any element or virtual reference.
 *
 * @example
 * const popper = usePopper();
 * const { parts: { anchor } } = usePopperAnchor({ popper });
 * const { parts: { wrapper, content } } = usePopperContent({ popper, side: 'top' });
 */
export function usePopper() {
  const anchor = shallowRef<ReferenceElement | undefined>(undefined);

  return {
    /** What the content is placed against. */
    anchor,
    setAnchor: (value: ReferenceElement | null | undefined) => {
      anchor.value = value ?? undefined;
    },
  };
}

export type UsePopperReturn = ReturnType<typeof usePopper>;
