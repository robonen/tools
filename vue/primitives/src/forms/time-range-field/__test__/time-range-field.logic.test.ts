import { describe, expect, it } from 'vitest';
import { runComposable } from '../../../../test/kit/composable';
import { useTimeRangeField } from '../index';

describe('useTimeRangeField (logic)', () => {
  it('manages paired start/end times and flags inverted ranges as invalid', () => {
    const { result, stop } = runComposable(() =>
      useTimeRangeField({
        defaultValue: { start: { hour: 9, minute: 0 }, end: { hour: 17, minute: 30 } },
        hourCycle: 24,
      }));

    expect(result.formatted.value).toBe('09:00/17:30');
    expect(result.isInvalid.value).toBe(false);

    result.setValue('18:00/17:30');
    expect(result.isInvalid.value).toBe(true);
    stop();
  });
});
