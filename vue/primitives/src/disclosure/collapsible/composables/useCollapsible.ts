import type { ChangeDetails, ChangeInit, Keymap } from '@robonen/vue';
import type { MaybeRefOrGetter } from 'vue';
import { useControllable, useId, useKeymap } from '@robonen/vue';
import { computed, readonly, shallowRef, toValue, watch } from 'vue';
import { useAgentDescriptor } from '../../../core/agent/descriptor';
import { usePresence } from '../../../core/behaviors/usePresence';
import { definePart, useElement } from '../../../core/parts';

export type CollapsibleChangeReason = 'press' | 'keyboard' | 'found';
export type CollapsibleAction = 'toggle';

export interface UseCollapsibleOptions {
  /** The controlled open state; a writable ref is written back. `undefined` leaves it uncontrolled. */
  open?: MaybeRefOrGetter<boolean | undefined>;
  /** The initial open state while uncontrolled. @default false */
  defaultOpen?: boolean;
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  /**
   * Unmount the content while closed. With `false` it stays in the page as
   * `hidden="until-found"`, so find-in-page can reach its text and open the
   * collapsible.
   *
   * @default true
   */
  unmountOnHide?: MaybeRefOrGetter<boolean | undefined>;
  /** The content's id (the trigger's `aria-controls`). */
  id?: MaybeRefOrGetter<string | undefined>;
  /**
   * Whether the trigger will be a native `<button>`, until it is bound (then
   * its tag decides). A non-button trigger gets `tabindex`, `aria-disabled`
   * and Space/Enter handling.
   *
   * @default true
   */
  nativeButton?: MaybeRefOrGetter<boolean | undefined>;
  /**
   * The name in the content's size variables, `--<name>-content-height` and
   * `--<name>-content-width`, for a component built on this one.
   *
   * @default 'collapsible'
   */
  varName?: string;
  /** Key bindings of a non-button trigger on top of Space and Enter; `null` removes one. */
  keymap?: MaybeRefOrGetter<Keymap<CollapsibleAction> | undefined>;
  onBeforeChange?: (open: boolean, details: ChangeDetails<CollapsibleChangeReason>) => void;
  onChange?: (open: boolean, details: ChangeDetails<CollapsibleChangeReason>) => void;
}

/**
 * A panel that a trigger shows and hides (WAI-ARIA disclosure). Returns the
 * open state, its actions and the parts to bind: `root`, `trigger` (a button
 * with `aria-expanded`/`aria-controls`) and `content`.
 *
 * Render the content while `rendered` is true: it stays mounted during its
 * exit animation or transition, and always when `unmountOnHide` is `false`.
 * While it shows, the content carries its natural size as
 * `--collapsible-content-height`/`--collapsible-content-width` for CSS
 * animations; a collapsible open from the start does not animate in.
 *
 * @example
 * const { rendered, parts: { trigger, content } } = useCollapsible();
 * // <button v-bind="trigger" :ref="trigger.ref">More</button>
 * // <div v-if="rendered" v-bind="content" :ref="content.ref">…</div>
 */
