import type { UsePopoverReturn } from './usePopover';
import { useContextFactory } from '@robonen/vue';

/** What the popover root shares with its parts: the whole `usePopover` result. */
export type PopoverContext = UsePopoverReturn;

export const {
  inject: injectPopoverContext,
  provide: providePopoverContext,
} = useContextFactory<PopoverContext>('popover');
