import type { MaybeRefOrGetter } from 'vue';
import type { UsePopperContentOptions } from '../../popper/composables/usePopperContent';
import type { UseHoverCardReturn } from './useHoverCard';
import { useEventListener } from '@robonen/vue';
import { computed, nextTick, onScopeDispose, onWatcherCleanup, shallowRef, toValue, watch } from 'vue';
import { useDismissable } from '../../../core/behaviors/useDismissable';
import { usePresence } from '../../../core/behaviors/usePresence';
import { definePart, mergeParts, useElement } from '../../../core/parts';
import { useGraceArea } from '../../../internal/utils/useGraceArea';
import { usePopperContent } from '../../popper/composables/usePopperContent';
import { getTabbableNodes, isTouch } from './utils';

export interface UseHoverCardContentOptions extends Omit<UsePopperContentOptions, 'popper'> {
  /** The hover card this content belongs to (`useHoverCard`). */
  hoverCard: UseHoverCardReturn;
  /** Keep it rendered while closed too (for your own animations). */
  forceMount?: MaybeRefOrGetter<boolean | undefined>;
  /** Escape pressed. `preventDefault()` keeps it open. */
  onEscapeKeyDown?: (event: KeyboardEvent) => void;
  /** A pointer went down outside. `preventDefault()` keeps it open. */
  onPointerDownOutside?: (event: PointerEvent | MouseEvent) => void;
  /** Focus moved outside (it never closes the card on its own: leaving the trigger does). */
  onFocusOutside?: (event: FocusEvent) => void;
  /** Either of the two above, called first. `preventDefault()` keeps it open. */
  onInteractOutside?: (event: PointerEvent | MouseEvent | FocusEvent) => void;
}

/** `--hover-card-*` names for the popper's variables (static: Vue skips the diff). */
const HOVER_CARD_VARIABLES = Object.freeze({
  '--hover-card-content-transform-origin': 'var(--popper-transform-origin)',
  '--hover-card-content-available-width': 'var(--popper-available-width)',
  '--hover-card-content-available-height': 'var(--popper-available-height)',
  '--hover-card-trigger-width': 'var(--popper-anchor-width)',
  '--hover-card-trigger-height': 'var(--popper-anchor-height)',
});

const SELECTING_TEXT = Object.freeze({ 'user-select': 'text', '-webkit-user-select': 'text' });

/**
 * The card, placed against the trigger with `usePopperContent`: render the
 * `wrapper` part with the `content` part inside it while `rendered` is true.
 * Hovering it keeps it open, and the pointer can cross from the trigger to it.
 * Escape, a click outside, or scrolling the page under the trigger closes
 * it. Its links and buttons are out of the Tab order (keyboard users reach
 * the page they preview). Selecting text in it keeps it open, and the
 * selection stays inside it. Carries the `--hover-card-*` variables.
 */
export function useHoverCardContent(options: UseHoverCardContentOptions) {
  const { hoverCard } = options;
  const element = useElement<HTMLElement>();
  const presence = usePresence(hoverCard.open);
  const rendered = computed(() => presence.isPresent.value || toValue(options.forceMount) === true);

  onScopeDispose(hoverCard.registerPresence(() => presence.isPresent.value));

  // Behaviors run on the card while it is on screen, not while force-mounted and closed.
  const active = computed(() => (presence.isPresent.value ? element.el.value : null));
  const popperContent = usePopperContent({ ...options, popper: hoverCard.popper });

  watch(active, (el) => {
    hoverCard.contentElement.value = el;

    if (el) {
      for (const tabbable of getTabbableNodes(el))
        tabbable.setAttribute('tabindex', '-1');
    }
    else {
      hoverCard.hasSelection.value = false;
      hoverCard.isPointerDownOnContent.value = false;
    }
  }, { flush: 'post' });

  onScopeDispose(() => {
    if (hoverCard.contentElement.value === element.el.value)
      hoverCard.contentElement.value = null;
  });

  const dismissable = useDismissable({
    element: active,
    onEscapeKeyDown: event => options.onEscapeKeyDown?.(event),
    onPointerDownOutside: event => options.onPointerDownOutside?.(event),
    onFocusOutside: (event) => {
      options.onFocusOutside?.(event);
      event.preventDefault();
    },
    onInteractOutside: event => options.onInteractOutside?.(event),
    onDismiss: (reason, event) => hoverCard.setOpen(false, { reason, source: 'user', event }),
  });

  // The pointer leaving the trigger or the card for somewhere else closes it.
  const graceTrigger = computed(() => hoverCard.triggerElement.value ?? undefined);
  const graceContent = computed(() => active.value ?? undefined);
  const { onPointerExit } = useGraceArea(graceTrigger, graceContent, hoverCard.isPointerInTransit);

  onPointerExit(() => hoverCard.hide({ reason: 'leave', source: 'user' }));

  // A selection started in the card stays in it: the rest of the page is not selectable meanwhile.
  const containSelection = shallowRef(false);

  watch(containSelection, (contain) => {
    if (!contain)
      return;

    const { style } = globalThis.document.body;
    const userSelect = style.userSelect;
    const webkitUserSelect = style.webkitUserSelect;
    style.userSelect = 'none';
    style.webkitUserSelect = 'none';

    onWatcherCleanup(() => {
      style.userSelect = userSelect;
      style.webkitUserSelect = webkitUserSelect;
    });
  });

  useEventListener(() => (active.value ? globalThis.document : null), 'pointerup', () => {
    containSelection.value = false;
    hoverCard.isPointerDownOnContent.value = false;

    void nextTick(() => {
      if (globalThis.document.getSelection()?.toString())
        hoverCard.hasSelection.value = true;
    });
  });

  // Scrolling what holds the trigger moves the trigger away from the card.
  useEventListener(() => (active.value ? globalThis.document : null), 'scroll', (event: Event) => {
    const target = event.target as Node | null;
    const trigger = hoverCard.triggerElement.value;

    if (target && trigger && target.contains(trigger))
      hoverCard.setOpen(false, { reason: 'scroll', source: 'user', event });
  }, { capture: true, passive: true });

  const content = definePart(() => mergeParts(popperContent.parts.content.value, {
    'data-state': hoverCard.open.value ? 'open' : 'closed',
    style: [HOVER_CARD_VARIABLES, containSelection.value ? SELECTING_TEXT : undefined, dismissable.style.value],
    ref: (value: unknown) => {
      element.setRef(value);
      presence.setRef(value);
    },
    onPointerenter: (event: PointerEvent) => {
      if (!isTouch(event))
        hoverCard.show({ reason: 'hover', source: 'user', event });
    },
    onPointerdown: (event: PointerEvent) => {
      if ((event.currentTarget as HTMLElement).contains(event.target as Node))
        containSelection.value = true;

      hoverCard.hasSelection.value = false;
      hoverCard.isPointerDownOnContent.value = true;
    },
  }));

  return {
    rendered,
    element: element.el,
    /** The popper content (`usePopperContent`): the arrow (`usePopperArrow`) joins it. */
    popper: popperContent,
    parts: { wrapper: popperContent.parts.wrapper, content },
  };
}

export type UseHoverCardContentReturn = ReturnType<typeof useHoverCardContent>;
