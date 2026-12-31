import { describe, expect, it, vi } from 'vitest';
import { weakMemoizePair } from './index';

describe(weakMemoizePair, () => {
  it('returns the same reference for identical pairs and distinguishes argument order', () => {
    const combine = vi.fn((a: () => void, b: () => void) => () => {
      a();
      b();
    });
    const memo = weakMemoizePair(combine);

    const f1 = () => {};
    const f2 = () => {};

    const first = memo(f1, f2);
    const second = memo(f1, f2);
    const reversed = memo(f2, f1);

    expect(first).toBe(second);
    expect(reversed).not.toBe(first);
    expect(combine).toHaveBeenCalledTimes(2);
  });
});
