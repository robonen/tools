import { describe, expect, it } from 'vitest';
import { runComposable } from '../../../../test/kit/composable';
import { useColorSwatchPicker, useColorSwatchPickerItem } from '../index';

describe('useColorSwatchPicker (logic)', () => {
  it('normalizes colors and tracks selected swatch', () => {
    const { result, stop } = runComposable(() => {
      const picker = useColorSwatchPicker({ defaultValue: '#3B82F6' });
      const itemA = useColorSwatchPickerItem({ picker, value: '#ef4444' });
      const itemB = useColorSwatchPickerItem({ picker, value: '#3b82f6' });
      return { picker, itemA, itemB };
    });

    expect(result.itemA.selected.value).toBe(false);
    expect(result.itemB.selected.value).toBe(true);
    result.picker.select('#ef4444');
    expect(result.itemA.selected.value).toBe(true);
    stop();
  });
});
