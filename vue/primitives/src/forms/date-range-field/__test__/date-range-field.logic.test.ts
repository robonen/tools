import { describe, expect, it } from 'vitest';
import { runComposable } from '../../../../test/kit/composable';
import { useDateRangeField } from '../index';

describe('useDateRangeField (logic)', () => {
  it('manages paired start/end dates and flags inverted ranges as invalid', () => {
    const { result, stop } = runComposable(() =>
      useDateRangeField({
        defaultValue: { start: new Date(2026, 6, 10), end: new Date(2026, 6, 18) },
      }));

    expect(result.formatted.value).toBe('2026-07-10/2026-07-18');
    expect(result.isInvalid.value).toBe(false);

    result.setValue('2026-07-20/2026-07-10');
    expect(result.isInvalid.value).toBe(true);
    stop();
  });
});
