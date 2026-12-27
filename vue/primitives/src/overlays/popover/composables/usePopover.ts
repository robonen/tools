import type { MaybeRefOrGetter } from 'vue';
import type { DialogChangeReason, UseDialogOptions } from '../../dialog/composables/useDialog';
import { useId } from '@robonen/vue';
import { computed, shallowRef, toValue, watchEffect } from 'vue';
import { definePart, mergeParts, useElement } from '../../../core/parts';
import { useDialog } from '../../dialog/composables/useDialog';
import { usePopper } from '../../popper/composables/usePopper';

export interface UsePopoverOptions extends Omit<UseDialogOptions, 'kind' | 'modal'> {
  /**
   * A modal popover traps focus, hides the rest of the page from assistive
   * technology, blocks pointer events outside it and locks page scroll.
   *
   * @default false
   */
  modal?: MaybeRefOrGetter<boolean | undefined>;
}

/**
 * A panel anchored to its trigger (a non-modal WAI-ARIA dialog by default),
 * for interactive content: forms, settings, details. A `useDialog` with a
 * popper: the content (`usePopoverContent`) is placed against the trigger,
 * or against an anchor bound with `usePopoverAnchor`. The content is named
 * by the trigger. Render a portal (like `<Teleport to="body">`) while
 * `rendered` is true.
 *
 * @example
 * const popover = usePopover();
 * const { parts: { trigger } } = popover;
 * const { rendered, parts: { wrapper, content } } = usePopoverContent({ popover, side: 'top' });
 */
export function usePopover(options: UsePopoverOptions = {}) {
  const dialog = useDialog<DialogChangeReason>({
    ...options,
    modal: () => toValue(options.modal) === true,
    kind: 'popover',
  });

  const popper = usePopper();
  const triggerId = useId(() => {
    const base = toValue(options.id);
    return base === undefined ? undefined : `${base}-trigger`;
  }, 'popover-trigger');

  const triggerElement = useElement<HTMLElement>();
  /** Anchors bound with `usePopoverAnchor`: while any is, the trigger does not place the content. */
  const anchors = shallowRef(0);

  watchEffect(() => {
    const el = triggerElement.el.value;

    if (anchors.value === 0 && el)
      popper.setAnchor(el);
  }, { flush: 'post' });

  /** Registers a custom anchor. Returns the unregister function. */
  function registerAnchor(): () => void {
    anchors.value++;
    let registered = true;

    return () => {
      if (registered) {
        registered = false;
        anchors.value--;
      }
    };
  }

  const trigger = definePart(() => mergeParts(dialog.parts.trigger.value, {
    id: triggerId.value,
    ref: triggerElement.setRef,
  }));

  return {
    ...dialog,
    popper,
    triggerId,
    /** Whether a custom anchor is bound (the trigger then only toggles). */
    hasCustomAnchor: computed(() => anchors.value > 0),
    registerAnchor,
    parts: { ...dialog.parts, trigger },
  };
}

export type UsePopoverReturn = ReturnType<typeof usePopover>;
