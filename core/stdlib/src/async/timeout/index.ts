import { startTimer } from '../timer';

/**
 * The error `timeout` rejects with when the time runs out. Its `name` is
 * `'TimeoutError'`, as with `AbortSignal.timeout`.
 */
export class TimeoutError extends Error {
  override name = 'TimeoutError';
}

export interface TimeoutOptions {
  /**
   * Aborts the wait early, rejecting with the signal's reason.
   */
  signal?: AbortSignal;

  /**
   * The message of the `TimeoutError`.
   *
   * @default `Timed out after ${ms} ms`
   */
  message?: string;
}

/**
 * @name timeout
 * @category Async
 * @description Settles as the given work does, or rejects with a
 * {@link TimeoutError} once `ms` milliseconds pass. Work given as a function is
 * called with an `AbortSignal` that aborts on the timeout or on
 * `options.signal`, so it can stop too, as `fetch` does. The timer and the
 * listeners are removed as soon as either side settles.
 *
 * @param {PromiseLike | Function} work - A promise, or a function of an `AbortSignal` returning one
 * @param {number} ms - The time limit, in milliseconds; `Infinity` never times out
 * @param {TimeoutOptions} [options] - An outer `signal`, and the error `message`
 * @returns {Promise} The work's result
 *
 * @example
 * const user = await timeout(signal => fetch('/user', { signal }).then(r => r.json()), 5000);
 *
 * @example
 * await timeout(worker.ready, 1000, { message: 'The worker did not start' });
 *
 * @since 0.0.13
 */
export function timeout<T>(
  work: PromiseLike<T> | ((signal: AbortSignal) => PromiseLike<T>),
  ms: number,
  options: TimeoutOptions = {},
): Promise<T> {
  const { signal, message } = options;

  return new Promise<T>((resolve, reject) => {
    if (signal?.aborted) {
      reject(signal.reason);
      return;
    }

    const controller = typeof work === 'function' ? new AbortController() : undefined;
    let settled = false;

    const finish = (settle: () => void) => {
      if (settled)
        return;

      settled = true;
      cancel();
      signal?.removeEventListener('abort', onAbort);
      settle();
    };

    const fail = (reason: unknown) => finish(() => {
      controller?.abort(reason);
      reject(reason);
    });

    const onAbort = () => fail(signal!.reason);
    const cancel = startTimer(() => fail(new TimeoutError(message ?? `Timed out after ${ms} ms`)), ms);

    signal?.addEventListener('abort', onAbort, { once: true });

    let promise: PromiseLike<T>;

    try {
      promise = controller === undefined ? work as PromiseLike<T> : (work as (signal: AbortSignal) => PromiseLike<T>)(controller.signal);
    }
    catch (error) {
      fail(error);
      return;
    }

    Promise.resolve(promise).then(
      value => finish(() => resolve(value)),
      (error: unknown) => finish(() => reject(error)),
    );
  });
}
