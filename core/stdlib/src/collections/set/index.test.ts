import { describe, expect, it } from 'vitest';
import { get } from '../get';
import { set } from '.';

describe('set', () => {
  it('set a top-level property', () => {
    expect(set({ name: 'John' }, 'name', 'Jane')).toEqual({ name: 'Jane' });
  });

  it('set a nested object property', () => {
    expect(set({ user: { name: 'John' } }, 'user.name', 'Jane')).toEqual({ user: { name: 'Jane' } });
  });

  it('set through an array index', () => {
    expect(set({ items: [{ id: 1 }, { id: 2 }] }, 'items.1.id', 9)).toEqual({ items: [{ id: 1 }, { id: 9 }] });
  });

  it('create missing object intermediates', () => {
    expect(set({}, 'a.b.c', 42)).toEqual({ a: { b: { c: 42 } } });
  });

  it('create an array when the next segment is numeric', () => {
    const result = set({} as Record<string, unknown>, 'items.0.id', 1);
    expect(Array.isArray((result as any).items)).toBe(true);
    expect(result).toEqual({ items: [{ id: 1 }] });
  });

  it('overwrite a non-object intermediate', () => {
    expect(set({ a: 1 } as Record<string, unknown>, 'a.b', 2)).toEqual({ a: { b: 2 } });
  });

  it('mutate and return the same reference', () => {
    const source = { a: 1 };
    expect(set(source, 'a', 2)).toBe(source);
    expect(source.a).toBe(2);
  });

  it('preserve falsy values', () => {
    expect(set({}, 'count', 0)).toEqual({ count: 0 });
    expect(set({}, 'flag', false)).toEqual({ flag: false });
  });

  it('write the empty-string key for an empty path, as get reads it', () => {
    const source = { a: 1 };

    expect(set(source, '', 2)).toBe(source);
    expect(source).toEqual({ a: 1, '': 2 });
    expect(get(source, '')).toBe(2);
  });

  it('write empty segments as empty-string keys', () => {
    expect(set({}, 'a..b', 1)).toEqual({ a: { '': { b: 1 } } });
  });

  it('round-trip through get', () => {
    const source = {};

    for (const path of ['a', 'a.b', 'list.0.x', 'list.1', 'deep.0.1.2']) {
      set(source, path, path);
      expect(get(source, path)).toBe(path);
    }
  });

  it('create an array only for a canonical index', () => {
    expect(set({}, 'a.0', 1)).toEqual({ a: [1] });
    expect(get(set({}, 'a.10.x', 1), 'a')).toHaveLength(11);
    expect(Array.isArray(get(set({}, 'a.01', 1), 'a'))).toBe(false);
    expect(set({}, 'a.01', 1)).toEqual({ a: { '01': 1 } });
    expect(Array.isArray(get(set({}, 'a.-1', 1), 'a'))).toBe(false);
  });

  it('write into a function or class instance instead of replacing it', () => {
    const fn = Object.assign(() => 1, { meta: 0 });
    const source = { fn };

    set(source, 'fn.meta', 1);
    expect(source.fn).toBe(fn);
    expect(fn.meta).toBe(1);

    class Box {
      inner = { v: 0 };
    }
    const box = new Box();

    set({ box }, 'box.inner.v', 5);
    expect(box.inner.v).toBe(5);
  });

  it('ignore paths that could pollute prototypes', () => {
    for (const path of ['__proto__.polluted', 'constructor.prototype.polluted', 'a.__proto__.polluted', 'a.constructor.prototype.polluted', '__proto__']) {
      const source = {};

      expect(set(source, path, 'yes')).toBe(source);
      expect(source).toEqual({});
      expect(Object.getPrototypeOf(source)).toBe(Object.prototype);
    }

    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    expect((Object as unknown as Record<string, unknown>).polluted).toBeUndefined();
  });

  it('leave no half-created containers for a rejected path', () => {
    const source = {};

    set(source, 'a.b.constructor.prototype.x', 1);
    expect(source).toEqual({});
  });

  it('stay correct for more distinct paths than the path cache holds', () => {
    const source = { items: [] as Array<{ id: number }> };

    for (let i = 0; i < 3000; i++)
      set(source, `items.${i}.id`, i);

    expect(source.items).toHaveLength(3000);
    expect(source.items[2999]).toEqual({ id: 2999 });
  });
});
