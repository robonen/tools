import type { UsePopperAnchorOptions } from '../../popper/composables/usePopperAnchor';
import type { UsePopoverReturn } from './usePopover';
import { onScopeDispose } from 'vue';
import { usePopperAnchor } from '../../popper/composables/usePopperAnchor';

export interface UsePopoverAnchorOptions extends Omit<UsePopperAnchorOptions, 'popper'> {
  /** The popover it anchors (`usePopover`). */
  popover: Pick<UsePopoverReturn, 'popper' | 'registerAnchor'>;
}

/**
 * Places the popover's content against the bound element (or `reference`)
 * instead of the trigger, which then only toggles it.
 */
export function usePopoverAnchor(options: UsePopoverAnchorOptions) {
  const { popover } = options;

  onScopeDispose(popover.registerAnchor());

  return usePopperAnchor({ popper: popover.popper, reference: options.reference });
}

export type UsePopoverAnchorReturn = ReturnType<typeof usePopoverAnchor>;
