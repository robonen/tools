import { describe, expect, it } from 'vitest';
import { findTypeaheadMatch } from '.';

const fruits = ['Apple', 'Banana', 'Avocado', 'Blueberry', 'apricot'];

describe(findTypeaheadMatch, () => {
  it('finds the first prefix match, ignoring case', () => {
    expect(findTypeaheadMatch(fruits, 'b')).toBe('Banana');
    expect(findTypeaheadMatch(fruits, 'AV')).toBe('Avocado');
  });

  it('searches forward from the current item and wraps around', () => {
    expect(findTypeaheadMatch(fruits, 'a', 'Avocado')).toBe('apricot');
    expect(findTypeaheadMatch(fruits, 'a', 'apricot')).toBe('Apple');
  });

  it('cycles through matches when the same character repeats', () => {
    expect(findTypeaheadMatch(fruits, 'aa', 'Apple')).toBe('Avocado');
    expect(findTypeaheadMatch(fruits, 'aaa', 'Avocado')).toBe('apricot');
  });

  it('stays on the current item while a longer search still matches it', () => {
    expect(findTypeaheadMatch(fruits, 'ap', 'Apple')).toBeUndefined();
    expect(findTypeaheadMatch(fruits, 'apr', 'Apple')).toBe('apricot');
  });

  it('returns undefined when nothing else matches', () => {
    expect(findTypeaheadMatch(fruits, 'z')).toBeUndefined();
    expect(findTypeaheadMatch(['Only'], 'o', 'Only')).toBeUndefined();
    expect(findTypeaheadMatch([], 'a')).toBeUndefined();
    expect(findTypeaheadMatch(fruits, '')).toBeUndefined();
  });

  it('starts from the top when the current item is not in the list', () => {
    expect(findTypeaheadMatch(fruits, 'b', 'Cherry')).toBe('Banana');
  });

  it('matches arbitrary items through getText', () => {
    const items = [{ label: 'One' }, { label: 'Two' }, { label: 'Three' }];
    expect(findTypeaheadMatch(items, 't', items[1], item => item.label)).toBe(items[2]);
  });

  it('treats a repeated astral character as one character', () => {
    expect(findTypeaheadMatch(['😀 a', '😀 b', 'c'], '😀😀', '😀 a')).toBe('😀 b');
  });
});
