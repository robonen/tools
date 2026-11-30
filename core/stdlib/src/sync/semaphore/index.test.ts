import { describe, expect, it } from 'vitest';
import { Mutex, Semaphore } from '.';

function random(seed: number): () => number {
  return () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const tick = () => new Promise<void>(resolve => setTimeout(resolve, 0));

describe('Semaphore', () => {
  it('reject a permit count that is not a positive integer', () => {
    expect(() => new Semaphore(0)).toThrow(RangeError);
    expect(() => new Semaphore(1.5)).toThrow(RangeError);
    expect(() => new Semaphore(Number.NaN)).toThrow(RangeError);
  });

  it('hand out free permits at once and count them', async () => {
    const semaphore = new Semaphore(2);
    const first = await semaphore.acquire();
    const second = semaphore.tryAcquire();

    expect(second).toBeTypeOf('function');
    expect(semaphore.available).toBe(0);
    expect(semaphore.tryAcquire()).toBeUndefined();

    first();
    second!();
    expect(semaphore.available).toBe(2);
  });

  it('give permits to waiters in the order they asked', async () => {
    const semaphore = new Semaphore(1);
    const release = await semaphore.acquire();
    const order: number[] = [];

    const waiting = [1, 2, 3].map(n => semaphore.acquire().then((next) => {
      order.push(n);
      next();
    }));

    expect(semaphore.waiting).toBe(3);
    release();
    await Promise.all(waiting);

    expect(order).toEqual([1, 2, 3]);
    expect(semaphore.available).toBe(1);
    expect(semaphore.waiting).toBe(0);
  });

  it('hand a released permit to a waiter, not to a newcomer', async () => {
    const semaphore = new Semaphore(1);
    const release = await semaphore.acquire();
    const waiter = semaphore.acquire();

    release();

    expect(semaphore.tryAcquire()).toBeUndefined();
    (await waiter)();
  });

  it('release a permit only once per acquire', async () => {
    const semaphore = new Semaphore(2);
    const release = await semaphore.acquire();

    release();
    release();

    expect(semaphore.available).toBe(2);
  });

  it('drop an aborted waiter from the queue', async () => {
    const semaphore = new Semaphore(1);
    const release = await semaphore.acquire();
    const controller = new AbortController();
    const aborted = semaphore.acquire(controller.signal);
    const next = semaphore.acquire();

    controller.abort('stop');
    await expect(aborted).rejects.toBe('stop');
    expect(semaphore.waiting).toBe(1);

    release();
    (await next)();
    expect(semaphore.available).toBe(1);
  });

  it('reject at once for an aborted signal', async () => {
    const semaphore = new Semaphore(1);

    await expect(semaphore.acquire(AbortSignal.abort('gone'))).rejects.toBe('gone');
    expect(semaphore.available).toBe(1);
  });

  it('release the permit when a task throws', async () => {
    const semaphore = new Semaphore(1);

    await expect(semaphore.run(() => {
      throw new Error('boom');
    })).rejects.toThrow('boom');
    await expect(semaphore.run(async () => 'ok')).resolves.toBe('ok');
    expect(semaphore.available).toBe(1);
  });

  it('never run more tasks than permits, and run them all', async () => {
    const next = random(8);

    for (let round = 0; round < 20; round++) {
      const permits = 1 + Math.floor(next() * 4);
      const semaphore = new Semaphore(permits);
      let running = 0;
      let peak = 0;
      let done = 0;
      const tasks = Array.from({ length: 30 }, () => {
        const steps = Math.floor(next() * 3);
        const controller = next() < 0.2 ? new AbortController() : undefined;

        if (controller !== undefined)
          setTimeout(() => controller.abort(), 0);

        return semaphore.run(async () => {
          running++;
          peak = Math.max(peak, running);
          expect(semaphore.available).toBeGreaterThanOrEqual(0);

          for (let i = 0; i < steps; i++)
            await tick();

          running--;
          done++;
        }, controller?.signal).catch(() => {});
      });

      await Promise.all(tasks);

      expect(peak).toBeLessThanOrEqual(permits);
      expect(running).toBe(0);
      expect(done).toBeGreaterThan(0);
      expect(semaphore.available).toBe(permits);
      expect(semaphore.waiting).toBe(0);
    }
  });
});

describe('Mutex', () => {
  it('run callers one at a time, each in turn', async () => {
    const mutex = new Mutex();
    const log: string[] = [];
    const save = (name: string) => mutex.run(async () => {
      log.push(`${name} start`);
      await tick();
      log.push(`${name} end`);
    });

    expect(mutex.isLocked).toBe(false);
    const all = Promise.all([save('a'), save('b')]);
    expect(mutex.isLocked).toBe(true);
    await all;

    expect(log).toEqual(['a start', 'a end', 'b start', 'b end']);
    expect(mutex.isLocked).toBe(false);
  });
});
