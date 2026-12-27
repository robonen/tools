import { describe, expect, it } from 'vitest';
import { shallowRef } from 'vue';
import { runComposable } from '../../../../test/kit/composable';
import { nativeDateAdapter, provideAppConfig } from '../../../utilities/config-provider';
import {
  applySegmentKeydown,
  createSegmentContents,
  initializeSegmentValues,
  isSegmentValuesComplete,
  parseLocalizedDate,
  segmentValuesToDate,
  syncSegmentValues,
  useDatePicker,
  useDatePickerField,
} from '../index';

const NUMERIC: Intl.DateTimeFormatOptions = { year: 'numeric', month: '2-digit', day: '2-digit' };

describe('parseLocalizedDate & dateField pure utilities', () => {
  it('parses dates following locale part order, two-digit years, and rejects impossible dates', () => {
    const ymd = (d: Date | null) => (d ? [d.getFullYear(), d.getMonth() + 1, d.getDate()] : null);

    expect(ymd(parseLocalizedDate('05.06.2023', 'ru', NUMERIC, nativeDateAdapter))).toEqual([2023, 6, 5]);
    expect(ymd(parseLocalizedDate('06/05/2023', 'en-US', NUMERIC, nativeDateAdapter))).toEqual([2023, 6, 5]);
    expect(ymd(parseLocalizedDate('2023-06-05', 'sv-SE', NUMERIC, nativeDateAdapter))).toEqual([2023, 6, 5]);
    expect(ymd(parseLocalizedDate('5.6.23', 'de-DE', NUMERIC, nativeDateAdapter))).toEqual([2023, 6, 5]);
    expect(ymd(parseLocalizedDate('5.6.85', 'de-DE', NUMERIC, nativeDateAdapter))).toEqual([1985, 6, 5]);
    expect(parseLocalizedDate('31.02.2023', 'ru', NUMERIC, nativeDateAdapter)).toBeNull();
    expect(parseLocalizedDate('05.13.2023', 'ru', NUMERIC, nativeDateAdapter)).toBeNull();
    expect(parseLocalizedDate('tomorrow', 'en', NUMERIC, nativeDateAdapter)).toBeNull();
  });

  it('builds segment contents, honors step increments, and converts complete segments to Date', () => {
    const init = initializeSegmentValues('minute');
    expect(isSegmentValuesComplete(init, 'minute')).toBe(false);

    const seeded = syncSegmentValues(nativeDateAdapter, new Date(2026, 5, 15, 9, 15), 'minute');
    expect(isSegmentValuesComplete(seeded, 'minute')).toBe(true);

    const contents = createSegmentContents(seeded, new Date(2026, 5, 1), 'minute', 12, 'en-US');
    expect(contents.some(c => c.part === 'dayPeriod' && c.value === 'AM')).toBe(true);

    // Step increment by 15 minutes
    const stepped = applySegmentKeydown(
      { key: 'ArrowUp' } as KeyboardEvent,
      {
        adapter: nativeDateAdapter,
        part: 'minute',
        values: seeded,
        placeholder: new Date(2026, 5, 1),
        granularity: 'minute',
        hourCycle: 24,
        step: { minute: 15 },
        locale: 'en-US',
        state: { hasLeftFocus: true, lastKeyZero: false },
        focusNext: () => {},
      },
    );
    expect(stepped).toEqual({ part: 'minute', value: 30 });

    const roundTrip = segmentValuesToDate(
      nativeDateAdapter,
      { ...seeded, minute: 30 },
      'minute',
    );
    expect(roundTrip.getHours()).toBe(9);
    expect(roundTrip.getMinutes()).toBe(30);
  });
});

describe('useDatePicker headless logic', () => {
  it('manages open, commitDate, preventDeselect, closeOnSelect, external undefined clear, and onBeforeChange cancel', () => {
    const reasons: string[] = [];
    const controlled = shallowRef<Date | undefined>(new Date(2026, 5, 10));
    let blockNext = false;

    const { result, stop } = runComposable(() => useDatePicker({
      modelValue: controlled,
      defaultOpen: true,
      closeOnSelect: true,
      onBeforeChange: (_val, details) => {
        if (blockNext)
          details.cancel();
      },
      onChange: (val, details) => {
        reasons.push(details.reason);
        controlled.value = val;
      },
    }));

    expect(result.open.value).toBe(true);
    expect(result.hiddenValue.value).toBe('2026-06-10');

    // Selecting a new date closes the popover when closeOnSelect is true
    result.commitDate(new Date(2026, 5, 18), { source: 'user', reason: 'select' });
    expect(result.hiddenValue.value).toBe('2026-06-18');
    expect(result.open.value).toBe(false);
    expect(reasons.at(-1)).toBe('select');

    // Re-selecting the same date deselects when preventDeselect is false
    result.commitDate(new Date(2026, 5, 18), { source: 'user', reason: 'select' });
    expect(result.modelValue.value).toBeUndefined();
    expect(reasons.at(-1)).toBe('deselect');

    // Cancel via onBeforeChange
    blockNext = true;
    result.commitDate(new Date(2026, 5, 22), { source: 'user', reason: 'select' });
    expect(result.modelValue.value).toBeUndefined();
    blockNext = false;

    // External controlled clear (Date -> undefined)
    result.commitDate(new Date(2026, 5, 22), { source: 'user', reason: 'select' });
    expect(result.hiddenValue.value).toBe('2026-06-22');
    controlled.value = undefined;
    expect(result.modelValue.value).toBeUndefined();

    stop();
  });

  it('inherits locale/dir from ConfigProvider and preserves time-of-day across calendar day picks', () => {
    const { result, stop } = runComposable(
      () => {
        const picker = useDatePicker({
          defaultValue: new Date(2026, 5, 10, 14, 45),
          granularity: 'minute',
          hourCycle: 24,
          name: 'meeting',
          required: true,
        });
        const field = useDatePickerField({ picker, label: 'Meeting' });
        return { picker, field };
      },
      [{ install: app => provideAppConfig(app, { locale: 'fr-FR', dir: 'rtl' }) }],
    );

    expect(result.picker.locale.value).toBe('fr-FR');
    expect(result.picker.dir.value).toBe('rtl');
    expect(result.picker.hasValidationInput.value).toBe(true);
    expect(result.picker.parts.validationInput.value.type).toBe('datetime-local');

    // Picking a calendar day keeps 14:45 intact
    result.picker.commitDate(new Date(2026, 5, 25, 0, 0), { source: 'user', reason: 'select', keepTime: true });
    expect(result.picker.modelValue.value?.getDate()).toBe(25);
    expect(result.picker.modelValue.value?.getHours()).toBe(14);
    expect(result.picker.modelValue.value?.getMinutes()).toBe(45);
    expect(result.field.segmentValues.value.hour).toBe(14);
    expect(result.field.segmentValues.value.minute).toBe(45);

    stop();
  });
});
