import type { ReferenceElement } from '@floating-ui/vue';
import type { Align, Side } from './placement';
import type { UsePopperContentOptions } from './usePopperContent';

export interface PopperPropSource {
  side?: Side;
  sideOffset?: number;
  sideFlip?: boolean;
  align?: Align;
  alignOffset?: number;
  alignFlip?: boolean;
  avoidCollisions?: boolean;
  collisionBoundary?: Array<Element | null> | Element | null;
  collisionPadding?: number | Partial<Record<Side, number>>;
  arrowPadding?: number;
  hideShiftedArrow?: boolean;
  sticky?: 'always' | 'partial';
  hideWhenDetached?: boolean;
  positionStrategy?: 'absolute' | 'fixed';
  updatePositionStrategy?: 'always' | 'optimized';
  disableUpdateOnLayoutShift?: boolean;
  prioritizePosition?: boolean;
  reference?: ReferenceElement;
}

// Maps reactive popper props into lazy getters for usePopperContent.
export function forwardPopperOptions(
  props: PopperPropSource,
  onPlaced?: () => void,
): Omit<UsePopperContentOptions, 'popper'> {
  return {
    side: () => props.side,
    sideOffset: () => props.sideOffset,
    sideFlip: () => props.sideFlip,
    align: () => props.align,
    alignOffset: () => props.alignOffset,
    alignFlip: () => props.alignFlip,
    avoidCollisions: () => props.avoidCollisions,
    collisionBoundary: () => props.collisionBoundary,
    collisionPadding: () => props.collisionPadding,
    arrowPadding: () => props.arrowPadding,
    hideShiftedArrow: () => props.hideShiftedArrow,
    sticky: () => props.sticky,
    hideWhenDetached: () => props.hideWhenDetached,
    positionStrategy: () => props.positionStrategy,
    updatePositionStrategy: () => props.updatePositionStrategy,
    disableUpdateOnLayoutShift: () => props.disableUpdateOnLayoutShift,
    prioritizePosition: () => props.prioritizePosition,
    reference: () => props.reference,
    onPlaced,
  };
}
