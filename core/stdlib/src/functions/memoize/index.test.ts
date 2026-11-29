import { describe, expect, it, vi } from 'vitest';
import { memoize } from '.';

describe('memoize', () => {
  it('cache results by the first argument', () => {
    const spy = vi.fn((n: number) => n * 2);
    const memoized = memoize(spy);

    expect(memoized(2)).toBe(4);
    expect(memoized(2)).toBe(4);
    expect(memoized(3)).toBe(6);
    expect(spy).toHaveBeenCalledTimes(2);
  });

  it('use a custom resolver for the cache key', () => {
    const spy = vi.fn((a: number, b: number) => a + b);
    const memoized = memoize(spy, (a, b) => `${a},${b}`);

    expect(memoized(1, 2)).toBe(3);
    expect(memoized(1, 2)).toBe(3);
    expect(memoized(2, 1)).toBe(3);
    expect(spy).toHaveBeenCalledTimes(2);
  });

  it('cache falsy results', () => {
    const spy = vi.fn((_n: number) => 0);
    const memoized = memoize(spy);

    expect(memoized(1)).toBe(0);
    expect(memoized(1)).toBe(0);
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it('expose the cache and a clear() method', () => {
    const memoized = memoize((n: number) => n * 2);

    memoized(2);
    expect(memoized.cache.size).toBe(1);
    expect(memoized.cache.get(2)).toBe(4);

    memoized.clear();
    expect(memoized.cache.size).toBe(0);
  });

  it('preserve this', () => {
    const memoized = memoize(function (this: { base: number }, n: number) {
      return this.base + n;
    });

    expect(memoized.call({ base: 10 }, 5)).toBe(15);
  });

  it('key a call with more arguments by all of them', () => {
    const spy = vi.fn((a: number, b: number) => a + b);
    const memoized = memoize(spy);

    expect(memoized(1, 2)).toBe(3);
    expect(memoized(1, 9)).toBe(10);
    expect(memoized(1, 2)).toBe(3);
    expect(spy).toHaveBeenCalledTimes(2);
  });

  it('compare object arguments by identity', () => {
    const spy = vi.fn((a: object, b: object) => [a, b]);
    const memoized = memoize(spy);
    const x = {};
    const y = {};

    expect(memoized(x, y)).toBe(memoized(x, y));
    memoized(y, x);
    memoized(x, {});
    expect(spy).toHaveBeenCalledTimes(3);
  });

  it('key a multi-argument call by one frozen array of its arguments', () => {
    const memoized = memoize((a: number, b: string) => `${a}${b}`);

    memoized(1, 'a');
    memoized(1, 'a');

    const [key] = memoized.cache.keys();

    expect(memoized.cache.size).toBe(1);
    expect(key).toEqual([1, 'a']);
    expect(Object.isFrozen(key)).toBe(true);
  });

  it('accept the resolver in an options object', () => {
    const spy = vi.fn((user: { id: number }) => user.id * 2);
    const memoized = memoize(spy, { resolver: user => user.id });

    memoized({ id: 1 });
    memoized({ id: 1 });
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it('drop the least recently used result past maxSize', () => {
    const spy = vi.fn((n: number) => n * 2);
    const memoized = memoize(spy, { maxSize: 2 });

    memoized(1);
    memoized(2);
    memoized(1); // 1 is now the most recent
    memoized(3); // drops 2

    expect([...memoized.cache.keys()]).toEqual([1, 3]);
    memoized(1);
    expect(spy).toHaveBeenCalledTimes(3);
    memoized(2);
    expect(spy).toHaveBeenCalledTimes(4);
  });

  it('evict and recompute multi-argument calls past maxSize', () => {
    const spy = vi.fn((a: number, b: number) => a * b);
    const memoized = memoize(spy, { maxSize: 2 });

    for (let round = 0; round < 3; round++) {
      for (let i = 0; i < 4; i++)
        expect(memoized(i, i + 1)).toBe(i * (i + 1));
    }

    expect(memoized.cache.size).toBe(2);
    expect(spy).toHaveBeenCalledTimes(12);
    expect(memoized(3, 4)).toBe(12);
    expect(spy).toHaveBeenCalledTimes(12);
  });

  it('not confuse a frozen array argument with a multi-argument key', () => {
    const spy = vi.fn((...args: unknown[]) => args.length);
    const memoized = memoize(spy, { maxSize: 1 });
    const list = Object.freeze([1, 2]);

    expect(memoized(1, 2)).toBe(2);
    expect(memoized(list)).toBe(1); // evicts (1, 2)
    expect(memoized(1, 2)).toBe(2); // evicts list
    expect(spy).toHaveBeenCalledTimes(3);
  });

  it('not cache a thrown error', () => {
    let fail = true;
    const memoized = memoize((n: number) => {
      if (fail)
        throw new Error('boom');
      return n;
    });

    expect(() => memoized(1)).toThrow('boom');
    fail = false;
    expect(memoized(1)).toBe(1);
  });

  it('forget multi-argument calls on clear()', () => {
    const spy = vi.fn((a: number, b: number) => a + b);
    const memoized = memoize(spy);

    memoized(1, 2);
    memoized.clear();
    memoized(1, 2);
    expect(spy).toHaveBeenCalledTimes(2);
  });

  it('cache an undefined return value (does not recompute)', () => {
    const spy = vi.fn((_n: number) => undefined);
    const memoized = memoize(spy);

    memoized(1);
    memoized(1);

    expect(spy).toHaveBeenCalledTimes(1);
  });
});
