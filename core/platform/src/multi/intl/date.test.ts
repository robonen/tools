import { describe, expect, it } from 'vitest';
import {
  formatIntlDate,
  formatIntlDateParts,
  formatIntlNumber,
  getLocaleDayPeriodLabels,
  getLocaleHourCycle,
  getLocaleWeekStartsOn,
  getLocaleWeekdayLabels,
} from './date';

describe('multi/intl/date', () => {
  it('resolves locale week start day and falls back gracefully', () => {
    expect([0, 1, 2, 3, 4, 5, 6]).toContain(getLocaleWeekStartsOn('en-US'));
    expect([0, 1, 2, 3, 4, 5, 6]).toContain(getLocaleWeekStartsOn('de-DE'));
    expect(getLocaleWeekStartsOn('not-a-valid-locale-tag---')).toBe(0);
  });

  it('formats dates, parts, and numbers with cached Intl formatters', () => {
    const d = new Date(2026, 0, 15);
    const opts: Intl.DateTimeFormatOptions = { year: 'numeric', month: 'long' };
    expect(formatIntlDate(d, opts, 'en-US')).toContain('2026');
    expect(formatIntlDate(d, opts, 'en-US')).toContain('January');
    const parts = formatIntlDateParts(d, { year: 'numeric', month: '2-digit', day: '2-digit' }, 'en-US');
    expect(parts.some(p => p.type === 'year')).toBe(true);
    expect(formatIntlNumber(15, 'en-US')).toBe('15');
  });

  it('detects cached hour cycle, day period labels, and weekday labels', () => {
    expect(getLocaleHourCycle('en-US')).toBe(12);
    expect(getLocaleHourCycle('de-DE')).toBe(24);
    const periods = getLocaleDayPeriodLabels('en-US');
    expect(periods.am.length).toBeGreaterThan(0);
    expect(periods.pm.length).toBeGreaterThan(0);
    const weekdays = getLocaleWeekdayLabels(1, 'en-US', 'short');
    expect(weekdays).toHaveLength(7);
  });
});
