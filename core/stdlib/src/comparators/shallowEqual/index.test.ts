import { describe, expect, it } from 'vitest';
import { shallowEqualArray, shallowEqualMap, shallowEqualRecord, shallowEqualSet } from './index';

describe('shallowEqual*', () => {
  it('shallowEqualArray compares elements with Object.is or custom eq', () => {
    expect(shallowEqualArray(undefined, [])).toBe(false);
    expect(shallowEqualArray([1, Number.NaN], [1, Number.NaN])).toBe(true);
    expect(shallowEqualArray([1, 2], [1, 3])).toBe(false);
    expect(shallowEqualArray([1, 2], [1, 2, 3])).toBe(false);
    expect(shallowEqualArray([{ id: 1 }], [{ id: 1 }], (a, b) => a.id === b.id)).toBe(true);
  });

  it('shallowEqualRecord checks own keys only and supports nested eq', () => {
    expect(shallowEqualRecord(undefined, {})).toBe(false);
    expect(shallowEqualRecord({ a: 1, b: 2 }, { b: 2, a: 1 })).toBe(true);
    expect(shallowEqualRecord({ a: 1 }, { a: 2 })).toBe(false);
    // Inherited prototype property must NOT false-match own property `toString: undefined`
    expect(shallowEqualRecord({ toString: undefined }, {})).toBe(false);
    expect(
      shallowEqualRecord(
        { email: ['required'], name: ['short'] },
        { email: ['required'], name: ['short'] },
        shallowEqualArray,
      ),
    ).toBe(true);
  });

  it('shallowEqualSet compares membership regardless of insertion order', () => {
    expect(shallowEqualSet(undefined, new Set())).toBe(false);
    expect(shallowEqualSet(new Set([1, 2]), new Set([2, 1]))).toBe(true);
    expect(shallowEqualSet(new Set([1, 2]), new Set([1, 3]))).toBe(false);
  });

  it('shallowEqualMap checks key presence and values', () => {
    expect(shallowEqualMap(undefined, new Map())).toBe(false);
    expect(shallowEqualMap(new Map([['a', 1]]), new Map([['a', 1]]))).toBe(true);
    expect(shallowEqualMap(new Map([['a', undefined]]), new Map([['b', undefined]]))).toBe(false);
    expect(
      shallowEqualMap(
        new Map([['a', [1, 2]]]),
        new Map([['a', [1, 2]]]),
        shallowEqualArray,
      ),
    ).toBe(true);
  });
});
