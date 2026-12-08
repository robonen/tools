import type { MaybeRefOrGetter, Ref } from 'vue';
import type { FocusScopeAPI } from './focus/focusScopeStack';
import { focus, getActiveElement, getTabbableEdges } from '@robonen/platform/browsers';
import { toValue } from 'vue';
import { useAutoFocus } from './focus/useAutoFocus';
import { useFocusTrap } from './focus/useFocusTrap';

export interface UseFocusScopeOptions {
  /** The container; the scope is active while it is bound. */
  element: Readonly<Ref<HTMLElement | null>>;
  /** Keep focus inside: Tab, the pointer and code cannot move it out. */
  trapped?: MaybeRefOrGetter<boolean | undefined>;
  /** Tab on the last tabbable element goes to the first, Shift+Tab on the first to the last. */
  loop?: MaybeRefOrGetter<boolean | undefined>;
  /** Before focus moves in on mount. `preventDefault()` keeps it where it is (then focus something yourself). */
  onMountAutoFocus?: (event: Event) => void;
  /** Before focus goes back on unmount. `preventDefault()` skips it. */
  onUnmountAutoFocus?: (event: Event) => void;
}

/**
 * Focus management for a container, like a dialog: when it is bound, focus
 * moves to its first tabbable element (or the container); when it goes, focus
 * returns to where it was. It can trap focus and loop Tab at the edges.
 * Scopes share one stack with the legacy components, so a nested scope pauses
 * the outer one. Bind `tabindex` and `onKeydown` on the container.
 */
export function useFocusScope(options: UseFocusScopeOptions) {
  const scope: FocusScopeAPI = {
    paused: false,
    pause() {
      this.paused = true;
    },
    resume() {
      this.paused = false;
    },
  };

  useFocusTrap(options.element, scope, () => toValue(options.trapped) === true);
  useAutoFocus(
    options.element,
    scope,
    event => options.onMountAutoFocus?.(event),
    event => options.onUnmountAutoFocus?.(event),
  );

  function onKeydown(event: KeyboardEvent) {
    const loop = toValue(options.loop) === true;

    if ((!loop && toValue(options.trapped) !== true) || scope.paused)
      return;

    const focused = getActiveElement();

    if (event.key !== 'Tab' || event.altKey || event.ctrlKey || event.metaKey || !focused)
      return;

    const container = event.currentTarget as HTMLElement;
    const { first, last } = getTabbableEdges(container);

    if (!first || !last) {
      if (focused === container)
        event.preventDefault();
    }
    else if (!event.shiftKey && focused === last) {
      event.preventDefault();

      if (loop)
        focus(first, { select: true });
    }
    else if (event.shiftKey && focused === first) {
      event.preventDefault();

      if (loop)
        focus(last, { select: true });
    }
  }

  return {
    /** The container is focusable from code, not by Tab. */
    tabindex: -1 as const,
    onKeydown,
  };
}

export type UseFocusScopeReturn = ReturnType<typeof useFocusScope>;
