import { describe, expect, it, vi } from 'vitest';
import { runComposable } from '../../../../test/kit/composable';
import { useDateField, useDateFieldSegment } from '../index';

describe('useDateField (logic)', () => {
  it('formats, steps, validates min/max, and honors onBeforeChange cancel()', () => {
    const cancelNext = { current: false };
    const onChange = vi.fn();
    const { result, stop } = runComposable(() => {
      const field = useDateField({
        defaultValue: new Date(2026, 1, 28),
        minValue: new Date(2026, 0, 1),
        maxValue: new Date(2026, 11, 31),
        locale: 'en-US',
        onBeforeChange: (_v, details) => {
          if (cancelNext.current)
            details.cancel();
        },
        onChange,
      });
      const daySeg = useDateFieldSegment({ field, part: 'day' });
      return { field, daySeg };
    });

    expect(result.field.formatted.value).toBe('2026-02-28');
    expect(result.field.isInvalid.value).toBe(false);
    expect(result.daySeg.parts.segment.value['aria-valuemax']).toBe(28);

    result.field.stepSegment('day', 1);
    expect(result.field.formatted.value).toBe('2026-02-01');
    expect(onChange).toHaveBeenCalledTimes(1);

    result.field.setValue('2025-12-31');
    expect(result.field.isInvalid.value).toBe(true);

    cancelNext.current = true;
    result.field.setValue('2026-06-15');
    expect(result.field.formatted.value).toBe('2025-12-31');

    stop();
  });
});
