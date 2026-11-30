// Internal timer helpers shared by `sleep` and `timeout`; not part of the public API.

// `setTimeout` stores the delay as a signed 32-bit integer: a longer one
// overflows and fires after 1 ms. Longer delays are waited out in parts.
const MAX_DELAY = 2 ** 31 - 1;

/**
 * Calls `callback` after `ms` milliseconds, however long, and returns a
 * function that cancels it. `Infinity` never fires.
 */
export function startTimer(callback: () => void, ms: number): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;

  const wait = (remaining: number) => {
    timer = remaining > MAX_DELAY
      ? setTimeout(wait, MAX_DELAY, remaining - MAX_DELAY)
      : setTimeout(callback, remaining);
  };

  if (ms !== Infinity)
    wait(ms);

  return () => clearTimeout(timer);
}
