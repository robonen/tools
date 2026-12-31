import { fail } from './errors';

type Target = EventTarget;

/**
 * Counts net event listeners added to vs removed from global targets (`window`,
 * `document`, `document.body`) while `run()` executes. A non-zero balance after
 * unmount proves a listener leak.
 */
export async function globalListenerBalance(run: () => void | Promise<void>): Promise<number> {
  const targets = new Set<Target>([
    globalThis,
    ...(typeof document !== 'undefined' ? [document, ...(document.body ? [document.body] : [])] : []),
  ]);
  const live = new Map<Target, Map<string, Set<unknown>>>();
  const add = EventTarget.prototype.addEventListener;
  const remove = EventTarget.prototype.removeEventListener;
  let balance = 0;

  const slot = (target: Target, key: string) => {
    let byType = live.get(target);
    if (!byType) {
      byType = new Map();
      live.set(target, byType);
    }
    let set = byType.get(key);
    if (!set) {
      set = new Set();
      byType.set(key, set);
    }
    return set;
  };

  EventTarget.prototype.addEventListener = function (this: Target, type: string, listener: unknown, options?: unknown) {
    if (targets.has(this) && listener) {
      const capture = typeof options === 'boolean' ? options : Boolean((options as { capture?: boolean } | undefined)?.capture);
      const set = slot(this, `${type}|${capture}`);
      if (!set.has(listener)) {
        set.add(listener);
        balance++;
      }
    }
    return add.call(this, type, listener as EventListener, options as AddEventListenerOptions);
  };

  EventTarget.prototype.removeEventListener = function (this: Target, type: string, listener: unknown, options?: unknown) {
    if (targets.has(this) && listener) {
      const capture = typeof options === 'boolean' ? options : Boolean((options as { capture?: boolean } | undefined)?.capture);
      const set = slot(this, `${type}|${capture}`);
      if (set.delete(listener))
        balance--;
    }
    return remove.call(this, type, listener as EventListener, options as AddEventListenerOptions);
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
export async function expectZeroListenerLeak(run: () => void | Promise<void>, label?: string): Promise<void> {
  const balance = await globalListenerBalance(run);
  if (balance !== 0) {
    const ctx = label ? ` (${label})` : '';
    fail(
      'LISTENER_LEAK',
      `Expected 0 leaked global listeners${ctx}, got net balance ${balance}`,
      { balance },
    );
  }
}
