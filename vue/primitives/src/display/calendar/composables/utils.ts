import type { WeekDay } from '@robonen/stdlib';
import { formatIntlDate, formatIntlNumber, getLocaleWeekStartsOn, getLocaleWeekdayLabels } from '@robonen/platform/multi';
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
} from '@robonen/stdlib';

export {
  addDays,
  addMonths,
  addYears,
  clampDate as clamp,
  endOfMonth,
  getDaysInMonth,
  getLocaleWeekStartsOn,
  isAfterDay as isAfter,
  isBeforeDay as isBefore,
  isSameDay,
  isSameMonth,
  parseIsoDate,
  startOfMonth,
  startOfWeek,
  toDateOnly,
  toIsoDate,
};

export type WeekDayFormat = 'narrow' | 'short' | 'long';

export interface DateRange {
  start?: Date;
  end?: Date;
}

export interface CalendarMonth<TDate = Date> {
  /** First day of this month (date-only). */
  value: TDate;
  /** N×7 grid of dates including leading/trailing adjacent-month days. */
  weeks: TDate[][];
}

export interface CreateMonthsOptions<TDate = Date> {
  date: TDate;
  numberOfMonths: number;
  weekStartsOn: WeekDay;
  /** Always render 6 weeks per month. @default true */
  fixedWeeks?: boolean;
}

/**
 * Returns a 6×7 matrix of dates for the month containing `month`,
 * padded with leading/trailing days from adjacent months.
 */
export function getWeeks(month: Date, weekStartsOn: WeekDay = 0): Date[][] {
  const first = startOfMonth(month);
  const gridStart = startOfWeek(first, weekStartsOn);
  const weeks: Date[][] = [];
  for (let w = 0; w < 6; w++) {
    const row: Date[] = [];
    for (let i = 0; i < 7; i++)
      row.push(addDays(gridStart, w * 7 + i));
    weeks.push(row);
  }
  return weeks;
}

export function isDateUnavailable(
  d: Date,
  predicate?: (d: Date) => boolean,
  min?: Date,
  max?: Date,
): boolean {
  if (min && isBeforeDay(d, min))
    return true;
  if (max && isAfterDay(d, max))
    return true;
  if (predicate?.(d))
    return true;
  return false;
}

const WEEKDAY_FORMAT_OPTS: Record<WeekDayFormat, Intl.DateTimeFormatOptions> = {
  narrow: Object.freeze({ weekday: 'narrow' }),
  short: Object.freeze({ weekday: 'short' }),
  long: Object.freeze({ weekday: 'long' }),
};

const MONTH_YEAR_FORMAT_OPTS: Intl.DateTimeFormatOptions = Object.freeze({ month: 'long', year: 'numeric' });
const FULL_DATE_FORMAT_OPTS: Intl.DateTimeFormatOptions = Object.freeze({
  weekday: 'long',
  month: 'long',
  day: 'numeric',
  year: 'numeric',
});

export function formatDayNumber(day: number, locale: string): string {
  return formatIntlNumber(day, locale);
}

export function formatDate(
  d: Date,
  opts: Intl.DateTimeFormatOptions,
  locale: string,
): string {
  return formatIntlDate(d, opts, locale);
}

export function formatWeekday(
  d: Date,
  locale: string,
  width: WeekDayFormat = 'short',
): string {
  return formatIntlDate(d, WEEKDAY_FORMAT_OPTS[width], locale);
}

const createMonthsCache = new Map<string, CalendarMonth[]>();

/** Build N consecutive months starting from `date`'s month. */
export function createMonths(opts: CreateMonthsOptions): CalendarMonth[] {
  const { fixedWeeks = true } = opts;
  const key = `${opts.date.getFullYear()}|${opts.date.getMonth()}|${opts.numberOfMonths}|${opts.weekStartsOn}|${fixedWeeks ? 1 : 0}`;
  const cached = createMonthsCache.get(key);
  if (cached !== undefined)
    return cached;
  const months: CalendarMonth[] = [];
  for (let i = 0; i < opts.numberOfMonths; i++) {
    const m = startOfMonth(addMonths(opts.date, i));
    let weeks = getWeeks(m, opts.weekStartsOn);
    if (!fixedWeeks)
      weeks = weeks.filter(week => week.some(d => isSameMonth(d, m)));
    months.push({ value: m, weeks });
  }
  if (createMonthsCache.size > 256)
    createMonthsCache.clear();
  createMonthsCache.set(key, months);
  return months;
}

/** Localized short/narrow/long weekday names starting from `weekStartsOn`. */
export const getWeekdayLabels = getLocaleWeekdayLabels;

/**
 * The first in-view date that is neither disabled nor unavailable, scanning
 * months in order. Used as the roving-focus fallback so the initial tab stop
 * is always actionable.
 */
export function findFirstFocusableDate(
  months: CalendarMonth[],
  isDisabled: (d: Date) => boolean,
  isUnavailable: (d: Date) => boolean,
): Date | undefined {
  for (const month of months) {
    const start = startOfMonth(month.value);
    const total = getDaysInMonth(month.value);
    for (let day = 1; day <= total; day++) {
      const date = new Date(start.getFullYear(), start.getMonth(), day);
      if (isDisabled(date) || isUnavailable(date))
        continue;
      return date;
    }
  }
  return undefined;
}

export function formatMonthYear(d: Date, locale: string): string {
  return formatIntlDate(d, MONTH_YEAR_FORMAT_OPTS, locale);
}

export function formatFullDate(d: Date, locale: string): string {
  return formatIntlDate(d, FULL_DATE_FORMAT_OPTS, locale);
}
