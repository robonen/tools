import type { CalendarMonth } from '../index';
import { afterEach, describe, expect, it } from 'vitest';
import { defineComponent, h, nextTick } from 'vue';
import { axeViolations, mountFixture, unmountAll } from '../../../../test/kit';
import { nativeDateAdapter } from '../../../utilities/config-provider';
import {
  CalendarCell,
  CalendarCellTrigger,
  CalendarGrid,
  CalendarGridBody,
  CalendarGridHead,
  CalendarGridRow,
  CalendarHeadCell,
  CalendarHeader,
  CalendarHeading,
  CalendarNext,
  CalendarPrev,
  CalendarRoot,
} from '../index';

const fixedTodayAdapter = { ...nativeDateAdapter, now: () => new Date(2020, 0, 1) };

describe('Calendar (VDOM component API)', () => {
  afterEach(unmountAll);

  it('supports multi-month outsideVisibleView, disableDaysOutsideCurrentView, roving fallback skipping disabled days, time-carrying minValue, and non-button Prev/Next hosts', async () => {
    const Host = defineComponent({
      setup() {
        return () =>
          h('div', [
            // 1. 2-month view: June + July 2026
            h(
              CalendarRoot,
              {
                class: 'two-month-cal',
                defaultPlaceholder: new Date(2026, 5, 1),
                numberOfMonths: 2,
              },
              {
                default: ({ grid, weekDays }: { grid: CalendarMonth[]; weekDays: string[] }) => [
                  h(CalendarHeader, null, () => [
                    h(CalendarPrev, { as: 'a', href: '#prev' }, () => 'Previous'),
                    h(CalendarHeading),
                    h(CalendarNext, { as: 'a', href: '#next' }, () => 'Next'),
                  ]),
                  ...grid.map(m =>
                    h(CalendarGrid, { key: m.value.getTime(), month: m.value }, () => [
                      h(CalendarGridHead, null, () =>
                        h(CalendarGridRow, null, () =>
                          weekDays.map((wd, idx) => h(CalendarHeadCell, { key: idx, day: m.weeks[0]?.[idx] }, () => wd)))),
                      h(CalendarGridBody, null, () =>
                        m.weeks.map((week, wIdx) =>
                          h(CalendarGridRow, { key: wIdx }, () =>
                            week.map(day =>
                              h(CalendarCell, { key: day.getTime(), date: day }, () =>
                                h(CalendarCellTrigger, { day, month: m.value })))))),
                    ])),
                ],
              },
            ),
            // 2. disableDaysOutsideCurrentView + leading disabled days + minValue with time
            h(
              CalendarRoot,
              {
                class: 'restricted-cal',
                defaultPlaceholder: new Date(2026, 5, 1),
                disableDaysOutsideCurrentView: true,
                minValue: new Date(2026, 5, 10, 14, 30),
                isDateDisabled: (d: Date) => d.getMonth() === 5 && d.getDate() < 10,
                dateAdapter: fixedTodayAdapter,
              },
              {
                default: ({ grid }: { grid: CalendarMonth[] }) =>
                  grid.map(m =>
                    h(CalendarGrid, { key: m.value.getTime(), month: m.value }, () =>
                      h(CalendarGridBody, null, () =>
                        m.weeks.map((week, wIdx) =>
                          h(CalendarGridRow, { key: wIdx }, () =>
                            week.map(day =>
                              h(CalendarCell, { key: day.getTime(), date: day }, () =>
                                h(CalendarCellTrigger, { day, month: m.value })))))))),
              },
            ),
          ]);
      },
    });

    const { el } = await mountFixture(Host);
    await nextTick();

    const twoMonth = el.querySelector<HTMLElement>('.two-month-cal')!;
    // Non-button Prev/Next omit type="button"
    const prevLink = twoMonth.querySelector<HTMLElement>('[data-primitives-calendar-prev]')!;
    expect(prevLink.tagName).toBe('A');
    expect(prevLink.hasAttribute('type')).toBe(false);

    // HeadCell with `day` prop formats full localized weekday aria-label
    expect(twoMonth.querySelector('[data-primitives-calendar-head-cell]')?.getAttribute('aria-label')).toBe('Sunday');

    // July 1 padding cell inside June's grid is outside-view, NOT outside-visible-view (July is visible!)
    const julyFirstPadding = twoMonth.querySelectorAll('[data-value="2026-07-01"][data-outside-view]');
    expect(julyFirstPadding.length).toBeGreaterThan(0);
    for (const node of julyFirstPadding)
      expect(node.hasAttribute('data-outside-visible-view')).toBe(false);

    // Intra-month ArrowRight in June does NOT shift the 2-month window
    const june15 = twoMonth.querySelector<HTMLElement>('[data-value="2026-06-15"]:not([data-outside-view])')!;
    june15.focus();
    june15.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }));
    await nextTick();
    expect(document.activeElement?.getAttribute('data-value')).toBe('2026-06-16');
    expect(twoMonth.querySelectorAll('[data-value="2026-07-15"]:not([data-outside-view])')).toHaveLength(1);

    // Restricted calendar: outside-view days disabled, initial roving tabstop lands on June 10,
    // and ArrowLeft from June 11 lands on June 10 despite minValue having 14:30 time
    const restricted = el.querySelector<HTMLElement>('.restricted-cal')!;
    for (const outside of restricted.querySelectorAll('[data-primitives-calendar-cell-trigger][data-outside-view]'))
      expect(outside.hasAttribute('data-disabled')).toBe(true);

    const focusable = restricted.querySelectorAll('[data-primitives-calendar-cell-trigger][tabindex="0"]');
    expect(focusable).toHaveLength(1);
    expect(focusable[0]!.getAttribute('data-value')).toBe('2026-06-10');

    const june11 = restricted.querySelector<HTMLElement>('[data-value="2026-06-11"]:not([data-outside-view])')!;
    june11.focus();
    june11.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true, cancelable: true }));
    await nextTick();
    expect(document.activeElement?.getAttribute('data-value')).toBe('2026-06-10');

    expect(await axeViolations(el)).toEqual([]);
  });
});
