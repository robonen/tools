import { describe, expect, it } from 'vitest';
import { runComposable } from '../../../../test/kit/composable';
import { useColorPicker } from '../index';

describe('useColorPicker (logic)', () => {
  it('syncs hex/HSVA color updates and open state', () => {
    const { result, stop } = runComposable(() =>
      useColorPicker({ defaultValue: '#ff0000' }));

    expect(result.value.value).toBe('#ff0000');
    expect(result.hsva.value.h).toBe(0);
    result.setOpen(true);
    expect(result.open.value).toBe(true);
    result.setColor({ h: 120, s: 1, v: 1, a: 1 });
    expect(result.value.value).toBe('#00ff00');
    stop();
  });
});
