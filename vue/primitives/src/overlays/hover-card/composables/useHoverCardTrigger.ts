import type { ReferenceElement } from '@floating-ui/vue';
import type { MaybeRefOrGetter } from 'vue';
import type { UseHoverCardReturn } from './useHoverCard';
import { definePart, mergeParts } from '../../../core/parts';
import { usePopperAnchor } from '../../popper/composables/usePopperAnchor';
import { isTouch } from './utils';

export interface UseHoverCardTriggerOptions {
  /** The hover card it opens (`useHoverCard`). */
  hoverCard: UseHoverCardReturn;
  /** Place the card against this (an element or a virtual reference) instead of the trigger. */
  reference?: MaybeRefOrGetter<ReferenceElement | undefined>;
}

/**
 * The element that opens the card while hovered or focused (usually a link),
 * and that the card is placed against. Marks itself as a grace-area trigger:
 * moving onto another one closes this card at once.
 */
export function useHoverCardTrigger(options: UseHoverCardTriggerOptions) {
  const { hoverCard } = options;
  const anchor = usePopperAnchor({ popper: hoverCard.popper, reference: options.reference });

  const trigger = definePart(() => mergeParts(anchor.parts.anchor.value, {
    'data-state': hoverCard.open.value ? 'open' : 'closed',
    'data-hover-card-trigger': '',
    'data-grace-area-trigger': '',
    ref: hoverCard.setTriggerRef,
    onPointerenter: (event: PointerEvent) => {
      if (!isTouch(event))
        hoverCard.show({ reason: 'hover', source: 'user', event });
    },
    onPointerleave: (event: PointerEvent) => {
      if (isTouch(event))
        return;

      // After the grace area's own listener ran: crossing to the card is not leaving, and
      // neither is landing on it (the grace area is gone by then, the pointer is on the card).
      setTimeout(() => {
        if (!hoverCard.isPointerInTransit.value && !hoverCard.contentElement.value?.matches(':hover'))
          hoverCard.hide({ reason: 'leave', source: 'user', event });
      }, 0);
    },
    onFocus: (event: FocusEvent) => {
      hoverCard.show({ reason: 'focus', source: 'user', event });
    },
    onBlur: (event: FocusEvent) => {
      hoverCard.hide({ reason: 'blur', source: 'user', event });
    },
  }));

  return {
    element: anchor.element,
    parts: { trigger },
  };
}

export type UseHoverCardTriggerReturn = ReturnType<typeof useHoverCardTrigger>;
