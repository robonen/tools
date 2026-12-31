import type { ReferenceElement } from '@floating-ui/vue';
import type { MaybeRefOrGetter } from 'vue';
import type { UseTooltipReturn } from './useTooltip';
import { getOwnerDocument } from '@robonen/platform/browsers';
import { noop } from '@robonen/stdlib';
import { useTimeoutFn } from '@robonen/vue';
import { onScopeDispose } from 'vue';
import { definePart, mergeParts } from '../../../core/parts';
import { usePopperAnchor } from '../../popper/composables/usePopperAnchor';

export interface UseTooltipTriggerOptions {
  /** The tooltip it shows (`useTooltip`). */
  tooltip: UseTooltipReturn;
  /** Place the tooltip against this (an element or a virtual reference) instead of the trigger. */
  reference?: MaybeRefOrGetter<ReferenceElement | undefined>;
}

/**
 * The control the tooltip describes (`aria-describedby` while it is open),
 * and the element it is placed against. Hover (not touch) and focus open
 * it; leaving, blur and a press close it. Marks itself as a grace-area
 * trigger: moving onto another one closes this tooltip at once.
 */
export function useTooltipTrigger(options: UseTooltipTriggerOptions) {
  const { tooltip } = options;
  const anchor = usePopperAnchor({ popper: tooltip.popper, reference: options.reference });

  // A focus that follows a press is not a request for the tooltip.
  let pointerDown = false;
  // One open per hover: moving on after a close (by a press, say) does not reopen it.
  let hoverOpened = false;
  // Removes the pointerup listener of the press in progress.
  let releasePress = noop;
  const resetPointerDown = useTimeoutFn(() => {
    pointerDown = false;
  }, 1, { immediate: false });

  onScopeDispose(() => releasePress());

  const trigger = definePart(() => mergeParts(anchor.parts.anchor.value, {
    type: 'button',
    'aria-describedby': tooltip.open.value ? tooltip.contentId.value : undefined,
    'data-state': tooltip.state.value,
    // `data-state` belongs to the first part when merged onto another behavior's element.
    'data-tooltip-state': tooltip.state.value,
    'data-tooltip-trigger': '',
    'data-grace-area-trigger': '',
    ref: tooltip.setTriggerRef,
    onPointermove: (event: PointerEvent) => {
      if (tooltip.disabled.value || event.pointerType === 'touch' || hoverOpened || tooltip.provider.isPointerInTransit.value)
        return;

      hoverOpened = true;
      tooltip.show({ reason: 'hover', source: 'user', event });
    },
    onPointerleave: (event: PointerEvent) => {
      if (tooltip.disabled.value)
        return;

      hoverOpened = false;
      tooltip.leave({ reason: 'leave', source: 'user', event });
    },
    onPointerdown: (event: PointerEvent) => {
      if (tooltip.disabled.value)
        return;

      if (tooltip.open.value && !tooltip.disableClosingTrigger.value)
        tooltip.setOpen(false, { reason: 'press', source: 'user', event });

      pointerDown = true;
      releasePress();

      const doc = event.view?.document ?? getOwnerDocument(anchor.element.value);
      if (!doc)
        return;

      const onPointerup = () => {
        releasePress();
        // The focus a press gives lands before the pointerup's task ends.
        resetPointerDown.start();
      };

      doc.addEventListener('pointerup', onPointerup);
      releasePress = () => {
        doc.removeEventListener('pointerup', onPointerup);
        releasePress = noop;
      };
    },
    onFocus: (event: FocusEvent) => {
      if (tooltip.disabled.value || pointerDown)
        return;

      if (tooltip.ignoreNonKeyboardFocus.value && !(event.target as Element | null)?.matches(':focus-visible'))
        return;

      tooltip.setOpen(true, { reason: 'focus', source: 'user', event });
    },
    onBlur: (event: FocusEvent) => {
      if (!tooltip.disabled.value)
        tooltip.setOpen(false, { reason: 'blur', source: 'user', event });
    },
    onClick: (event: MouseEvent) => {
      if (!tooltip.disabled.value && !tooltip.disableClosingTrigger.value)
        tooltip.setOpen(false, { reason: 'press', source: 'user', event });
    },
  }));

  return {
    element: anchor.element,
    parts: { trigger },
  };
}

export type UseTooltipTriggerReturn = ReturnType<typeof useTooltipTrigger>;
