import type { ChangeDetails, ChangeInit } from '@robonen/vue';
import type { MaybeRefOrGetter } from 'vue';
import type { TooltipState } from './constants';
import type { UseTooltipProviderReturn } from './useTooltipProvider';
import { useControllable, useEventListener, useId } from '@robonen/vue';
import { computed, onScopeDispose, shallowReactive, shallowRef, toValue, watch } from 'vue';
import { useAgentDescriptor } from '../../../core/agent/descriptor';
import { useElement } from '../../../core/parts';
import { usePopper } from '../../popper/composables/usePopper';
import { TOOLTIP_OPEN_EVENT } from './constants';
import { useTooltipProvider } from './useTooltipProvider';

/** Why the tooltip opens or closes; `replaced` when another tooltip opened. */
export type TooltipChangeReason = 'hover' | 'focus' | 'leave' | 'blur' | 'press' | 'escape' | 'outside' | 'scroll' | 'replaced';

export interface UseTooltipOptions {
  /** The controlled open state; a writable ref is written back. `undefined` leaves it uncontrolled. */
  open?: MaybeRefOrGetter<boolean | undefined>;
  /** The initial open state while uncontrolled. @default false */
  defaultOpen?: boolean;
  /** The group it belongs to (`useTooltipProvider`). @default a provider of its own */
  provider?: UseTooltipProviderReturn;
  /** The delay (ms) before it opens on hover. @default the provider's, else 700 */
  delayDuration?: MaybeRefOrGetter<number | undefined>;
  /** The pointer leaving the trigger closes it (it can't be hovered). @default the provider's, else false */
  disableHoverableContent?: MaybeRefOrGetter<boolean | undefined>;
  /** Pressing the trigger doesn't close it. @default the provider's, else false */
  disableClosingTrigger?: MaybeRefOrGetter<boolean | undefined>;
  /** It doesn't open. @default the provider's, else false */
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  /** Only keyboard focus opens it. @default the provider's, else false */
  ignoreNonKeyboardFocus?: MaybeRefOrGetter<boolean | undefined>;
  /** The base of the content id. */
  id?: MaybeRefOrGetter<string | undefined>;
  onBeforeChange?: (open: boolean, details: ChangeDetails<TooltipChangeReason>) => void;
  onChange?: (open: boolean, details: ChangeDetails<TooltipChangeReason>) => void;
}

/**
 * A short description of a control (WAI-ARIA tooltip), shown while its
 * trigger is hovered or focused. The first one in a group waits for
 * `delayDuration`; then the next ones open at once (`useTooltipProvider`).
 * One tooltip is open at a time. Escape, a press on the trigger, a click
 * outside, or scrolling under the trigger closes it. The trigger and the
 * content join it with `useTooltipTrigger` and `useTooltipContent`; the
 * trigger is described by the content's label while it is open.
 *
 * @example
 * const tooltip = useTooltip();
 * const { parts: { trigger } } = useTooltipTrigger({ tooltip });
 * const { rendered, parts: { wrapper, content, label } } = useTooltipContent({ tooltip });
 */
export function useTooltip(options: UseTooltipOptions = {}) {
  const provider = options.provider ?? useTooltipProvider();
  const shared = provider.options;

  const model = useControllable<boolean, TooltipChangeReason>({
    value: options.open,
    defaultValue: options.defaultOpen ?? false,
    onBeforeChange: options.onBeforeChange,
    onChange: options.onChange,
  });

  const open = model.value;
  const setting = <T>(own: MaybeRefOrGetter<T | undefined>, group: MaybeRefOrGetter<T | undefined>, fallback: T) =>
    computed(() => toValue(own) ?? toValue(group) ?? fallback);

  const delayDuration = setting(options.delayDuration, shared.delayDuration, 700);
  const disableHoverableContent = setting(options.disableHoverableContent, shared.disableHoverableContent, false);
  const disableClosingTrigger = setting(options.disableClosingTrigger, shared.disableClosingTrigger, false);
  const disabled = setting(options.disabled, shared.disabled, false);
  const ignoreNonKeyboardFocus = setting(options.ignoreNonKeyboardFocus, shared.ignoreNonKeyboardFocus, false);

  const contentId = useId(() => {
    const base = toValue(options.id);
    return base === undefined ? undefined : `${base}-content`;
  }, 'tooltip-content');

  const popper = usePopper();
  const triggerElement = useElement<HTMLElement>();
  /** The content element, set by the content. */
  const contentElement = shallowRef<HTMLElement | null>(null);

  const wasOpenDelayed = shallowRef(false);
  const state = computed<TooltipState>(() => {
    if (!open.value)
      return 'closed';

    return wasOpenDelayed.value ? 'delayed-open' : 'instant-open';
  });

  /** The content while on screen (open, or animating out), registered by the content. */
  const presences = shallowReactive(new Set<() => boolean>());
  /** Whether the tooltip is on screen: render its portal while true. */
  const rendered = computed(() => open.value || [...presences].some(present => present()));

  function registerPresence(present: () => boolean): () => void {
    presences.add(present);
    return () => presences.delete(present);
  }

  let openTimer: ReturnType<typeof setTimeout> | undefined;

  onScopeDispose(() => clearTimeout(openTimer));

  function setOpen(next: boolean, details?: ChangeInit<TooltipChangeReason>): boolean {
    clearTimeout(openTimer);

    if (next)
      wasOpenDelayed.value = false;

    return model.set(next, details);
  }

  /** Opens it after the delay, or at once while another tooltip of the group is (or just was) open. */
  function show(details?: ChangeInit<TooltipChangeReason>) {
    clearTimeout(openTimer);

    if (!provider.isOpenDelayed.value) {
      setOpen(true, details);
      return;
    }

    openTimer = setTimeout(() => {
      model.set(true, details);
      wasOpenDelayed.value = true;
    }, delayDuration.value);
  }

  /** The pointer left the trigger: a pending open is canceled; a non-hoverable tooltip closes. */
  function leave(details?: ChangeInit<TooltipChangeReason>) {
    clearTimeout(openTimer);

    if (disableHoverableContent.value)
      setOpen(false, details);
  }

  watch(open, (isOpen) => {
    if (isOpen) {
      provider.onOpen();
      globalThis.document?.dispatchEvent(new CustomEvent(TOOLTIP_OPEN_EVENT, { detail: contentId.value }));
    }
    else {
      provider.onClose();
    }
  });

  // One at a time: another tooltip opening closes this one.
  useEventListener(() => (open.value ? globalThis.document : null), TOOLTIP_OPEN_EVENT, (event: Event) => {
    if ((event as CustomEvent<string>).detail !== contentId.value)
      setOpen(false, { reason: 'replaced', event });
  });

  useAgentDescriptor({
    kind: 'tooltip',
    element: () => triggerElement.el.value,
    state: () => ({ open: open.value }),
    actions: { setOpen: (next: boolean) => setOpen(next, { source: 'agent' }) },
    owns: () => (contentElement.value ? [contentElement.value] : []),
  });

  return {
    open,
    /** `data-state`: `closed`, or how it opened (`delayed-open` after the delay, `instant-open` otherwise). */
    state,
    rendered,
    registerPresence,
    contentId,
    provider,
    popper,
    triggerElement: triggerElement.el,
    /** Binds the trigger element (`useTooltipTrigger` does it). */
    setTriggerRef: triggerElement.setRef,
    contentElement,
    delayDuration,
    disableHoverableContent,
    disableClosingTrigger,
    disabled,
    ignoreNonKeyboardFocus,
    setOpen,
    show,
    leave,
  };
}

export type UseTooltipReturn = ReturnType<typeof useTooltip>;