export function useCollapsible(options: UseCollapsibleOptions = {}) {
  const model = useControllable<boolean, CollapsibleChangeReason>({
    value: options.open,
    defaultValue: options.defaultOpen ?? false,
    onBeforeChange: options.onBeforeChange,
    onChange: options.onChange,
  });

  const open = model.value;
  const disabled = computed(() => toValue(options.disabled) === true);
  const unmountOnHide = computed(() => toValue(options.unmountOnHide) !== false);
  const contentId = useId(() => toValue(options.id), 'collapsible-content');
  const varName = options.varName ?? 'collapsible';
  const heightVar = `--${varName}-content-height`;
  const widthVar = `--${varName}-content-width`;

  const rootElement = useElement<HTMLElement>();
  const triggerElement = useElement<HTMLElement>();
  const contentElement = useElement<HTMLElement>();
  const presence = usePresence(open);

  /** Whether the content is in the page: while open, during its exit motion, or always without `unmountOnHide`. */
  const rendered = computed(() => presence.isPresent.value || !unmountOnHide.value);

  // Open from the start: the content must not play its enter animation on
  // mount (or hydration). Until the first change its motion is switched off.
  const settled = shallowRef(!open.value);

  const width = shallowRef<number>();
  const height = shallowRef<number>();

  function setOpen(next: boolean, details?: ChangeInit<CollapsibleChangeReason>): boolean {
    if (disabled.value)
      return false;

    return model.set(next, details);
  }

  const toggle = (details?: ChangeInit<CollapsibleChangeReason>) => setOpen(!open.value, details);

  watch(open, () => {
    settled.value = true;
  }, { flush: 'sync', once: true });

  // The content's natural size, measured with its motion paused, so CSS can
  // animate between 0 and the size. Written to the element directly: it is
  // layout output, not render state, and must land before the motion starts.
  watch([open, contentElement.el], ([, el]) => {
    if (!el || !presence.isPresent.value)
      return;

    const { animationName, transitionDuration } = el.style;
    el.style.animationName = 'none';
    el.style.transitionDuration = '0s';

    const rect = el.getBoundingClientRect();
    height.value = rect.height;
    width.value = rect.width;
    el.style.setProperty(heightVar, `${rect.height}px`);
    el.style.setProperty(widthVar, `${rect.width}px`);

    el.style.animationName = animationName;
    el.style.transitionDuration = transitionDuration;
  }, { flush: 'post' });

  const hidden = computed<'' | 'until-found' | undefined>(() => {
    if (presence.isPresent.value)
      return undefined;

    return unmountOnHide.value ? '' : 'until-found';
  });

  // Server rendering writes `hidden` as a boolean attribute: put the value back.
  watch([hidden, contentElement.el], ([value, el]) => {
    if (el && value === 'until-found' && el.getAttribute('hidden') !== value)
      el.setAttribute('hidden', value);
  }, { flush: 'post' });

  const native = computed(() => {
    const el = triggerElement.el.value;
    return el ? el.tagName === 'BUTTON' : toValue(options.nativeButton) !== false;
  });

  const { resolve } = useKeymap<CollapsibleAction>({ Space: 'toggle', Enter: 'toggle' }, () => toValue(options.keymap));

  const state = () => (open.value ? 'open' : 'closed');

  const root = definePart(() => ({
    'data-state': state(),
    'data-disabled': disabled.value ? '' : undefined,
  }), rootElement.setRef);

  const trigger = definePart(() => {
    const isNative = native.value;

    return {
      type: isNative ? 'button' : undefined,
      role: isNative ? undefined : 'button',
      'aria-expanded': open.value,
      // Only while the content is in the page: an id reference must resolve.
      'aria-controls': rendered.value ? contentId.value : undefined,
      'aria-disabled': !isNative && disabled.value ? true : undefined,
      tabindex: isNative ? undefined : (disabled.value ? -1 : 0),
      disabled: isNative ? (disabled.value || undefined) : undefined,
      'data-state': state(),
      'data-disabled': disabled.value ? '' : undefined,
      onClick: (event: Event) => {
        toggle({ reason: 'press', source: 'user', event });
      },
      onKeydown: isNative
        ? undefined
        : (event: KeyboardEvent) => {
            if (resolve(event) !== 'toggle')
              return;

            event.preventDefault();
            toggle({ reason: 'keyboard', source: 'user', event });
          },
    };
  }, triggerElement.setRef);

  const setContentRef = (value: unknown) => {
    contentElement.setRef(value);
    presence.setRef(value);
  };

  const content = definePart(() => ({
    id: contentId.value,
    'data-state': state(),
    'data-disabled': disabled.value ? '' : undefined,
    hidden: hidden.value,
    style: settled.value ? undefined : { animationName: 'none', transitionDuration: '0s' },
    // Find-in-page is about to reveal text in the closed content.
    onBeforematch: (event: Event) => {
      setOpen(true, { reason: 'found', source: 'user', event });
    },
  }), setContentRef);

  useAgentDescriptor({
    kind: 'collapsible',
    element: () => triggerElement.el.value,
    state: () => ({ open: open.value }),
    disabled: () => disabled.value,
    actions: { setOpen: (next: boolean) => setOpen(next, { reason: 'press', source: 'agent' }) },
  });

  return {
    open,
    disabled,
    /** Whether the content is in the page (see the description). */
    rendered,
    /** The content's measured size while it shows. */
    size: readonly({ width, height }),
    /** The root, trigger and content elements once bound. */
    rootElement: rootElement.el,
    triggerElement: triggerElement.el,
    contentElement: contentElement.el,
    toggle,
    setOpen,
    parts: { root, trigger, content },
  };
}

export type UseCollapsibleReturn = ReturnType<typeof useCollapsible>;
