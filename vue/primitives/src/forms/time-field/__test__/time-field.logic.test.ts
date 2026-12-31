import { describe, expect, it, vi } from 'vitest';
import { runComposable } from '../../../../test/kit/composable';
import {
  formatIsoTime,
  parseIsoTime,
  useTimeField,
  useTimeFieldSegment,
} from '../index';

describe('time helpers', () => {
  it('formats and parses ISO times cleanly', () => {
    expect(formatIsoTime({ hour: 9, minute: 5 }, 'minute')).toBe('09:05');
    expect(formatIsoTime({ hour: 14, minute: 30, second: 7 }, 'second')).toBe('14:30:07');
    expect(parseIsoTime('14:30')).toEqual({ hour: 14, minute: 30 });
    expect(parseIsoTime('08:05:09')).toEqual({ hour: 8, minute: 5, second: 9 });
    expect(parseIsoTime('25:00')).toBeNull();
  });
});

describe('useTimeField (logic)', () => {
  it('steps segments, wraps bounds, validates min/max, and honors onBeforeChange cancel()', () => {
    const cancelNext = { current: false };
    const onChange = vi.fn();

    const { result, stop } = runComposable(() => {
      const field = useTimeField({
        defaultValue: { hour: 23, minute: 59 },
        hourCycle: 24,
        locale: 'en-GB',
        minValue: { hour: 8, minute: 0 },
        maxValue: { hour: 18, minute: 0 },
        onBeforeChange: (_v, details) => {
          if (cancelNext.current)
            details.cancel();
        },
        onChange,
      });
      const hourSeg = useTimeFieldSegment({ field, part: 'hour' });
      const minSeg = useTimeFieldSegment({ field, part: 'minute' });
      return { field, hourSeg, minSeg };
    });

    expect(result.field.formatted.value).toBe('23:59');
    expect(result.field.isInvalid.value).toBe(true);
    expect(result.hourSeg.parts.segment.value['aria-valuenow']).toBe(23);

    result.field.stepSegment('hour', 1);
    expect(result.field.value.value).toEqual({ hour: 0, minute: 59 });

    result.field.setValue('12:30');
    expect(result.field.value.value).toEqual({ hour: 12, minute: 30 });
    expect(result.field.isInvalid.value).toBe(false);
    expect(onChange).toHaveBeenCalled();

    cancelNext.current = true;
    result.field.setValue('15:00');
    expect(result.field.value.value).toEqual({ hour: 12, minute: 30 });

    cancelNext.current = false;
    result.field.clear();
    expect(result.field.value.value).toBeNull();
    expect(result.field.formatted.value).toBe('');

    stop();
  });

  it('supports 12-hour clock with dayPeriod toggling', () => {
    const { result, stop } = runComposable(() =>
      useTimeField({
        defaultValue: { hour: 9, minute: 15 },
        hourCycle: 12,
        locale: 'en-US',
      }));

    expect(result.segments.value.some(s => s.part === 'dayPeriod')).toBe(true);
    result.stepSegment('dayPeriod', 1);
    expect(result.value.value).toEqual({ hour: 21, minute: 15 });
    result.stepSegment('dayPeriod', 1);
    expect(result.value.value).toEqual({ hour: 9, minute: 15 });
    stop();
  });
});
