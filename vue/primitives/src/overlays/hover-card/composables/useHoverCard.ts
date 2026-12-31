import type { ChangeDetails, ChangeInit } from '@robonen/vue';
import type { MaybeRefOrGetter } from 'vue';
import { useControllable, useTimeoutFn } from '@robonen/vue';
import { shallowRef, toValue } from 'vue';
import { useAgentDescriptor } from '../../../core/agent/descriptor';
import { usePresenceRegistry } from '../../../core/behaviors/usePresenceRegistry';
import { useElement } from '../../../core/parts';
import { usePopper } from '../../popper/composables/usePopper';

/** Why the card opens or closes. */
export type HoverCardChangeReason = 'hover' | 'focus' | 'leave' | 'blur' | 'escape' | 'outside' | 'scroll';

export interface UseHoverCardOptions {
  /** The controlled open state; a writable ref is written back. `undefined` leaves it uncontrolled. */
  open?: MaybeRefOrGetter<boolean | undefined>;
  /** The initial open state while uncontrolled. @default false */
  defaultOpen?: boolean;
  /** The delay (ms) before it opens on hover or focus. @default 700 */
  openDelay?: MaybeRefOrGetter<number | undefined>;
  /** The delay (ms) before it closes once the pointer or focus is gone. @default 300 */
  closeDelay?: MaybeRefOrGetter<number | undefined>;
  onBeforeChange?: (open: boolean, details: ChangeDetails<HoverCardChangeReason>) => void;
  onChange?: (open: boolean, details: ChangeDetails<HoverCardChangeReason>) => void;
}

/**
 * A card that previews what a link points to, for sighted pointer and
 * keyboard users: it opens after `openDelay` while the trigger is hovered or
 * focused and closes `closeDelay` after the pointer or focus leaves both the
 * trigger and the card. The pointer may cross the gap between them (a grace
 * area). Touch is ignored. Keep essential information out of it: screen
 * readers and touch users don't get it. The trigger and the card join it with
 * `useHoverCardTrigger` and `useHoverCardContent`.
 *
 * @example
 * const hoverCard = useHoverCard({ openDelay: 300 });
 * const { parts: { trigger } } = useHoverCardTrigger({ hoverCard });
 * const { rendered, parts: { wrapper, content } } = useHoverCardContent({ hoverCard });
 */
export function useHoverCard(options: UseHoverCardOptions = {}) {
  const model = useControllable<boolean, HoverCardChangeReason>({
    value: options.open,
    defaultValue: options.defaultOpen ?? false,
    onBeforeChange: options.onBeforeChange,
    onChange: options.onChange,
  });

  const open = model.value;
  const popper = usePopper();
  const triggerElement = useElement<HTMLElement>();
  /** The content element, set by the content. */
  const contentElement = shallowRef<HTMLElement | null>(null);

  /** The pointer is crossing from the trigger to the card, or back. */
  const isPointerInTransit = shallowRef(false);
  /** Text in the card is selected: it stays open. */
  const hasSelection = shallowRef(false);
  /** A pointer is down on the card: it stays open. */
  const isPointerDownOnContent = shallowRef(false);

  const { rendered, registerPresence } = usePresenceRegistry(open);

  let pendingOpenDetails: ChangeInit<HoverCardChangeReason> | undefined;
  let pendingCloseDetails: ChangeInit<HoverCardChangeReason> | undefined;

  const openTimer = useTimeoutFn(() => setOpen(true, pendingOpenDetails), () => toValue(options.openDelay) ?? 700, { immediate: false });
  const closeTimer = useTimeoutFn(() => setOpen(false, pendingCloseDetails), () => toValue(options.closeDelay) ?? 300, { immediate: false });

  function clearTimers() {
    openTimer.stop();
    closeTimer.stop();
  }

  function setOpen(next: boolean, details?: ChangeInit<HoverCardChangeReason>): boolean {
    clearTimers();
    return model.set(next, details);
  }

  /** Opens it after `openDelay` (a pending close is canceled). */
  function show(details?: ChangeInit<HoverCardChangeReason>) {
    clearTimers();
    const delay = toValue(options.openDelay) ?? 700;

    if (delay <= 0) {
      setOpen(true, details);
    }
    else {
      pendingOpenDetails = details;
      openTimer.start();
    }
  }

  /** Closes it after `closeDelay`, unless text in it is selected or a pointer is down on it. */
  function hide(details?: ChangeInit<HoverCardChangeReason>) {
    openTimer.stop();

    if (hasSelection.value || isPointerDownOnContent.value)
      return;

    closeTimer.stop();
    const delay = toValue(options.closeDelay) ?? 300;

    if (delay <= 0) {
      setOpen(false, details);
    }
    else {
      pendingCloseDetails = details;
      closeTimer.start();
    }
  }

  useAgentDescriptor({
    kind: 'hover-card',
    element: () => triggerElement.el.value,
    state: () => ({ open: open.value }),
    actions: { setOpen: (next: boolean) => setOpen(next, { source: 'agent' }) },
    owns: () => (contentElement.value ? [contentElement.value] : []),
  });

  return {
    open,
    /** Whether the card is on screen (render the portal while true). */
    rendered,
    registerPresence,
    popper,
    triggerElement: triggerElement.el,
    /** Binds the trigger element (`useHoverCardTrigger` does it). */
    setTriggerRef: triggerElement.setRef,
    contentElement,
    isPointerInTransit,
    hasSelection,
    isPointerDownOnContent,
    setOpen,
    show,
    hide,
  };
}

export type UseHoverCardReturn = ReturnType<typeof useHoverCard>;
