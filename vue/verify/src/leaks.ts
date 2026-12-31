import { fail } from './errors';

type Target = EventTarget;

interface NormalizedOptions {
  readonly capture: boolean;
  readonly once: boolean;
  readonly signal?: AbortSignal;
}

function parseListenerOptions(options: unknown): NormalizedOptions {
  if (typeof options === 'boolean')
    return { capture: options, once: false };
  if (options && typeof options === 'object') {
    const o = options as AddEventListenerOptions;
    return {
      capture: Boolean(o.capture),
      once: Boolean(o.once),
      signal: o.signal,
    };
  }
  return { capture: false, once: false };
}

/**
 * Counts net event listeners remaining on global targets (`globalThis`,
 * `document`, `document.body`) after `run()` finishes.
 *
 * Correctly accounts for:
 * - Standard `removeEventListener(type, fn, capture)` cleanup
 * - `{ signal: AbortSignal }` cleanup via `AbortController.abort()` (or pre-aborted signals)
 * - `{ once: true }` automatic browser removal upon first event dispatch
 */
export async function globalListenerBalance(
  run: () => void | Promise<void>,
  extraTargets: readonly Target[] = [],
): Promise<number> {
  const targets = new Set<Target>([
    ...(typeof globalThis.addEventListener === 'function' ? [globalThis as unknown as Target] : []),
    ...(typeof document !== 'undefined' ? [document, ...(document.body ? [document.body] : [])] : []),
    ...extraTargets,
  ]);

  const live = new Map<Target, Map<string, Map<unknown, EventListenerOrEventListenerObject>>>();
  const add = EventTarget.prototype.addEventListener;
  const remove = EventTarget.prototype.removeEventListener;
  let balance = 0;

  const slot = (target: Target, key: string) => {
    let byType = live.get(target);
    if (!byType) {
      byType = new Map();
      live.set(target, byType);
    }
    let map = byType.get(key);
    if (!map) {
      map = new Map();
      byType.set(key, map);
    }
    return map;
  };

  const untrack = (target: Target, key: string, listener: unknown): EventListenerOrEventListenerObject | undefined => {
    const map = live.get(target)?.get(key);
    if (!map)
      return undefined;
    const actual = map.get(listener);
    if (actual !== undefined) {
      map.delete(listener);
      balance--;
    }
    return actual;
  };

  EventTarget.prototype.addEventListener = function (
    this: Target,
    type: string,
    listener: EventListenerOrEventListenerObject | null,
    options?: boolean | AddEventListenerOptions,
  ) {
    if (!targets.has(this) || !listener) {
      return add.call(this, type, listener, options);
    }

    const parsed = parseListenerOptions(options);
    // Pre-aborted signal is a browser no-op — never registered.
    if (parsed.signal?.aborted) {
      return;
    }

    const key = `${type}|${parsed.capture}`;
    const map = slot(this, key);

    // Duplicate registration of the same (target, type, listener, capture) is ignored by DOM spec.
    if (map.has(listener)) {
      return add.call(this, type, map.get(listener)!, options);
    }

    let actualListener: EventListenerOrEventListenerObject = listener;
    if (parsed.once) {
      const wrapped: EventListener = (event: Event) => {
        untrack(this, key, listener);
        if (typeof listener === 'function')
          listener.call(this, event);
        else
          listener.handleEvent(event);
      };
      actualListener = wrapped;
    }

    map.set(listener, actualListener);
    balance++;

    if (parsed.signal) {
      // Register directly via original `add` so we do not count our internal abort observer.
      add.call(
        parsed.signal,
        'abort',
        () => {
          untrack(this, key, listener);
        },
        { once: true },
      );
    }

    return add.call(this, type, actualListener, options);
  };

  EventTarget.prototype.removeEventListener = function (
    this: Target,
    type: string,
    listener: EventListenerOrEventListenerObject | null,
    options?: boolean | EventListenerOptions,
  ) {
    if (!targets.has(this) || !listener) {
      return remove.call(this, type, listener, options);
    }

    const parsed = parseListenerOptions(options);
    const key = `${type}|${parsed.capture}`;
    const actual = untrack(this, key, listener) ?? listener;
    return remove.call(this, type, actual, options);
  };

  try {
    await run();
  }
  finally {
    EventTarget.prototype.addEventListener = add;
    EventTarget.prototype.removeEventListener = remove;
  }

  return balance;
}

