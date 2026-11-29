import { describe, expect, it } from 'vitest';
import { isEqual } from '.';

describe('isEqual', () => {
  it('compare primitives', () => {
    expect(isEqual(1, 1)).toBe(true);
    expect(isEqual('a', 'a')).toBe(true);
    expect(isEqual(1, 2)).toBe(false);
    expect(isEqual(1, '1')).toBe(false);
    expect(isEqual(null, null)).toBe(true);
    expect(isEqual(null, undefined)).toBe(false);
  });

  it('treat NaN as equal to NaN', () => {
    expect(isEqual(Number.NaN, Number.NaN)).toBe(true);
    expect(isEqual(Number.NaN, 1)).toBe(false);
  });

  it('compare arrays deeply', () => {
    expect(isEqual([1, 2, 3], [1, 2, 3])).toBe(true);
    expect(isEqual([1, [2, 3]], [1, [2, 3]])).toBe(true);
    expect(isEqual([1, 2], [1, 2, 3])).toBe(false);
    expect(isEqual([1, { a: 2 }], [1, { a: 3 }])).toBe(false);
  });

  it('compare plain objects deeply', () => {
    expect(isEqual({ a: 1, b: { c: 2 } }, { a: 1, b: { c: 2 } })).toBe(true);
    expect(isEqual({ a: 1 }, { a: 1, b: 2 })).toBe(false);
    expect(isEqual({ a: 1 }, { a: 2 })).toBe(false);
  });

  it('compare dates and regexps', () => {
    expect(isEqual(new Date(0), new Date(0))).toBe(true);
    expect(isEqual(new Date(0), new Date(1))).toBe(false);
    expect(isEqual(/a/gi, /a/gi)).toBe(true);
    expect(isEqual(/a/g, /a/i)).toBe(false);
  });

  it('compare Map and Set', () => {
    expect(isEqual(new Map([['a', 1]]), new Map([['a', 1]]))).toBe(true);
    expect(isEqual(new Map([['a', 1]]), new Map([['a', 2]]))).toBe(false);
    expect(isEqual(new Set([1, 2]), new Set([1, 2]))).toBe(true);
    expect(isEqual(new Set([1, 2]), new Set([1, 3]))).toBe(false);
  });

  it('distinguish arrays from objects', () => {
    expect(isEqual([], {})).toBe(false);
  });

  it('handle circular references', () => {
    const a: any = { name: 'a' };
    a.self = a;
    const b: any = { name: 'a' };
    b.self = b;
    expect(isEqual(a, b)).toBe(true);
  });

  it('compare a shared reference against separate equal copies', () => {
    const shared = { n: 1 };

    expect(isEqual({ x: shared, y: shared }, { x: { n: 1 }, y: { n: 1 } })).toBe(true);
    expect(isEqual([shared, shared], [{ n: 1 }, { n: 2 }])).toBe(false);
  });

  it('require the same prototype, with plain and null-prototype objects alike', () => {
    class Point {
      constructor(public x: number) {}
    }

    expect(isEqual(new Point(1), { x: 1 })).toBe(false);
    expect(isEqual(new Point(1), new Point(1))).toBe(true);
    expect(isEqual(Object.assign(Object.create(null), { a: 1 }), { a: 1 })).toBe(true);
    expect(isEqual(new Uint8Array([1]), { 0: 1 })).toBe(false);
    expect(isEqual(new Map(), new Set())).toBe(false);
  });

  it('compare boxed primitives by value', () => {
    /* eslint-disable no-new-wrappers -- boxed primitives are the case under test */
    expect(isEqual(new Number(1), new Number(2))).toBe(false);
    expect(isEqual(new Number(1), new Number(1))).toBe(true);
    expect(isEqual(new Number(Number.NaN), new Number(Number.NaN))).toBe(true);
    expect(isEqual(new String('a'), new String('b'))).toBe(false);
    expect(isEqual(new Boolean(true), new Boolean(false))).toBe(false);
    expect(isEqual(Object(1n), Object(2n))).toBe(false);
    expect(isEqual(new Number(1), 1)).toBe(false);
    /* eslint-enable no-new-wrappers */
  });

  it('compare errors by name, message, cause and own keys', () => {
    expect(isEqual(new Error('a'), new Error('b'))).toBe(false);
    expect(isEqual(new Error('a'), new Error('a'))).toBe(true);
    expect(isEqual(new Error('a'), new TypeError('a'))).toBe(false);
    expect(isEqual(new Error('a', { cause: 1 }), new Error('a', { cause: 2 }))).toBe(false);
    expect(isEqual(Object.assign(new Error('a'), { code: 1 }), Object.assign(new Error('a'), { code: 2 }))).toBe(false);
  });

  it('treat invalid dates as equal', () => {
    expect(isEqual(new Date(Number.NaN), new Date(Number.NaN))).toBe(true);
    expect(isEqual(new Date(Number.NaN), new Date(0))).toBe(false);
  });

  it('ignore symbol keys', () => {
    const key = Symbol('key');

    expect(isEqual({ [key]: 1 }, { [key]: 2 })).toBe(true);
    expect(isEqual({ a: 1, [key]: 1 }, { a: 1 })).toBe(true);
  });

  it('compare set members deeply', () => {
    expect(isEqual(new Set([{ a: 1 }]), new Set([{ a: 1 }]))).toBe(true);
    expect(isEqual(new Set([{ a: 1 }]), new Set([{ a: 2 }]))).toBe(false);
    expect(isEqual(new Set([{ a: 1 }, { a: 1 }]), new Set([{ a: 1 }, { a: 2 }]))).toBe(false);

    const shared = { a: 1 };

    expect(isEqual(new Set([shared, { a: 2 }]), new Set([{ a: 2 }, shared]))).toBe(true);
    expect(isEqual(new Set([1, { a: 1 }]), new Set([{ a: 1 }, 2]))).toBe(false);
  });

  it('compare typed arrays, DataView and ArrayBuffer by contents', () => {
    expect(isEqual(new Uint8Array([1, 2]), new Uint8Array([1, 2]))).toBe(true);
    expect(isEqual(new Uint8Array([1, 2]), new Uint8Array([1, 3]))).toBe(false);
    expect(isEqual(new Uint8Array([1]), new Int8Array([1]))).toBe(false);
    expect(isEqual(new Float64Array([Number.NaN]), new Float64Array([Number.NaN]))).toBe(true);
    expect(isEqual(new Uint8Array([1, 2]).buffer, new Uint8Array([1, 2]).buffer)).toBe(true);
    expect(isEqual(new Uint8Array([1, 2]).buffer, new Uint8Array([1, 3]).buffer)).toBe(false);
    expect(isEqual(new DataView(new Uint8Array([0, 1, 2]).buffer, 1), new DataView(new Uint8Array([1, 2]).buffer))).toBe(true);
  });

  it('compare URLs by href and opaque objects by identity', () => {
    expect(isEqual(new URL('https://a.test/'), new URL('https://a.test/'))).toBe(true);
    expect(isEqual(new URL('https://a.test/'), new URL('https://b.test/'))).toBe(false);
    expect(isEqual(new WeakMap(), new WeakMap())).toBe(false);
    expect(isEqual(Promise.resolve(1), Promise.resolve(1))).toBe(false);

    const weak = new WeakSet();

    expect(isEqual(weak, weak)).toBe(true);
  });

  it('handle cycles through a set or map', () => {
    const a: any = { items: new Set() };
    a.items.add(a);
    const b: any = { items: new Set() };
    b.items.add(b);

    expect(isEqual(a, b)).toBe(true);

    const c: any = new Map();
    c.set('self', c);
    const d: any = new Map();
    d.set('self', d);

    expect(isEqual(c, d)).toBe(true);
  });

  it('treat 0 and -0 as equal', () => {
    expect(isEqual(0, -0)).toBe(true);
    expect(isEqual([0], [-0])).toBe(true);
  });
});
