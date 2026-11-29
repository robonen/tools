import type { AnyFunction } from '../../types';

export type MemoizeResolver<T extends AnyFunction> = (...args: Parameters<T>) => unknown;

export interface MemoizeOptions<T extends AnyFunction> {
  /**
   * Maps the arguments to a cache key. By default a call with one argument is
   * keyed by that argument, and a call with more by all of them in order, each
   * compared by identity (SameValueZero) as `Map` compares keys.
   */
  resolver?: MemoizeResolver<T>;

  /**
   * The most results kept. Past it, the least recently used one is dropped.
   *
   * @default Infinity
   */
  maxSize?: number;
}

export type MemoizedFunction<T extends AnyFunction> = T & {
  /**
   * The underlying cache, keyed by the resolver. By default that is the
   * argument of a one-argument call, or a frozen array of the arguments of a
   * call with more, the same array for the same arguments.
   */
  cache: Map<unknown, ReturnType<T>>;
  /** Drop all cached results. */
  clear: () => void;
};

/**
 * A node of the trie that gives each argument list of two or more arguments
 * one key: the arguments, frozen, so equal lists hit the same cache entry.
 */
interface KeyNode {
  key?: readonly unknown[];
  next?: Map<unknown, KeyNode>;
}

/**
 * @name memoize
 * @category Functions
 * @description Caches the result of a function by its arguments. A call with
 * one argument is keyed by it; a call with more by all of them in order, each
 * compared by identity as `Map` compares keys. A thrown error is not cached.
 *
 * @param {Function} fn - The function to memoize
 * @param {Function | MemoizeOptions} [options] - A resolver mapping the arguments to a cache key, or `{ resolver, maxSize }`
 * @returns {MemoizedFunction} The memoized function, exposing its `cache` and a `clear()` method
 *
 * @example
 * const slow = memoize((n: number) => expensive(n));
 * slow(2); // computed
 * slow(2); // cached
 *
 * @example
 * const sum = memoize((a: number, b: number) => a + b);
 * sum(1, 2); // 3, computed
 * sum(1, 5); // 6, computed: every argument is part of the key
 *
 * @example
 * const byId = memoize((user: { id: number }) => render(user), { resolver: user => user.id, maxSize: 100 });
 *
 * @since 0.0.10
 */
export function memoize<T extends AnyFunction>(fn: T, options?: MemoizeResolver<T> | MemoizeOptions<T>): MemoizedFunction<T> {
  const { resolver, maxSize = Infinity } = typeof options === 'function' ? { resolver: options } : (options ?? {});
  const cache = new Map<unknown, ReturnType<T>>();
  const limited = maxSize < Infinity;
  let keys: Map<unknown, KeyNode> | undefined;

  // The one key for this list of two or more arguments.
  function keyOf(args: ArrayLike<unknown>): readonly unknown[] {
    let level = keys ??= new Map();
    let node: KeyNode | undefined;

    for (let i = 0; i < args.length; i++) {
      const arg = args[i];

      node = level.get(arg);

      if (node === undefined) {
        node = {};
        level.set(arg, node);
      }

      if (i < args.length - 1)
        level = node.next ??= new Map();
    }

    node!.key ??= Object.freeze(Array.from(args));

    return node!.key;
  }

  // Drops the trie path of an evicted argument list, pruning emptied levels.
  function forget(args: readonly unknown[], level: Map<unknown, KeyNode>, i: number): void {
    const node = level.get(args[i]);

    if (node === undefined)
      return;

    // Only this exact key: a frozen array passed as a single argument may
    // spell the same path without being the trie's key.
    if (i === args.length - 1) {
      if (node.key === args)
        node.key = undefined;
    }
    else if (node.next !== undefined)
      forget(args, node.next, i + 1);

    if (node.key === undefined && (node.next === undefined || node.next.size === 0))
      level.delete(args[i]);
  }

  // `arguments` and `apply` rather than rest and spread: V8 reads its length
  // and first item and forwards it without building an array: 1.3-1.6x faster on a hit.
  const memoized = function (this: unknown): ReturnType<T> {
    // eslint-disable-next-line prefer-rest-params -- see above
    const args = arguments as unknown as Parameters<T>;
    // eslint-disable-next-line prefer-spread -- see above
    const key = resolver ? resolver.apply(undefined, args) : args.length > 1 ? keyOf(args) : args[0];
    const cached = cache.get(key);

    if (cached !== undefined || cache.has(key)) {
      if (limited) {
        // Re-inserting moves the entry to the end: the most recently used.
        cache.delete(key);
        cache.set(key, cached!);
      }

      return cached!;
    }

    const result = fn.apply(this, args) as ReturnType<T>;

    if (limited && cache.size >= maxSize) {
      const oldest = cache.keys().next().value;

      cache.delete(oldest);

      if (keys !== undefined && Array.isArray(oldest) && oldest.length > 1)
        forget(oldest, keys, 0);
    }

    cache.set(key, result);

    return result;
  } as MemoizedFunction<T>;

  memoized.cache = cache;
  memoized.clear = () => {
    cache.clear();
    keys = undefined;
  };

  return memoized;
}
