import type { MaybeRefOrGetter } from 'vue';
import type { UseDrawerReturn } from './useDrawer';
import { onLongPress, useStateMachine } from '@robonen/vue';
import { onScopeDispose, toValue, watch } from 'vue';
import { definePart, useElement } from '../../../core/parts';

const LONG_PRESS_TIMEOUT = 250;
const DOUBLE_TAP_TIMEOUT = 120;

export interface UseDrawerHandleOptions {
  /** The drawer this handle belongs to (`useDrawer`). */
  drawer: UseDrawerReturn;
  /** Don't cycle snap points on a tap. @default false */
  preventCycle?: MaybeRefOrGetter<boolean | undefined>;
}

/**
 * The grab handle. Dragging it always moves the drawer (also with
 * `handleOnly`); a tap moves to the next snap point, and past the last one (or
 * without snap points) closes a dismissible drawer. A long press, a drag and
 * the second tap of a double tap don't count as taps. Hidden from assistive
 * technology: it only repeats what a swipe does. The `hitArea` part goes on an
 * inner element that enlarges the touch target.
 */
export function useDrawerHandle(options: UseDrawerHandleOptions) {
  const { drawer } = options;
  const element = useElement<HTMLElement>();
  let cycleTimer: ReturnType<typeof setTimeout> | undefined;

  // A tap waits out the double-tap window, a long hold suppresses it, and a
  // second press inside the window cancels it: a double tap cycles once.
  const tap = useStateMachine({
    initial: 'idle',
    states: {
      idle: { on: { PRESS: 'pressed', TAP: 'tapPending' } },
      pressed: { on: { LONG_PRESS: 'suppressed', DRAG: 'suppressed', TAP: 'tapPending', CANCEL: 'idle' } },
      suppressed: { on: { TAP: 'idle', PRESS: 'pressed', CANCEL: 'idle' } },
      tapPending: {
        entry: () => {
          cycleTimer = setTimeout(fireCycleElapsed, DOUBLE_TAP_TIMEOUT);
        },
        exit: () => clearTimeout(cycleTimer),
        on: {
          ELAPSED: { target: 'idle', action: cycle },
          PRESS: 'pressed',
          LONG_PRESS: 'suppressed',
          DRAG: 'suppressed',
          CANCEL: 'idle',
        },
      },
    },
  });

  onScopeDispose(() => clearTimeout(cycleTimer));

  // Pointer capture keeps the click of a short drag on the handle, long after the
  // drag ended: only a latch armed during the press tells it from a tap.
  watch(drawer.isAllowedToDrag, (dragging) => {
    if (dragging)
      tap.send('DRAG');
  });

  // Annotated `: void` so the machine config can reference it without a type cycle.
  function fireCycleElapsed(): void {
    tap.send('ELAPSED');
  }

  onLongPress(element.el, () => {
    tap.send('LONG_PRESS');
  }, { delay: LONG_PRESS_TIMEOUT, distanceThreshold: false });

  function cycle() {
    // An accidental tap during a resize is not a cycle.
    if (drawer.isDragging.value || toValue(options.preventCycle))
      return;

    const points = drawer.snapPoints.value;
    const dismissible = drawer.dismissible.value;

    if (!points) {
      if (dismissible)
        drawer.closeDrawer('handle');

      return;
    }

    const active = drawer.activeSnapPoint.value;
    const isLast = active === points.at(-1);

    if (isLast && dismissible) {
      drawer.closeDrawer('handle');
      return;
    }

    const index = active === null || active === undefined ? -1 : points.indexOf(active);

    if (index !== -1)
      drawer.activeSnapPoint.value = points[isLast ? 0 : index + 1];
  }

  const handle = definePart(() => ({
    'data-drawer-handle': '',
    'data-drawer-visible': drawer.open.value ? 'true' : 'false',
    'aria-hidden': 'true',
    onClick: () => tap.send('TAP'),
    onPointerdown: (event: PointerEvent) => {
      tap.send('PRESS');

      // With `handleOnly` the handle holds the capture, so moves keep coming here off it.
      if (drawer.handleOnly.value)
        drawer.onPress(event, element.el.value ?? undefined);
    },
    onPointermove: (event: PointerEvent) => {
      if (drawer.handleOnly.value)
        drawer.onDrag(event);
    },
    onPointercancel: (event: PointerEvent) => {
      tap.send('CANCEL');

      if (drawer.handleOnly.value)
        drawer.onCancel(event);
    },
    // Follows every release too, so it must not cancel the tap (that would defeat the long-press check).
    onLostpointercapture: (event: PointerEvent) => {
      if (drawer.handleOnly.value)
        drawer.onCancel(event);
    },
  }), element.setRef);

  const hitArea = definePart(() => ({ 'data-drawer-handle-hitarea': '', 'aria-hidden': 'true' }));

  return {
    element: element.el,
    parts: { handle, hitArea },
  };
}

export type UseDrawerHandleReturn = ReturnType<typeof useDrawerHandle>;
