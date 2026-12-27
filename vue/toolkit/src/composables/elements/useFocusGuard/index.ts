import { focusGuard } from '@robonen/platform/browsers';
import { onMounted, onUnmounted } from 'vue';

// Global counter to drop the focus guards when the last instance is unmounted
let counter = 0;

/**
 * @name acquireFocusGuard
 * @category Elements
 * @description Adds the pair of focus guards at the boundaries of the DOM tree now, outside of a component's lifecycle, and returns the function that releases them. Shares the count with `useFocusGuard`: the guards go away when the last holder releases them
 *
 * @param {string} [namespace] - A namespace to group the focus guards
 * @returns {() => void} Releases this hold (calling it again does nothing)
 *
 * @example
 * watch(isOpen, (open) => {
 *   if (open) onWatcherCleanup(acquireFocusGuard());
 * });
 *
 * @since 0.2.4
 */
export function acquireFocusGuard(namespace?: string): () => void {
  const manager = focusGuard(namespace);
  let held = true;

  manager.createGuard();
  counter++;

  return () => {
    if (!held)
      return;

    held = false;

    if (counter <= 1)
      manager.removeGuard();

    counter = Math.max(0, counter - 1);
  };
}

/**
 * @name useFocusGuard
 * @category Elements
 * @description Adds a pair of focus guards at the boundaries of the DOM tree to ensure consistent focus behavior
 *
 * @param {string} [namespace] - A namespace to group the focus guards
 * @returns {void}
 *
 * @example
 * useFocusGuard();
 *
 * @example
 * useFocusGuard('my-namespace');
 *
 * @since 0.0.3
 */
export function useFocusGuard(namespace?: string) {
  let release: (() => void) | undefined;

  onMounted(() => {
    release = acquireFocusGuard(namespace);
  });

  onUnmounted(() => {
    release?.();
  });
}
