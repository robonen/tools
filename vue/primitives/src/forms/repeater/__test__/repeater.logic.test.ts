import { describe, expect, it } from 'vitest';
import { runComposable } from '../../../../test/kit/composable';
import { useRepeater } from '../index';

describe('useRepeater (logic)', () => {
  it('adds, removes, reorders with stable keys and enforces min/max bounds', () => {
    const { result, stop } = runComposable(() =>
      useRepeater({
        defaultValue: ['a', 'b'],
        createItem: () => 'new',
        min: 1,
        max: 3,
      }));

    const initialKeys = result.items.value.map(i => i.key);
    expect(result.add('c')).toBe(true);
    expect(result.add('d')).toBe(false); // max=3
    expect(result.values.value).toEqual(['a', 'b', 'c']);

    result.move(0, 2);
    expect(result.values.value).toEqual(['b', 'c', 'a']);
    expect(result.items.value[2]!.key).toBe(initialKeys[0]);

    expect(result.remove(0)).toBe(true);
    expect(result.remove(0)).toBe(true);
    expect(result.remove(0)).toBe(false); // min=1
    stop();
  });
});
