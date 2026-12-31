import { describe, expect, it, vi } from 'vitest';
import { runComposable } from '../../../../test/kit/composable';
import { useTagGroup } from '../index';

describe('useTagGroup (logic)', () => {
  it('toggles single/multiple selection and triggers onRemove', () => {
    const onRemove = vi.fn();
    const { result, stop } = runComposable(() =>
      useTagGroup({ selectionMode: 'multiple', defaultValue: ['a'], onRemove }));

    result.toggleSelection('b');
    expect(result.selectedKeys.value).toEqual(['a', 'b']);

    result.removeTag('a');
    expect(result.selectedKeys.value).toEqual(['b']);
    expect(onRemove).toHaveBeenCalledWith('a');
    stop();
  });
});
