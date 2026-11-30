import { describe, expect, it, vi } from 'vitest';
import { LRUCache } from '.';

function random(seed: number): () => number {
  return () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// The obvious LRU: a Map in use order, oldest first.
class ModelLRU<K, V> {
  readonly map = new Map<K, V>();
  readonly evicted: Array<[K, V]> = [];

  constructor(readonly maxSize: number) {}

  get(key: K): V | undefined {
    if (!this.map.has(key))
      return undefined;

    const value = this.map.get(key)!;
    this.map.delete(key);
    this.map.set(key, value);
    return value;
  }

  set(key: K, value: V): void {
    if (this.map.has(key)) {
      this.map.delete(key);
    }
    else if (this.map.size === this.maxSize) {
      const [oldest, old] = this.map.entries().next().value!;
      this.map.delete(oldest);
      this.evicted.push([oldest, old]);
    }

    this.map.set(key, value);
  }

  entries(): Array<[K, V]> {
    return [...this.map].reverse();
  }
}

describe('LRUCache', () => {
  it('reject a maxSize that is not a positive integer', () => {
    expect(() => new LRUCache(0)).toThrow(RangeError);
    expect(() => new LRUCache(2.5)).toThrow(RangeError);
    expect(() => new LRUCache(Infinity)).toThrow(RangeError);
  });

  it('store and read entries', () => {
    const cache = new LRUCache<string, number>(3);

    cache.set('a', 1).set('b', 2);

    expect(cache.get('a')).toBe(1);
    expect(cache.get('missing')).toBeUndefined();
    expect(cache.has('b')).toBe(true);
    expect(cache.size).toBe(2);
  });

  it('drop the least recently used entry when full', () => {
    const onEvict = vi.fn();
    const cache = new LRUCache<string, number>(2, { onEvict });

    cache.set('a', 1).set('b', 2);
    cache.get('a');
    cache.set('c', 3);

    expect([...cache.keys()]).toEqual(['c', 'a']);
    expect(onEvict).toHaveBeenCalledExactlyOnceWith('b', 2);
  });

  it('not count has and peek as a use', () => {
    const cache = new LRUCache<string, number>(2);

    cache.set('a', 1).set('b', 2);
    cache.has('a');
    expect(cache.peek('a')).toBe(1);
    cache.set('c', 3);

    expect(cache.has('a')).toBe(false);
  });

  it('overwrite a value as a use, without evicting', () => {
    const onEvict = vi.fn();
    const cache = new LRUCache<string, number>(2, { onEvict });

    cache.set('a', 1).set('b', 2).set('a', 10).set('c', 3);

    expect([...cache]).toEqual([['c', 3], ['a', 10]]);
    expect(onEvict).toHaveBeenCalledExactlyOnceWith('b', 2);
  });

  it('delete and clear entries', () => {
    const cache = new LRUCache<string, number>(3);

    cache.set('a', 1).set('b', 2).set('c', 3);

    expect(cache.delete('b')).toBe(true);
    expect(cache.delete('b')).toBe(false);
    expect([...cache.values()]).toEqual([3, 1]);

    cache.set('d', 4).set('e', 5);
    expect([...cache.keys()]).toEqual(['e', 'd', 'c']);

    cache.clear();
    expect(cache.size).toBe(0);
    expect([...cache]).toEqual([]);

    cache.set('x', 1);
    expect([...cache]).toEqual([['x', 1]]);
  });

  it('keep one entry with maxSize 1', () => {
    const cache = new LRUCache<string, number>(1);

    cache.set('a', 1).set('b', 2);
    expect([...cache]).toEqual([['b', 2]]);
    cache.delete('b');
    cache.set('c', 3);
    expect([...cache]).toEqual([['c', 3]]);
  });

  it('see a consistent cache from onEvict', () => {
    const cache: LRUCache<string, number> = new LRUCache<string, number>(1, {
      onEvict: () => {
        expect(cache.size).toBe(1);
        expect(cache.has('b')).toBe(true);
      },
    });

    cache.set('a', 1).set('b', 2);
  });

  it('behave as a plain Map-based LRU under random operations', () => {
    const next = random(9);

    for (let round = 0; round < 50; round++) {
      const maxSize = 1 + Math.floor(next() * 6);
      const evicted: Array<[number, number]> = [];
      const cache = new LRUCache<number, number>(maxSize, { onEvict: (key, value) => evicted.push([key, value]) });
      const model = new ModelLRU<number, number>(maxSize);

      for (let op = 0; op < 400; op++) {
        const key = Math.floor(next() * 10);
        const choice = next();

        if (choice < 0.4) {
          cache.set(key, op);
          model.set(key, op);
        }
        else if (choice < 0.7) {
          expect(cache.get(key)).toBe(model.get(key));
        }
        else if (choice < 0.8) {
          expect(cache.peek(key)).toBe(model.map.get(key));
        }
        else if (choice < 0.97) {
          expect(cache.delete(key)).toBe(model.map.delete(key));
        }
        else {
          cache.clear();
          model.map.clear();
        }

        expect(cache.size).toBeLessThanOrEqual(maxSize);
        expect(cache.size).toBe(model.map.size);
        expect([...cache]).toEqual(model.entries());
      }

      expect(evicted).toEqual(model.evicted);
    }
  });
});
