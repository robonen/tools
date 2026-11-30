import { CircularBuffer } from '../../structs/CircularBuffer';

/**
 * Releases one acquired permit. Calling it again does nothing.
 */
export type SemaphoreRelease = () => void;

interface Waiter {
  grant: (release: SemaphoreRelease) => void;
  // Set when the waiter's signal aborted: it is skipped when its turn comes.
  cancelled: boolean;
}

/**
 * @name Semaphore
 * @category Sync
 * @description Limits how many async tasks run at once. `acquire` waits for one
 * of `permits` permits and resolves with a function that gives it back. Waiters
 * get permits in the order they asked, and a released permit goes straight to
 * the next one, so a newcomer can't take it first. Waiting can be aborted.
 *
 * @example
 * const semaphore = new Semaphore(3);
 * const pages = await Promise.all(urls.map(url => semaphore.run(() => fetch(url))));
 *
 * @example
 * const release = await semaphore.acquire();
 * try { await work(); }
 * finally { release(); }
 *
 * @since 0.0.13
 */
export class Semaphore {
  private free: number;
  private queued = 0;
  private readonly waiters = new CircularBuffer<Waiter>();

  /**
   * @param {number} permits - How many holders may run at once; a positive integer
   */
  constructor(readonly permits: number) {
    if (!Number.isInteger(permits) || permits < 1)
      throw new RangeError(`Semaphore permits must be a positive integer, got ${permits}`);

    this.free = permits;
  }

  /**
   * Permits free right now.
   */
  get available(): number {
    return this.free;
  }

  /**
   * Callers waiting for a permit.
   */
  get waiting(): number {
    return this.queued;
  }

  /**
   * Takes a permit if one is free, without waiting.
   *
   * @returns {SemaphoreRelease | undefined} The release, or `undefined` when none is free
   */
  tryAcquire(): SemaphoreRelease | undefined {
    if (this.free === 0)
      return undefined;

    this.free--;

    return this.createRelease();
  }

  /**
   * Waits for a permit. An abort of `signal` while waiting rejects with the
   * signal's reason and gives up the place in the queue.
   *
   * @param {AbortSignal} [signal] - Aborts the wait
   * @returns {Promise<SemaphoreRelease>} The release of the acquired permit
   */
  acquire(signal?: AbortSignal): Promise<SemaphoreRelease> {
    if (signal?.aborted)
      return Promise.reject(signal.reason);

    const release = this.tryAcquire();

    if (release !== undefined)
      return Promise.resolve(release);

    return new Promise((resolve, reject) => {
      const waiter: Waiter = { grant: resolve, cancelled: false };

      if (signal !== undefined) {
        const onAbort = () => {
          waiter.cancelled = true;
          this.queued--;
          reject(signal.reason);
        };

        signal.addEventListener('abort', onAbort, { once: true });
        waiter.grant = (granted) => {
          signal.removeEventListener('abort', onAbort);
          resolve(granted);
        };
      }

      this.waiters.pushBack(waiter);
      this.queued++;
    });
  }

  /**
   * Runs `task` holding a permit, and releases it once the task settles.
   *
   * @param {Function} task - The work to run
   * @param {AbortSignal} [signal] - Aborts the wait for a permit
   * @returns {Promise} The task's result
   */
  async run<T>(task: () => T | PromiseLike<T>, signal?: AbortSignal): Promise<Awaited<T>> {
    const release = await this.acquire(signal);

    try {
      return await task();
    }
    finally {
      release();
    }
  }

  private createRelease(): SemaphoreRelease {
    let released = false;

    return () => {
      if (released)
        return;

      released = true;
      this.handOff();
    };
  }

  // Gives a freed permit to the first waiter still waiting, or frees it.
  private handOff(): void {
    while (this.waiters.length > 0) {
      const waiter = this.waiters.popFront()!;

      if (!waiter.cancelled) {
        this.queued--;
        waiter.grant(this.createRelease());
        return;
      }
    }

    this.free++;
  }
}

/**
 * @name Mutex
 * @category Sync
 * @description An async lock: a {@link Semaphore} with one permit. Unlike
 * `SyncMutex`, which skips a call while locked, a waiting caller gets its turn.
 *
 * @example
 * const mutex = new Mutex();
 * await mutex.run(() => save(state)); // saves never overlap
 *
 * @since 0.0.13
 */
export class Mutex extends Semaphore {
  constructor() {
    super(1);
  }

  /**
   * Whether someone holds the lock.
   */
  get isLocked(): boolean {
    return this.available === 0;
  }
}
