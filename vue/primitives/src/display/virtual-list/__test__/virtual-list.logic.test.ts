import { describe, expect, it } from 'vitest';
import { runComposable } from '../../../../test/kit/composable';
import { useVirtualList } from '../index';

describe('useVirtualList (logic)', () => {
  it('mounts only a small window out of 20,000 items with accurate ARIA positions', () => {
    const data = Array.from({ length: 20000 }, (_, i) => ({ id: i, text: `Row ${i}` }));
    const { result, stop } = runComposable(() =>
      useVirtualList({
        items: data,
        estimateSize: 40,
        overscan: 3,
        getItemKey: item => item.id,
      }));

    expect(result.totalCount.value).toBe(20000);
    expect(result.totalSize.value).toBe(800000);
    expect(result.items.value.length).toBeGreaterThan(0);
    expect(result.items.value.length).toBeLessThan(30);
    expect(result.items.value[0]!.props['aria-setsize']).toBe(20000);
    expect(result.items.value[0]!.props['aria-posinset']).toBe(1);
    stop();
  });
});
