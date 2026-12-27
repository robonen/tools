import { describe, expect, it } from 'vitest';
import { nextTick, shallowRef } from 'vue';
import { runComposable } from '../../../../test/kit/composable';
import { provideAppConfig } from '../../../utilities/config-provider';
import {
  addMonths,
  createMonths,
  findFirstFocusableDate,
  getLocaleWeekStartsOn,
  getWeeks,
  isDateUnavailable,
  isSameDay,
  parseIsoDate,
  startOfWeek,
  toIsoDate,
  useCalendar,
} from '../index';

describe('calendar date math & useCalendar (logic)', () => {
  it('computes 6x7 grids, fixedWeeks trimming, addMonths clamping, ISO dates, locale weekStartsOn, and firstFocusableDate', () => {
    const weeks = getWeeks(new Date(2024, 0, 15), 0);
    expect(weeks).toHaveLength(6);
    for (const row of weeks)
      expect(row).toHaveLength(7);

    // February 2026 starts on Sunday and has 28 days — exactly 4 weeks when fixedWeeks is false.
    const feb = new Date(2026, 1, 10);
    expect(createMonths({ date: feb, numberOfMonths: 1, weekStartsOn: 0 })[0]!.weeks).toHaveLength(6);
    const trimmed = createMonths({ date: feb, numberOfMonths: 1, weekStartsOn: 0, fixedWeeks: false })[0]!.weeks;
    expect(trimmed).toHaveLength(4);
    expect(toIsoDate(trimmed[0]![0]!)).toBe('2026-02-01');
    expect(toIsoDate(trimmed[3]![6]!)).toBe('2026-02-28');

    // August 2026 spans 6 weeks naturally.
    expect(createMonths({ date: new Date(2026, 7, 1), numberOfMonths: 1, weekStartsOn: 0, fixedWeeks: false })[0]!.weeks)
      .toHaveLength(6);

    const wed = new Date(2024, 0, 10);
    expect(startOfWeek(wed, 0).getDay()).toBe(0);
    expect(startOfWeek(wed, 1).getDay()).toBe(1);

    const clampedFeb = addMonths(new Date(2023, 0, 31), 1);
    expect(clampedFeb.getMonth()).toBe(1);
    expect(clampedFeb.getDate()).toBe(28);

    expect(isSameDay(new Date(2024, 5, 1, 1, 2), new Date(2024, 5, 1, 23, 59))).toBe(true);
    expect(toIsoDate(new Date(2026, 5, 15, 23, 59, 59))).toBe('2026-06-15');
    expect(parseIsoDate('2026-06-15')?.getDate()).toBe(15);
    expect(parseIsoDate('2026-02-31')).toBeNull();

    const min = new Date(2024, 0, 5);
    const max = new Date(2024, 0, 25);
    expect(isDateUnavailable(new Date(2024, 0, 1), undefined, min, max)).toBe(true);
    expect(isDateUnavailable(new Date(2024, 0, 31), undefined, min, max)).toBe(true);
    expect(isDateUnavailable(new Date(2024, 0, 10), d => d.getDate() === 10)).toBe(true);

    expect(getLocaleWeekStartsOn('en-US')).toBe(0);
    expect(getLocaleWeekStartsOn('fr-FR')).toBe(1);
    expect(getLocaleWeekStartsOn('de-DE')).toBe(1);

    const months = [{ value: new Date(2026, 5, 1), weeks: [] }];
    expect(toIsoDate(findFirstFocusableDate(months, d => d.getDate() < 5, () => false)!)).toBe('2026-06-05');
    expect(findFirstFocusableDate(months, () => true, () => false)).toBeUndefined();
  });

  it('handles single & multiple selection, deselect-on-reclick, preventDeselect, external clear, cancel(), and ConfigProvider inheritance', async () => {
    const controlled = shallowRef<Date | undefined>(new Date(2026, 5, 15));
    const prevent = shallowRef(false);
    let blockChanges = false;

    const { result: single, stop: stopSingle } = runComposable(
      () =>
        useCalendar({
          modelValue: controlled,
          defaultPlaceholder: new Date(2026, 5, 1),
          preventDeselect: prevent,
          minValue: new Date(2026, 5, 1),
          maxValue: new Date(2026, 6, 31),
          onBeforeChange: (_val, details) => {
            if (blockChanges)
              details.cancel();
          },
          onChange: (val) => {
            controlled.value = val as Date | undefined;
          },
        }),
      [{ install: app => provideAppConfig(app, { locale: 'fr-FR', dir: 'rtl' }) }],
    );

    // Inherits locale and dir from ConfigProvider -> fr-FR starts week on Monday (1)
    expect(single.locale.value).toBe('fr-FR');
    expect(single.dir.value).toBe('rtl');
    expect(single.weekStartsOn.value).toBe(1);
    expect(single.isPrevButtonDisabled()).toBe(true);
    expect(single.isNextButtonDisabled()).toBe(false);

    // Re-selecting clears when preventDeselect is false
    single.setDate(new Date(2026, 5, 15));
    expect(single.modelValue.value).toBeUndefined();

    // Selecting sets date; preventDeselect blocks clearing
    prevent.value = true;
    single.setDate(new Date(2026, 5, 20));
    expect(toIsoDate(single.modelValue.value as Date)).toBe('2026-06-20');
    single.setDate(new Date(2026, 5, 20));
    expect(toIsoDate(single.modelValue.value as Date)).toBe('2026-06-20');

    // cancel() in onBeforeChange vetoes selection
    blockChanges = true;
    single.setDate(new Date(2026, 5, 22));
    expect(toIsoDate(single.modelValue.value as Date)).toBe('2026-06-20');
    blockChanges = false;

    // External controlled clear (`controlled.value = undefined`) syncs internal state
    controlled.value = undefined;
    await nextTick();
    expect(single.modelValue.value).toBeUndefined();

    // Page navigation
    single.nextPage();
    expect(single.placeholder.value.getMonth()).toBe(6);
    expect(single.isNextButtonDisabled()).toBe(true);

    stopSingle();

    // Multiple mode
    const { result: multi, stop: stopMulti } = runComposable(() =>
      useCalendar({
        multiple: true,
        defaultPlaceholder: new Date(2026, 5, 1),
      }));

    multi.setDate(new Date(2026, 5, 10));
    multi.setDate(new Date(2026, 5, 20));
    expect((multi.modelValue.value as Date[]).map(toIsoDate)).toEqual(['2026-06-10', '2026-06-20']);

    multi.setDate(new Date(2026, 5, 10));
    expect((multi.modelValue.value as Date[]).map(toIsoDate)).toEqual(['2026-06-20']);

    stopMulti();
  });
});
