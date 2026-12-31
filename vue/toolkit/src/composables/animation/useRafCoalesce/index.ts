import type { RafScheduler } from '@robonen/platform/browsers';
import { createRafScheduler } from '@robonen/platform/browsers';
import { tryOnScopeDispose } from '@/composables/lifecycle/tryOnScopeDispose';

export type { RafScheduler };

/**
 * @name useRafCoalesce
 * @category Animation
 * @description Coalesces high-frequency calls (e.g. `pointermove`, `wheel`) to
 * at most one invocation per animation frame with the latest arguments, and
 * automatically cancels any pending frame when the current Vue scope disposes.
 *
 * @param {(...args: Args) => void} fn Callback executed once per animation frame
 * @returns {RafScheduler<Args>} `schedule`, `flush`, `cancel`, and `isScheduled`
 *
 * @example
 * const dragFrame = useRafCoalesce((x: number, y: number) => {
 *   position.value = { x, y };
 * });
 * // Inside pointermove: dragFrame.schedule(e.clientX, e.clientY)
 * // Inside pointerup: dragFrame.flush()
 *
 * @since 0.2.4
 */
export function useRafCoalesce<Args extends unknown[] = []>(fn: (...args: Args) => void): RafScheduler<Args> {
  const scheduler = createRafScheduler(fn);
  tryOnScopeDispose(scheduler.cancel);
  return scheduler;
}
