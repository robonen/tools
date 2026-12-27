import type { UseDialogContentOptions } from '../../dialog/composables/useDialogContent';
import type { UsePopperContentOptions } from '../../popper/composables/usePopperContent';
import type { UsePopoverReturn } from './usePopover';
import { acquireFocusGuard } from '@robonen/vue';
import { onWatcherCleanup, watch } from 'vue';
import { definePart, mergeParts } from '../../../core/parts';
import { useDialogContent } from '../../dialog/composables/useDialogContent';
import { usePopperContent } from '../../popper/composables/usePopperContent';

export interface UsePopoverContentOptions extends
  Omit<UseDialogContentOptions, 'dialog' | 'role' | 'labelledBy'>,
  Omit<UsePopperContentOptions, 'popper'> {
  /** The popover this content belongs to (`usePopover`). */
  popover: UsePopoverReturn;
}

/** `--popover-*` names for the popper's variables (static: Vue skips the diff). */
const POPOVER_VARIABLES = Object.freeze({
  '--popover-content-transform-origin': 'var(--popper-transform-origin)',
  '--popover-content-available-width': 'var(--popper-available-width)',
  '--popover-content-available-height': 'var(--popper-available-height)',
  '--popover-trigger-width': 'var(--popper-anchor-width)',
  '--popover-trigger-height': 'var(--popper-anchor-height)',
});

/**
 * The panel of a popover: a `useDialogContent` (named by the trigger) placed
 * with `usePopperContent`. Render the `wrapper` part (the positioned element)
 * with the `content` part inside it while `rendered` is true. Focus moves in
 * on open and back to the trigger on close; Escape and outside interactions
 * close it. While it is on screen, focus guards at the edges of the page keep
 * Tab from leaving the document. Carries the `--popover-*` variables.
 */
export function usePopoverContent(options: UsePopoverContentOptions) {
  const { popover } = options;

  const dialogContent = useDialogContent({
    ...options,
    dialog: popover,
    labelledBy: popover.triggerId,
  });

  const popperContent = usePopperContent({ ...options, popper: popover.popper });

  // The guards make the panel's edges reachable with Tab from the ends of the page.
  watch(() => dialogContent.element.value !== null && popover.open.value, (onScreen) => {
    if (onScreen)
      onWatcherCleanup(acquireFocusGuard());
  }, { immediate: true, flush: 'post' });

  const content = definePart(() => mergeParts(
    dialogContent.parts.content.value,
    popperContent.parts.content.value,
    { style: POPOVER_VARIABLES },
  ));

  return {
    rendered: dialogContent.rendered,
    element: dialogContent.element,
    /** The popper content (`usePopperContent`): the arrow (`usePopperArrow`) joins it. */
    popper: popperContent,
    parts: { wrapper: popperContent.parts.wrapper, content },
  };
}

export type UsePopoverContentReturn = ReturnType<typeof usePopoverContent>;
