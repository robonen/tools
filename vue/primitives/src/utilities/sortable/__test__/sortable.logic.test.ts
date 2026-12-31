import { describe, expect, it } from 'vitest';
import { runComposable } from '../../../../test/kit/composable';
import { useSortable } from '../index';

describe('useSortable (logic)', () => {
  it('grabs, reorders, drops, and cancels restoring the prior order', () => {
    const { result, stop } = runComposable(() =>
      useSortable({ defaultValue: ['first', 'second', 'third'] }));

    result.grab(0);
    expect(result.activeIndex.value).toBe(0);

    result.reorder(0, 2);
    expect(result.items.value).toEqual(['second', 'third', 'first']);
    expect(result.activeIndex.value).toBe(2);

    result.cancel();
    expect(result.items.value).toEqual(['first', 'second', 'third']);
    expect(result.activeIndex.value).toBeNull();

    result.grab(1);
    result.reorder(1, 0);
    result.drop();
    expect(result.items.value).toEqual(['second', 'first', 'third']);
    stop();
  });
});
