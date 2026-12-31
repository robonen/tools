import { describe, expect, it } from 'vitest';
import { runComposable } from '../../../../test/kit/composable';
import { useDateRangePicker } from '../index';

describe('useDateRangePicker (logic)', () => {
  it('synchronizes field, range calendar, and popup open state', () => {
    const { result, stop } = runComposable(() =>
      useDateRangePicker({
        defaultOpen: true,
        defaultValue: { start: new Date(2026, 6, 4), end: new Date(2026, 6, 11) },
      }));

    expect(result.open.value).toBe(true);
    expect(result.formatted.value).toBe('2026-07-04/2026-07-11');

    result.calendar.selectDate(new Date(2026, 6, 15));
    expect(result.open.value).toBe(true);
    result.calendar.selectDate(new Date(2026, 6, 20));
    expect(result.formatted.value).toBe('2026-07-15/2026-07-20');
    expect(result.open.value).toBe(false);
    stop();
  });
});
