import type { ChangeDetails, ChangeInit } from '@robonen/vue';
import type { MaybeRefOrGetter } from 'vue';
import { useControllable, useId } from '@robonen/vue';
import { computed, shallowReactive, shallowRef, toValue } from 'vue';
import { useAgentDescriptor } from '../../../core/agent/descriptor';
import { definePart, useElement } from '../../../core/parts';

export type DialogChangeReason = 'press' | 'escape' | 'outside' | 'close';

export interface UseDialogOptions<Reason extends string = DialogChangeReason> {
  /** The controlled open state; a writable ref is written back. `undefined` leaves it uncontrolled. */
  open?: MaybeRefOrGetter<boolean | undefined>;
  /** The initial open state while uncontrolled. @default false */
  defaultOpen?: boolean;
  /**
   * A modal dialog traps focus, hides the rest of the page from assistive
   * technology, blocks pointer events outside it and locks page scroll.
   *
   * @default true
   */
  modal?: MaybeRefOrGetter<boolean | undefined>;
  /** The base of the ids of the content, title and description. */
  id?: MaybeRefOrGetter<string | undefined>;
  /** What the agent bridge calls it, for a component built on this one. @default 'dialog' */
  kind?: string;
  onBeforeChange?: (open: boolean, details: ChangeDetails<Reason | DialogChangeReason>) => void;
  onChange?: (open: boolean, details: ChangeDetails<Reason | DialogChangeReason>) => void;
}

/**
 * A window over the page (WAI-ARIA dialog), modal by default. Holds the open
 * state, the ids that tie the parts together, and the `trigger`, `title`,
 * `description` and `close` parts. The content and the overlay join it with
 * `useDialogContent` and `useDialogOverlay` (or the components inside
 * `DialogRoot`). Render a portal (like `<Teleport to="body">`) while
 * `rendered` is true.
 *
 * @example
 * const dialog = useDialog();
 * const { rendered, parts: { content } } = useDialogContent({ dialog });
 */
export function useDialog<Reason extends string = DialogChangeReason>(options: UseDialogOptions<Reason> = {}) {
  const model = useControllable<boolean, Reason | DialogChangeReason>({
    value: options.open,
    defaultValue: options.defaultOpen ?? false,
    onBeforeChange: options.onBeforeChange,
    onChange: options.onChange,
  });

  const open = model.value;
  const modal = computed(() => toValue(options.modal) !== false);
  const idOf = (part: string) => () => {
    const base = toValue(options.id);
    return base === undefined ? undefined : `${base}-${part}`;
  };
  const contentId = useId(idOf('content'), 'dialog-content');
  const titleId = useId(idOf('title'), 'dialog-title');
  const descriptionId = useId(idOf('description'), 'dialog-description');

  const triggerElement = useElement<HTMLElement>();
  const titleElement = useElement<HTMLElement>();
  const descriptionElement = useElement<HTMLElement>();
  /** The content element, set by the content. */
  const contentElement = shallowRef<HTMLElement | null>(null);
  /** Parts still on screen (open, or animating out), registered by the content and the overlay. */
  const presences = shallowReactive(new Set<() => boolean>());

  function setOpen(next: boolean, details?: ChangeInit<Reason | DialogChangeReason>): boolean {
    return model.set(next, details);
  }

  const toggle = (details?: ChangeInit<Reason | DialogChangeReason>) => setOpen(!open.value, details);

  /** Whether anything of the dialog is on screen: render its portal while true. */
  const rendered = computed(() => open.value || [...presences].some(present => present()));

  /** Registers a part's presence (open or animating out). Returns the unregister function. */
  function registerPresence(present: () => boolean): () => void {
    presences.add(present);
    return () => presences.delete(present);
  }

  const state = () => (open.value ? 'open' : 'closed');

  const trigger = definePart(() => ({
    type: 'button',
    'aria-haspopup': 'dialog',
    'aria-expanded': open.value,
    // Only while the content is in the page: an id reference must resolve.
    'aria-controls': contentElement.value ? contentId.value : undefined,
    'data-state': state(),
    onClick: (event: Event) => {
      toggle({ reason: 'press', source: 'user', event });
    },
  }), triggerElement.setRef);

  const title = definePart(() => ({ id: titleId.value }), titleElement.setRef);
  const description = definePart(() => ({ id: descriptionId.value }), descriptionElement.setRef);

  const close = definePart(() => ({
    type: 'button',
    onClick: (event: Event) => {
      setOpen(false, { reason: 'close', source: 'user', event });
    },
  }));

  useAgentDescriptor({
    kind: options.kind ?? 'dialog',
    // Open: the content (a modal one hides the rest of the page, trigger included).
    // Closed: the trigger. Both belong to the dialog, so neither is listed on its own.
    element: () => contentElement.value ?? triggerElement.el.value,
    state: () => ({ open: open.value }),
    actions: { setOpen: (next: boolean) => setOpen(next, { reason: 'press', source: 'agent' }) },
    owns: () => [triggerElement.el.value, contentElement.value].filter(el => el !== null),
  });

  return {
    open,
    modal,
    /** Whether anything of the dialog is on screen (render the portal while true). */
    rendered,
    contentId,
    titleId,
    descriptionId,
    /** Whether a title / description is bound (the content points at them only then). */
    hasTitle: computed(() => titleElement.el.value !== null),
    hasDescription: computed(() => descriptionElement.el.value !== null),
    triggerElement: triggerElement.el,
    contentElement,
    setOpen,
    toggle,
    registerPresence,
    parts: { trigger, title, description, close },
  };
}

/** A component built on the dialog widens the change reasons with its own (`Reason`). */
export type UseDialogReturn<Reason extends string = DialogChangeReason> = ReturnType<typeof useDialog<Reason>>;
