/** Day of week: `0` (Sunday) through `6` (Saturday). */
export type WeekDay = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/**
 * @name toDateOnly
 * @category Date
 * @description Returns a copy of `date` truncated to local midnight (`00:00:00.000`).
 * @since 0.0.13
 */
export function toDateOnly(date: Date): Date {
  const year = date.getFullYear();
  const r = new Date(year, date.getMonth(), date.getDate(), 0, 0, 0, 0);
  r.setFullYear(year);
  return r;
}

/**
 * @name toIsoDate
 * @category Date
 * @description Formats `date` as local `YYYY-MM-DD` without UTC day shifting.
 * @since 0.0.13
 */
export function toIsoDate(date: Date): string {
  const year = String(date.getFullYear()).padStart(4, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * @name parseIsoDate
 * @category Date
 * @description Parses a strict local `YYYY-MM-DD` string into a local midnight `Date`, or `null`.
 * @since 0.0.13
 */
export function parseIsoDate(iso: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!match)
    return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31)
    return null;
  const d = new Date(year, month - 1, day, 0, 0, 0, 0);
  d.setFullYear(year);
  if (d.getFullYear() !== year || d.getMonth() !== month - 1 || d.getDate() !== day)
    return null;
  return d;
}

/**
 * @name isSameDay
 * @category Date
 * @description Whether two dates fall on the same local calendar day.
 * @since 0.0.13
 */
export function isSameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear()
    && a.getMonth() === b.getMonth()
    && a.getDate() === b.getDate();
}

/**
 * @name isSameMonth
 * @category Date
 * @description Whether two dates fall in the same local calendar year and month.
 * @since 0.0.13
 */
export function isSameMonth(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();
}

/**
 * @name isBeforeDay
 * @category Date
 * @description Whether `a` is strictly before `b` by local calendar day (time-of-day ignored).
 * @since 0.0.13
 */
export function isBeforeDay(a: Date, b: Date): boolean {
  return toDateOnly(a).getTime() < toDateOnly(b).getTime();
}

/**
 * @name isAfterDay
 * @category Date
 * @description Whether `a` is strictly after `b` by local calendar day (time-of-day ignored).
 * @since 0.0.13
 */
export function isAfterDay(a: Date, b: Date): boolean {
  return toDateOnly(a).getTime() > toDateOnly(b).getTime();
}

/**
 * @name addDays
 * @category Date
 * @description Returns a date-only copy shifted by `amount` calendar days.
 * @since 0.0.13
 */
export function addDays(date: Date, amount: number): Date {
  const r = toDateOnly(date);
  r.setDate(r.getDate() + amount);
  return r;
}

/**
 * @name addMonths
 * @category Date
 * @description Returns a date-only copy shifted by `amount` months, clamping end-of-month overflow.
 * @since 0.0.13
 */
export function addMonths(date: Date, amount: number): Date {
  const r = toDateOnly(date);
  const day = r.getDate();
  r.setDate(1);
  r.setMonth(r.getMonth() + amount);
  const lastDay = new Date(r.getFullYear(), r.getMonth() + 1, 0).getDate();
  r.setDate(Math.min(day, lastDay));
  return r;
}

/**
 * @name addYears
 * @category Date
 * @description Returns a date-only copy shifted by `amount` years, clamping Feb 29 to Feb 28 on non-leap years.
 * @since 0.0.13
 */
export function addYears(date: Date, amount: number): Date {
  return addMonths(date, amount * 12);
}

/**
 * @name startOfMonth
 * @category Date
 * @description Returns the first day of `date`'s local month at local midnight.
 * @since 0.0.13
 */
export function startOfMonth(date: Date): Date {
  const year = date.getFullYear();
  const r = new Date(year, date.getMonth(), 1, 0, 0, 0, 0);
  r.setFullYear(year);
  return r;
}

/**
 * @name endOfMonth
 * @category Date
 * @description Returns the last day of `date`'s local month at local midnight.
 * @since 0.0.13
 */
export function endOfMonth(date: Date): Date {
  const year = date.getFullYear();
  const r = new Date(year, date.getMonth() + 1, 0, 0, 0, 0, 0);
  r.setFullYear(year);
  return r;
}

/**
 * @name getDaysInMonth
 * @category Date
 * @description Number of calendar days in `date`'s local month.
 * @since 0.0.13
 */
export function getDaysInMonth(date: Date): number {
  return endOfMonth(date).getDate();
}

/**
 * @name startOfWeek
 * @category Date
 * @description Returns the first day of `date`'s week at local midnight.
 * @since 0.0.13
 */
export function startOfWeek(date: Date, weekStartsOn: WeekDay = 0): Date {
  const r = toDateOnly(date);
  const diff = (r.getDay() - weekStartsOn + 7) % 7;
  r.setDate(r.getDate() - diff);
  return r;
}

/**
 * @name clampDate
 * @category Date
 * @description Clamps `date` (date-only) into the optional `[min, max]` inclusive range.
 * @since 0.0.13
 */
export function clampDate(date: Date, min?: Date, max?: Date): Date {
  if (min && isBeforeDay(date, min))
    return toDateOnly(min);
  if (max && isAfterDay(date, max))
    return toDateOnly(max);
  return toDateOnly(date);
}

export interface DateRangeValue {
  start: Date | null;
  end: Date | null;
}

/**
 * @name normalizeDateRange
 * @category Date
 * @description Normalizes a {@link DateRangeValue} to local midnight dates, optionally swapping inverted bounds.
 * @since 0.0.14
 */
export function normalizeDateRange(
  range: DateRangeValue | null | undefined,
  swapInverted = false,
): DateRangeValue {
  const start = range?.start ? toDateOnly(range.start) : null;
  const end = range?.end ? toDateOnly(range.end) : null;
  if (swapInverted && start && end && isAfterDay(start, end))
    return { start: end, end: start };
  return { start, end };
}

/**
 * @name formatIsoDateRange
 * @category Date
 * @description Formats a {@link DateRangeValue} as `'YYYY-MM-DD/YYYY-MM-DD'` (or `''` when both bounds are null).
 * @since 0.0.14
 */
export function formatIsoDateRange(range: DateRangeValue | null | undefined): string {
  if (!range)
    return '';
  const s = range.start ? toIsoDate(range.start) : '';
  const e = range.end ? toIsoDate(range.end) : '';
  return s || e ? `${s}/${e}` : '';
}

/**
 * @name parseIsoDateRange
 * @category Date
 * @description Parses a `'YYYY-MM-DD/YYYY-MM-DD'` string into a {@link DateRangeValue}.
 * @since 0.0.14
 */
export function parseIsoDateRange(input: string, swapInverted = false): DateRangeValue {
  const slash = input.indexOf('/');
  const sRaw = slash === -1 ? input.trim() : input.slice(0, slash).trim();
  const eRaw = slash === -1 ? '' : input.slice(slash + 1).trim();
  return normalizeDateRange(
    {
      start: sRaw ? parseIsoDate(sRaw) : null,
      end: eRaw ? parseIsoDate(eRaw) : null,
    },
    swapInverted,
  );
}

export * from './time';