/**
 * Asserts that `run()` leaves exactly 0 lingering global event listeners.
 */
export async function expectZeroListenerLeak(
  run: () => void | Promise<void>,
  label?: string,
  extraTargets?: readonly Target[],
): Promise<void> {
  const balance = await globalListenerBalance(run, extraTargets);
  if (balance !== 0) {
    const ctx = label ? ` (${label})` : '';
    fail(
      'LISTENER_LEAK',
      `Expected 0 leaked global listeners${ctx}, got net balance ${balance}`,
      { balance },
    );
  }
}

export interface TimerLeakReport {
  readonly timeouts: number;
  readonly intervals: number;
  readonly animationFrames: number;
  readonly total: number;
}

/**
 * Counts net pending `setTimeout`, `setInterval`, and `requestAnimationFrame`
 * handles scheduled during `run()` that neither completed nor were cleared before
 * `run()` finished.
 */
export async function activeTimerBalance(run: () => void | Promise<void>): Promise<TimerLeakReport> {
  const origSetTimeout = globalThis.setTimeout;
  const origClearTimeout = globalThis.clearTimeout;
  const origSetInterval = globalThis.setInterval;
  const origClearInterval = globalThis.clearInterval;
  const origRaf = globalThis.requestAnimationFrame;
  const origCaf = globalThis.cancelAnimationFrame;

  const liveTimeouts = new Set<unknown>();
  const liveIntervals = new Set<unknown>();
  const liveRafs = new Set<number>();

  globalThis.setTimeout = ((handler: TimerHandler, timeout?: number, ...args: unknown[]) => {
    const holder: { handle?: unknown } = {};
    const wrapped = (...cbArgs: unknown[]) => {
      liveTimeouts.delete(holder.handle);
      if (typeof handler === 'function')
        (handler as (...a: unknown[]) => void)(...cbArgs);
    };
    const handle = origSetTimeout(wrapped, timeout, ...args);
    holder.handle = handle;
    liveTimeouts.add(handle);
    return handle;
  }) as typeof setTimeout;

  globalThis.clearTimeout = ((id?: Parameters<typeof clearTimeout>[0]) => {
    liveTimeouts.delete(id);
    return origClearTimeout(id);
  }) as typeof clearTimeout;

  globalThis.setInterval = ((handler: TimerHandler, timeout?: number, ...args: unknown[]) => {
    const handle = origSetInterval(handler, timeout, ...args);
    liveIntervals.add(handle);
    return handle;
  }) as typeof setInterval;

  globalThis.clearInterval = ((id?: Parameters<typeof clearInterval>[0]) => {
    liveIntervals.delete(id);
    return origClearInterval(id);
  }) as typeof clearInterval;

  if (typeof origRaf === 'function' && typeof origCaf === 'function') {
    globalThis.requestAnimationFrame = (cb: FrameRequestCallback): number => {
      let id = 0;
      id = origRaf((ts) => {
        liveRafs.delete(id);
        cb(ts);
      });
      liveRafs.add(id);
      return id;
    };
    globalThis.cancelAnimationFrame = (id: number): void => {
      liveRafs.delete(id);
      origCaf(id);
    };
  }

  try {
    await run();
  }
  finally {
    globalThis.setTimeout = origSetTimeout;
    globalThis.clearTimeout = origClearTimeout;
    globalThis.setInterval = origSetInterval;
    globalThis.clearInterval = origClearInterval;
    if (typeof origRaf === 'function')
      globalThis.requestAnimationFrame = origRaf;
    if (typeof origCaf === 'function')
      globalThis.cancelAnimationFrame = origCaf;
  }

  return {
    timeouts: liveTimeouts.size,
    intervals: liveIntervals.size,
    animationFrames: liveRafs.size,
    total: liveTimeouts.size + liveIntervals.size + liveRafs.size,
  };
}

/**
 * Asserts that `run()` leaves 0 pending timeouts, intervals, or animation frames.
 */
export async function expectZeroTimerLeak(run: () => void | Promise<void>, label?: string): Promise<void> {
  const report = await activeTimerBalance(run);
  if (report.total !== 0) {
    const ctx = label ? ` (${label})` : '';
    fail(
      'TIMER_LEAK',
      `Expected 0 leaked timers/RAFs${ctx}, got timeouts=${report.timeouts}, intervals=${report.intervals}, rafs=${report.animationFrames}`,
      { ...report },
    );
  }
}
