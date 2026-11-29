import { describe, expect, it } from 'vitest';
import { get } from '.';

describe('get', () => {
  it('read a top-level property', () => {
    expect(get({ name: 'John' }, 'name')).toBe('John');
  });

  it('read a nested object property', () => {
    expect(get({ user: { name: 'John' } }, 'user.name')).toBe('John');
  });

  it('read a value through an array index', () => {
    expect(get({ items: [{ id: 1 }, { id: 2 }] }, 'items.1.id')).toBe(2);
  });

  it('read deeply nested values', () => {
    const source = { a: { b: { c: { d: 42 } } } };

    expect(get(source, 'a.b.c.d')).toBe(42);
  });

  it('return undefined for a missing leaf', () => {
    expect(get({ user: { name: 'John' } }, 'user.age')).toBeUndefined();
  });

  it('return undefined when traversing through a missing branch', () => {
    expect(get({ a: 1 }, 'a.b.c')).toBeUndefined();
  });

  it('return undefined when traversing through null/undefined', () => {
    expect(get({ user: null }, 'user.name')).toBeUndefined();
    expect(get({ user: undefined }, 'user.name')).toBeUndefined();
  });

  it('preserve falsy values', () => {
    expect(get({ count: 0 }, 'count')).toBe(0);
    expect(get({ flag: false }, 'flag')).toBe(false);
    expect(get({ value: '' }, 'value')).toBe('');
  });

  it('work on arrays as the root collection', () => {
    expect(get(['a', 'b', 'c'], '2')).toBe('c');
  });

  it('read the empty-string key for an empty path', () => {
    expect(get({ a: 1 }, '')).toBeUndefined();
    expect(get({ '': 'empty' }, '')).toBe('empty');
  });

  it('read empty segments as empty-string keys', () => {
    expect(get({ a: { '': { b: 1 } } }, 'a..b')).toBe(1);
    expect(get({ a: { '': 2 } }, 'a.')).toBe(2);
  });

  it('return undefined for a null or undefined root', () => {
    expect(get(null, 'a')).toBeUndefined();
    expect(get(undefined, 'a.b')).toBeUndefined();
  });

  it('read members of primitives, class instances and built-ins', () => {
    class Point {
      x = 1;

      get double() {
        return this.x * 2;
      }
    }

    expect(get({ name: 'John' }, 'name.length')).toBe(4);
    expect(get('abc', '1')).toBe('b');
    expect(get(new Point(), 'double')).toBe(2);
    expect(get({ point: new Point() }, 'point.double')).toBe(2);
    expect(get({ m: new Map([[1, 2]]) }, 'm.size')).toBe(1);
  });

  it('read a dotted key only as nested segments', () => {
    expect(get({ 'a.b': 1 }, 'a.b')).toBeUndefined();
  });

  it('resolve the same path against different sources', () => {
    expect(get({ a: { b: 1 } }, 'a.b')).toBe(1);
    expect(get({ a: { b: 2 } }, 'a.b')).toBe(2);
    expect(get({ a: null }, 'a.b')).toBeUndefined();
  });

  it('stay correct for more distinct paths than the path cache holds', () => {
    const items = Array.from({ length: 3000 }, (_, i) => ({ id: i }));
    const source = { items };

    for (let round = 0; round < 2; round++) {
      for (let i = 0; i < items.length; i++)
        expect(get(source, `items.${i}.id`)).toBe(i);
    }
  });

  it('resolve own properties (inherited keys are reachable via the prototype chain)', () => {
    const proto = { inherited: 'from-proto' };
    const obj = Object.create(proto) as { inherited: string; own?: number };
    obj.own = 1;

    expect(get(obj, 'own')).toBe(1);
    // documents current behavior: bracket access does walk the prototype chain
    expect(get(obj, 'inherited')).toBe('from-proto');
  });
});
