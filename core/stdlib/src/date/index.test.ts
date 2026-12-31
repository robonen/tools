import { describe, expect, it } from 'vitest';
import {
  addDays,
  addMonths,
  addYears,
  clampDate,
  endOfMonth,
  getDaysInMonth,
  isAfterDay,
  isBeforeDay,
  isSameDay,
  isSameMonth,
  parseIsoDate,
  startOfMonth,
  startOfWeek,
  toDateOnly,
  toIsoDate,
} from './index';

describe('date utilities', () => {
  it('parses and formats local ISO dates and rejects invalid calendar dates', () => {
    const d = parseIsoDate('2026-02-28');
    expect(d).not.toBeNull();
    expect(toIsoDate(d!)).toBe('2026-02-28');
    expect(parseIsoDate('2026-02-30')).toBeNull();
    expect(parseIsoDate('bad')).toBeNull();
  });

  it('performs calendar arithmetic with month-end clamping', () => {
    const jan31 = new Date(2026, 0, 31, 14, 30);
    expect(toIsoDate(toDateOnly(jan31))).toBe('2026-01-31');
    expect(toIsoDate(addDays(jan31, 2))).toBe('2026-02-02');
    expect(toIsoDate(addMonths(jan31, 1))).toBe('2026-02-28');
    expect(toIsoDate(addYears(new Date(2024, 1, 29), 1))).toBe('2025-02-28');
    expect(toIsoDate(startOfMonth(jan31))).toBe('2026-01-01');
    expect(toIsoDate(endOfMonth(jan31))).toBe('2026-01-31');
    expect(getDaysInMonth(new Date(2024, 1, 1))).toBe(29);
    expect(toIsoDate(startOfWeek(new Date(2026, 0, 7), 1))).toBe('2026-01-05');
  });

  it('compares and clamps dates by calendar day', () => {
    const a = new Date(2026, 4, 10, 23, 59);
    const b = new Date(2026, 4, 10, 0, 1);
    const c = new Date(2026, 4, 12);
    expect(isSameDay(a, b)).toBe(true);
    expect(isSameMonth(a, c)).toBe(true);
    expect(isBeforeDay(a, c)).toBe(true);
    expect(isAfterDay(c, a)).toBe(true);
    expect(toIsoDate(clampDate(new Date(2026, 4, 1), a, c))).toBe('2026-05-10');
    expect(toIsoDate(clampDate(new Date(2026, 4, 20), a, c))).toBe('2026-05-12');
  });
});
