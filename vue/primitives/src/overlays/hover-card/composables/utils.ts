import { getTabbableCandidates } from '@robonen/platform/browsers';

/** Whether a pointer event comes from touch (a hover card ignores it). */
export const isTouch = (event: PointerEvent) => event.pointerType === 'touch';

/** The elements in a subtree that Tab reaches. */
export const getTabbableNodes = getTabbableCandidates;
