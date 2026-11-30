import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TimeoutError, timeout } from '.';

describe('timeout', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('resolve with the work and clear the timer', async () => {
    await expect(timeout(Promise.resolve(1), 100)).resolves.toBe(1);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('reject with the work error and clear the timer', async () => {
    await expect(timeout(Promise.reject(new Error('boom')), 100)).rejects.toThrow('boom');
    expect(vi.getTimerCount()).toBe(0);
  });

  it('reject with a TimeoutError when the time runs out', async () => {
    const promise = timeout(new Promise(() => {}), 100);
    const check = expect(promise).rejects.toBeInstanceOf(TimeoutError);

    await vi.advanceTimersByTimeAsync(99);
    await vi.advanceTimersByTimeAsync(1);
    await check;
    expect(vi.getTimerCount()).toBe(0);
  });

  it('name the error and take a custom message', async () => {
    const promise = timeout(new Promise(() => {}), 50, { message: 'too slow' }).catch((error: unknown) => error);

    await vi.advanceTimersByTimeAsync(50);
    const error = await promise as TimeoutError;

    expect(error.name).toBe('TimeoutError');
    expect(error.message).toBe('too slow');
  });

  it('settle by whichever comes first, once', async () => {
    let resolveWork!: (value: string) => void;
    const promise = timeout(new Promise<string>(resolve => (resolveWork = resolve)), 100);

    await vi.advanceTimersByTimeAsync(50);
    resolveWork('in time');
    await vi.advanceTimersByTimeAsync(100);

    await expect(promise).resolves.toBe('in time');
  });

  it('abort the signal it gives a function on timeout', async () => {
    let given!: AbortSignal;
    const promise = timeout((signal) => {
      given = signal;
      return new Promise(() => {});
    }, 100).catch(() => {});

    expect(given.aborted).toBe(false);
    await vi.advanceTimersByTimeAsync(100);
    await promise;

    expect(given.aborted).toBe(true);
    expect(given.reason).toBeInstanceOf(TimeoutError);
  });

  it('reject with the outer signal reason and abort the work', async () => {
    const controller = new AbortController();
    let given!: AbortSignal;
    const promise = timeout((signal) => {
      given = signal;
      return new Promise(() => {});
    }, 100, { signal: controller.signal });

    controller.abort('cancelled');

    await expect(promise).rejects.toBe('cancelled');
    expect(given.reason).toBe('cancelled');
    expect(vi.getTimerCount()).toBe(0);
  });

  it('reject at once for an aborted signal without calling the work', async () => {
    const work = vi.fn(() => Promise.resolve(1));

    await expect(timeout(work, 100, { signal: AbortSignal.abort('gone') })).rejects.toBe('gone');
    expect(work).not.toHaveBeenCalled();
  });

  it('reject with an error thrown by the work function', async () => {
    await expect(timeout(() => {
      throw new Error('sync');
    }, 100)).rejects.toThrow('sync');
    expect(vi.getTimerCount()).toBe(0);
  });

  it('time out past the setTimeout limit, and never with Infinity', async () => {
    const day = 24 * 60 * 60 * 1000;
    let failed = false;
    timeout(new Promise(() => {}), 30 * day).catch(() => (failed = true));

    await vi.advanceTimersByTimeAsync(29 * day);
    expect(failed).toBe(false);
    await vi.advanceTimersByTimeAsync(day);
    expect(failed).toBe(true);

    timeout(new Promise(() => {}), Infinity).catch(() => (failed = false));
    expect(vi.getTimerCount()).toBe(0);
  });
});
