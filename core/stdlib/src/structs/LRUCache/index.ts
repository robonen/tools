export interface LRUCacheOptions<K, V> {
  /**
   * Called with each entry dropped to make room for a new one; not for
   * `delete`, `clear` or an overwrite.
   */
  onEvict?: (key: K, value: V) => void;
}

/**
 * @name LRUCache
 * @category Data Structures
 * @description A cache of at most `maxSize` entries that drops the least
 * recently used one to make room. `get` and `set` count as a use; `has` and
 * `peek` don't. Entries live in slots linked by index, so a hit moves no `Map`
 * entry and allocates nothing. Iterates from the most recently used entry.
 * It fits `useMemoize`'s `cache` option.
 *
 * @example
 * const cache = new LRUCache<string, User>(100);
 * cache.set('ann', ann);
 * cache.get('ann'); // ann, now the most recently used
 *
 * @example
 * const thumbnails = new LRUCache<string, ImageBitmap>(50, { onEvict: (_, bitmap) => bitmap.close() });
 *
 * @since 0.0.13
 */
export class LRUCache<K, V> implements Iterable<[K, V]> {
  /**
   * The most entries kept.
   */
  readonly maxSize: number;

  private readonly onEvict: ((key: K, value: V) => void) | undefined;
  private readonly slots = new Map<K, number>();
  private readonly keyAt: Array<K | undefined> = [];
  private readonly valueAt: Array<V | undefined> = [];
  // Neighbour slots: `older` toward the least recently used, `newer` toward the most.
  private readonly older: number[] = [];
  private readonly newer: number[] = [];
  private readonly freed: number[] = [];
  private oldest = 0;
  private newest = 0;

  /**
   * @param {number} maxSize - The most entries kept; a positive integer
   * @param {LRUCacheOptions} [options] - An `onEvict` callback
   */
  constructor(maxSize: number, options: LRUCacheOptions<K, V> = {}) {
    if (!Number.isInteger(maxSize) || maxSize < 1)
      throw new RangeError(`LRUCache maxSize must be a positive integer, got ${maxSize}`);

    this.maxSize = maxSize;
    this.onEvict = options.onEvict;
  }

  /**
   * The number of entries.
   */
  get size(): number {
    return this.slots.size;
  }

  /**
   * Whether `key` has an entry, without counting as a use.
   */
  has(key: K): boolean {
    return this.slots.has(key);
  }

  /**
   * The value of `key`, marking it the most recently used.
   */
  get(key: K): V | undefined {
    const slot = this.slots.get(key);

    if (slot === undefined)
      return undefined;

    this.touch(slot);

    return this.valueAt[slot];
  }

  /**
   * The value of `key`, without counting as a use.
   */
  peek(key: K): V | undefined {
    const slot = this.slots.get(key);

    return slot === undefined ? undefined : this.valueAt[slot];
  }

  /**
   * Stores `value` under `key` as the most recently used entry, dropping the
   * least recently used one when the cache is full.
   */
  set(key: K, value: V): this {
    const existing = this.slots.get(key);

    if (existing !== undefined) {
      this.valueAt[existing] = value;
      this.touch(existing);

      return this;
    }

    let evictedKey: K | undefined;
    let evictedValue: V | undefined;
    let slot: number;
    const evicting = this.slots.size === this.maxSize;

    if (evicting) {
      // Reuse the least recently used slot.
      slot = this.oldest;
      evictedKey = this.keyAt[slot];
      evictedValue = this.valueAt[slot];
      this.slots.delete(evictedKey!);
      this.unlink(slot);
    }
    else {
      slot = this.freed.length > 0 ? this.freed.pop()! : this.keyAt.length;
    }

    this.keyAt[slot] = key;
    this.valueAt[slot] = value;
    this.link(slot);
    this.slots.set(key, slot);

    // Last, so the callback sees a consistent cache.
    if (evicting)
      this.onEvict?.(evictedKey!, evictedValue!);

    return this;
  }

  /**
   * Removes the entry of `key`.
   *
   * @returns {boolean} Whether there was one
   */
  delete(key: K): boolean {
    const slot = this.slots.get(key);

    if (slot === undefined)
      return false;

    this.unlink(slot);
    this.slots.delete(key);
    // Drop the references so they can be collected.
    this.keyAt[slot] = undefined;
    this.valueAt[slot] = undefined;
    this.freed.push(slot);

    return true;
  }

  /**
   * Removes every entry.
   */
  clear(): void {
    this.slots.clear();
    this.keyAt.length = 0;
    this.valueAt.length = 0;
    this.older.length = 0;
    this.newer.length = 0;
    this.freed.length = 0;
  }

  /**
   * The entries, from the most recently used.
   */
  * entries(): IterableIterator<[K, V]> {
    for (let slot = this.newest, left = this.slots.size; left > 0; slot = this.older[slot]!, left--)
      yield [this.keyAt[slot]!, this.valueAt[slot]!];
  }

  /**
   * The keys, from the most recently used.
   */
  * keys(): IterableIterator<K> {
    for (const [key] of this.entries())
      yield key;
  }

  /**
   * The values, from the most recently used.
   */
  * values(): IterableIterator<V> {
    for (const [, value] of this.entries())
      yield value;
  }

  [Symbol.iterator](): IterableIterator<[K, V]> {
    return this.entries();
  }

  // Moves a linked slot to the newest end.
  private touch(slot: number): void {
    if (slot === this.newest)
      return;

    this.unlink(slot);
    this.link(slot);
  }

  // Appends a slot at the newest end; the slot must not be linked.
  private link(slot: number): void {
    if (this.slots.size === 0) {
      this.oldest = slot;
    }
    else {
      this.older[slot] = this.newest;
      this.newer[this.newest] = slot;
    }

    this.newest = slot;
  }

  // Takes a linked slot out of the order. Uses `slots.size` before removal.
  private unlink(slot: number): void {
    if (slot === this.oldest)
      this.oldest = this.newer[slot]!;
    else
      this.newer[this.older[slot]!] = this.newer[slot]!;

    if (slot === this.newest)
      this.newest = this.older[slot]!;
    else
      this.older[this.newer[slot]!] = this.older[slot]!;
  }
}
