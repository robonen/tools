import { toIsoDate } from '@robonen/stdlib';
import { describe, expect, it } from 'vitest';
import { runComposable } from '../../../../test/kit/composable';
import { useRangeCalendar } from '../index';

describe('useRangeCalendar (logic)', () => {
  it('selects normalized start/end ranges and prevents spanning unavailable dates', () => {
    const blocked = new Date(2026, 5, 13);
    const { result, stop } = runComposable(() =>
      useRangeCalendar({
        defaultPlaceholder: new Date(2026, 5, 1),
        isDateUnavailable: d => toIsoDate(d) === toIsoDate(blocked),
      }));

    result.selectDate(new Date(2026, 5, 15));
    expect(result.value.value.start ? toIsoDate(result.value.value.start) : null).toBe('2026-06-15');
    expect(result.value.value.end).toBeNull();

    // Selecting earlier date across blocked June 13 resets start instead of spanning blocked day
    result.selectDate(new Date(2026, 5, 10));
    expect(result.value.value.start ? toIsoDate(result.value.value.start) : null).toBe('2026-06-10');
    expect(result.value.value.end).toBeNull();

    // Contiguous valid range
    result.selectDate(new Date(2026, 5, 12));
    expect(result.value.value.start ? toIsoDate(result.value.value.start) : null).toBe('2026-06-10');
    expect(result.value.value.end ? toIsoDate(result.value.value.end) : null).toBe('2026-06-12');
    stop();
  });
});
