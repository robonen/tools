import { describe, expect, it, vi } from 'vitest';
import { runComposable } from '../../../../test/kit/composable';
import { useAutocomplete } from '../index';

describe('useAutocomplete (logic)', () => {
  it('filters suggestions and supports creating custom values', () => {
    const onCreate = vi.fn();
    const { result, stop } = runComposable(() =>
      useAutocomplete({
        options: ['Apple', 'Apricot', 'Banana'],
        creatable: true,
        onCreate,
      }));

    result.setValue('ap');
    expect(result.filteredOptions.value.map(o => o.value)).toEqual(['Apple', 'Apricot']);
    expect(result.canCreate.value).toBe(true);

    result.setValue('Avocado');
    expect(result.filteredOptions.value).toEqual([]);
    result.createCurrent();
    expect(onCreate).toHaveBeenCalledWith('Avocado');
    stop();
  });
});
