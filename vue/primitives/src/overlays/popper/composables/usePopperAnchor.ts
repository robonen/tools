import type { ReferenceElement } from '@floating-ui/vue';
import type { MaybeRefOrGetter } from 'vue';
import type { UsePopperReturn } from './usePopper';
import { onScopeDispose, toValue, watchEffect } from 'vue';
import { definePart, useElement } from '../../../core/parts';

export interface UsePopperAnchorOptions {
  /** The popper it anchors (`usePopper`). */
  popper: Pick<UsePopperReturn, 'anchor' | 'setAnchor'>;
  /** Anchor to this (an element or a virtual reference) instead of the bound element. */
  reference?: MaybeRefOrGetter<ReferenceElement | undefined>;
}

/** Makes the bound element (or `reference`) the popper's anchor. The last anchor bound wins. */
export function usePopperAnchor(options: UsePopperAnchorOptions) {
  const { popper } = options;
  const element = useElement<HTMLElement>();
  const current = () => toValue(options.reference) ?? element.el.value ?? undefined;

  watchEffect(() => {
    const value = current();

    if (value !== undefined)
      popper.setAnchor(value);
  }, { flush: 'post' });

  onScopeDispose(() => {
    if (popper.anchor.value !== undefined && popper.anchor.value === current())
      popper.setAnchor(undefined);
  });

  const anchor = definePart(() => ({}), element.setRef);

  return {
    element: element.el,
    parts: { anchor },
  };
}

export type UsePopperAnchorReturn = ReturnType<typeof usePopperAnchor>;
