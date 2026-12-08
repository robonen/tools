type Key = EventTarget;

/**
 * Counts listeners added to and removed from the global targets (`window`,
 * `document`, `document.body`) while a function runs, to catch listeners a
 * component leaves behind after it unmounts.
 */
export async function globalListenerBalance(run: () => Promise<void>): Promise<number> {
  const targets = new Set<Key>([globalThis, document, document.body]);
  const live = new Map<Key, Map<string, Set<unknown>>>();
  const add = EventTarget.prototype.addEventListener;
  const remove = EventTarget.prototype.removeEventListener;
  let balance = 0;

  const slot = (target: Key, type: string) => {
    let byType = live.get(target);

    if (!byType)
      live.set(target, (byType = new Map()));

    let set = byType.get(type);

    if (!set)
      byType.set(type, (set = new Set()));

    return set;
  };

  EventTarget.prototype.addEventListener = function (this: Key, type: string, listener: unknown, options?: unknown) {
    if (targets.has(this) && listener) {
      const set = slot(this, `${type}|${typeof options === 'boolean' ? options : Boolean((options as { capture?: boolean } | undefined)?.capture)}`);

      if (!set.has(listener)) {
        set.add(listener);
        balance++;
      }
    }

    return add.call(this, type, listener as EventListener, options as AddEventListenerOptions);
  };

  EventTarget.prototype.removeEventListener = function (this: Key, type: string, listener: unknown, options?: unknown) {
    if (targets.has(this) && listener) {
      const set = slot(this, `${type}|${typeof options === 'boolean' ? options : Boolean((options as { capture?: boolean } | undefined)?.capture)}`);

      if (set.delete(listener))
        balance--;
    }

    return remove.call(this, type, listener as EventListener, options as EventListenerOptions);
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
