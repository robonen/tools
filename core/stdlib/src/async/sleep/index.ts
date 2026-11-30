import { startTimer } from '../timer';

/**
 * @name sleep
 * @category Async
 * @description Waits for the given time. With a `signal`, an abort rejects the
 * promise with the signal's reason and cancels the timer. Any delay works,
 * also past `setTimeout`'s limit of about 24.8 days, which it would cut to 1 ms.
 *
 * @param {number} ms - The time to wait, in milliseconds; `Infinity` waits until aborted
 * @param {AbortSignal} [signal] - Aborts the wait
 * @returns {Promise<void>} A promise that resolves after the delay
 *
 * @example
 * await sleep(1000);
 *
 * @example
 * const controller = new AbortController();
 * sleep(5000, controller.signal).catch(reason => console.log('aborted', reason));
 * controller.abort();
 *
 * @since 0.0.3
 */
export function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  if (signal === undefined)
    return new Promise(resolve => startTimer(resolve, ms));

  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(signal.reason);
      return;
    }

    const onAbort = () => {
      cancel();
      reject(signal.reason);
    };

    const cancel = startTimer(() => {
      signal.removeEventListener('abort', onAbort);
      resolve();
    }, ms);

    signal.addEventListener('abort', onAbort, { once: true });
  });
}
