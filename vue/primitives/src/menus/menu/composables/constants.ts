import type { Polygon } from '@robonen/stdlib';
import type { CheckedState } from '../../../forms/checkbox/composables/types';
import { isPointInPolygon } from '@robonen/stdlib';
import { checkedStateName as checkedStateOf } from '../../../forms/checkbox/composables/types';

export { type CheckedState, checkedStateOf };

/** A value a radio item can carry. */
export type AcceptableValue = string | number | boolean | Record<string, unknown>;

/**
 * The cancelable event an item dispatches on itself when it is chosen (and
 * passes to `select`): `preventDefault()` keeps the menu open.
 */
export const ITEM_SELECT = 'menu.itemSelect';

/** Keys that open a submenu from its trigger, by direction. */
export const SUB_OPEN_KEYS = { ltr: ['Enter', ' ', 'ArrowRight'], rtl: ['Enter', ' ', 'ArrowLeft'] } as const;
/** Keys that close a submenu, by direction. */
export const SUB_CLOSE_KEYS = { ltr: ['ArrowLeft'], rtl: ['ArrowRight'] } as const;

/** Keys that move to the first item from the content itself. */
export const FIRST_KEYS = ['ArrowDown', 'PageUp', 'Home'];
/** Keys that move to the last item from the content itself. */
export const LAST_KEYS = ['ArrowUp', 'PageDown', 'End'];

export const isIndeterminate = (checked: CheckedState): checked is 'indeterminate' => checked === 'indeterminate';

/** The side a submenu opens on, seen from its trigger. */
export type GraceSide = 'left' | 'right';

/** Where the pointer may travel toward an open submenu without leaving its trigger's item. */
export interface GraceIntent {
  area: Polygon;
  side: GraceSide;
}

export const isPointerInGraceArea = (event: PointerEvent, area?: Polygon | null) =>
  area ? isPointInPolygon({ x: event.clientX, y: event.clientY }, area) : false;

/** The polygon from the pointer to the near edge of the submenu. */
export function graceAreaOf(event: PointerEvent, rect: DOMRect, side: GraceSide): Polygon {
  const right = side === 'right';
  const bleed = right ? -5 : 5;
  const near = rect[right ? 'left' : 'right'];
  const far = rect[right ? 'right' : 'left'];

  return [
    { x: event.clientX + bleed, y: event.clientY },
    { x: near, y: rect.top },
    { x: far, y: rect.top },
    { x: far, y: rect.bottom },
    { x: near, y: rect.bottom },
  ];
}
