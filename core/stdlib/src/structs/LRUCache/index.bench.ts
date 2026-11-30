import { test } from 'vitest';
import { LRUCache } from '.';

const KEYS = Array.from({ length: 1000 }, (_, i) => `key-${(i * 7919) % 1500}`);
let sink = 0;

// The common Map-based LRU: a hit moves the entry by delete and set.
class MapLRU<K, V> {
  private readonly map = new Map<K, V>();

  constructor(private readonly maxSize: number) {}

  get(key: K): V | undefined {
    const value = this.map.get(key);

    if (value !== undefined) {
      this.map.delete(key);
      this.map.set(key, value);
    }

    return value;
  }

  set(key: K, value: V): void {
    this.map.delete(key);

    if (this.map.size === this.maxSize)
      this.map.delete(this.map.keys().next().value!);

    this.map.set(key, value);
  }
}

function workload(cache: { get: (key: string) => number | undefined; set: (key: string, value: number) => unknown }) {
  for (const key of KEYS) {
    const value = cache.get(key);

    if (value === undefined)
      cache.set(key, key.length);
    else
      sink += value;
  }
}

test('LRU cache, 1000 reads of 1500 keys into 500 slots', async ({ bench }) => {
  const lru = new LRUCache<string, number>(500);
  const mapLru = new MapLRU<string, number>(500);

  await bench.compare(
    bench('LRUCache', () => workload(lru)),
    bench('Map with delete and set', () => workload(mapLru)),
  );
});
