import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { sleep } from '.';

describe('sleep', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('resolve only after the requested delay elapses', async () => {
    let done = false;
    sleep(100).then(() => (done = true));

    await vi.advanceTimersByTimeAsync(99);
    expect(done).toBe(false);

    await vi.advanceTimersByTimeAsync(1);
    expect(done).toBe(true);
  });

  it('resolve with undefined', async () => {
    const promise = sleep(0);
    await vi.advanceTimersByTimeAsync(0);

    expect(await promise).toBeUndefined();
  });

  it('resolve on the next macrotask for a zero delay', async () => {
    let done = false;
    sleep(0).then(() => (done = true));

    await vi.advanceTimersByTimeAsync(0);
    expect(done).toBe(true);
  });

  it('wait out a delay past the setTimeout limit', async () => {
    let done = false;
    const day = 24 * 60 * 60 * 1000;
    sleep(30 * day).then(() => (done = true));

    await vi.advanceTimersByTimeAsync(29 * day);
    expect(done).toBe(false);

    await vi.advanceTimersByTimeAsync(day);
    expect(done).toBe(true);
  });

  it('never resolve an infinite sleep and leave no timer', async () => {
    let done = false;
    sleep(Infinity).then(() => (done = true));

    await vi.advanceTimersByTimeAsync(2 ** 40);
    expect(done).toBe(false);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('reject with the reason on abort and clear the timer', async () => {
    const controller = new AbortController();
    const promise = sleep(1000, controller.signal);

    controller.abort('stop');

    await expect(promise).rejects.toBe('stop');
    expect(vi.getTimerCount()).toBe(0);
  });

  it('reject at once for an aborted signal', async () => {
    await expect(sleep(1000, AbortSignal.abort('gone'))).rejects.toBe('gone');
    expect(vi.getTimerCount()).toBe(0);
  });

  it('remove its abort listener after resolving', async () => {
    const controller = new AbortController();
    const remove = vi.spyOn(controller.signal, 'removeEventListener');
    const promise = sleep(10, controller.signal);

    await vi.advanceTimersByTimeAsync(10);
    await promise;

    expect(remove).toHaveBeenCalledWith('abort', expect.any(Function));
    controller.abort();
  });
});
