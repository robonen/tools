/**
 * The event a tooltip dispatches on `document` when it opens (`detail`: its
 * content id). The other open tooltips close on it: one tooltip at a time.
 */
export const TOOLTIP_OPEN_EVENT = 'tooltip.open';

/** `data-state` of the trigger and the content. */
export type TooltipState = 'closed' | 'delayed-open' | 'instant-open';
