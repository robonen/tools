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
  weekStartsOn: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  /** Always render 6 weeks per month. @default true */
  fixedWeeks?: boolean;
}

export function toDateOnly(d: Date): Date {
  const year = d.getFullYear();
  const r = new Date(year, d.getMonth(), d.getDate(), 0, 0, 0, 0);
  r.setFullYear(year);
  return r;
}

/**
 * `YYYY-MM-DD` from local date fields — unlike `toISOString`, which shifts
 * local-midnight Dates to the previous UTC day in positive-offset timezones.
 */
export function toIsoDate(d: Date): string {
  const year = String(d.getFullYear()).padStart(4, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** Parse a local `YYYY-MM-DD` string into a local midnight `Date`, or `null`. */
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

export function isSameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear()
    && a.getMonth() === b.getMonth()
    && a.getDate() === b.getDate();
}

export function isSameMonth(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();
}

export function isBefore(a: Date, b: Date): boolean {
  return toDateOnly(a).getTime() < toDateOnly(b).getTime();
}

export function isAfter(a: Date, b: Date): boolean {
  return toDateOnly(a).getTime() > toDateOnly(b).getTime();
}

export function addDays(d: Date, n: number): Date {
  const r = toDateOnly(d);
  r.setDate(r.getDate() + n);
  return r;
}

export function addMonths(d: Date, n: number): Date {
  const r = toDateOnly(d);
  const day = r.getDate();
  r.setDate(1);
  r.setMonth(r.getMonth() + n);
  const lastDay = new Date(r.getFullYear(), r.getMonth() + 1, 0).getDate();
  r.setDate(Math.min(day, lastDay));
  return r;
}

export function addYears(d: Date, n: number): Date {
  return addMonths(d, n * 12);
}

export function startOfMonth(d: Date): Date {
  const year = d.getFullYear();
  const r = new Date(year, d.getMonth(), 1, 0, 0, 0, 0);
  r.setFullYear(year);
  return r;
}

export function endOfMonth(d: Date): Date {
  const year = d.getFullYear();
  const r = new Date(year, d.getMonth() + 1, 0, 0, 0, 0, 0);
  r.setFullYear(year);
  return r;
}

export function getDaysInMonth(d: Date): number {
  return endOfMonth(d).getDate();
}

export function startOfWeek(d: Date, weekStartsOn: 0 | 1 | 2 | 3 | 4 | 5 | 6 = 0): Date {
  const r = toDateOnly(d);
  const day = r.getDay();
  const diff = (day - weekStartsOn + 7) % 7;
  r.setDate(r.getDate() - diff);
  return r;
}

const localeWeekStartsOnCache = new Map<string, 0 | 1 | 2 | 3 | 4 | 5 | 6>();

/**
 * The locale's first day of week (`0 = Sun … 6 = Sat`). Uses `Intl.Locale`
 * `getWeekInfo()` / `weekInfo`, falling back to Sunday (`0`) when unavailable.
 */
export function getLocaleWeekStartsOn(locale: string): 0 | 1 | 2 | 3 | 4 | 5 | 6 {
  const cached = localeWeekStartsOnCache.get(locale);
  if (cached !== undefined)
    return cached;
  let resolved: 0 | 1 | 2 | 3 | 4 | 5 | 6 = 0;
  try {
    const info = new Intl.Locale(locale) as Intl.Locale & {
      weekInfo?: { firstDay?: number };
      getWeekInfo?: () => { firstDay?: number };
    };
    const firstDay = info.getWeekInfo?.().firstDay ?? info.weekInfo?.firstDay;
    if (typeof firstDay === 'number')
      resolved = (firstDay % 7) as 0 | 1 | 2 | 3 | 4 | 5 | 6;
  }
  catch {
    // Fall through
  }
  localeWeekStartsOnCache.set(locale, resolved);
  return resolved;
}

/**
 * Returns a 6×7 matrix of dates for the month containing `month`,
 * padded with leading/trailing days from adjacent months.
 */
export function getWeeks(month: Date, weekStartsOn: 0 | 1 | 2 | 3 | 4 | 5 | 6 = 0): Date[][] {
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

export function clamp(date: Date, min?: Date, max?: Date): Date {
  if (min && isBefore(date, min))
    return toDateOnly(min);
  if (max && isAfter(date, max))
    return toDateOnly(max);
  return toDateOnly(date);
}

export function isDateUnavailable(
  d: Date,
  predicate?: (d: Date) => boolean,
  min?: Date,
  max?: Date,
): boolean {
  if (min && isBefore(d, min))
    return true;
  if (max && isAfter(d, max))
    return true;
  if (predicate?.(d))
    return true;
  return false;
}

const dateTimeFormatCache = new Map<string, Intl.DateTimeFormat>();
const dateTimeFormatObjCache = new WeakMap<Intl.DateTimeFormatOptions, Map<string, Intl.DateTimeFormat>>();
const WEEKDAY_FORMAT_OPTS: Record<WeekDayFormat, Intl.DateTimeFormatOptions> = {
  narrow: Object.freeze({ weekday: 'narrow' }),
  short: Object.freeze({ weekday: 'short' }),
  long: Object.freeze({ weekday: 'long' }),
};

function getDateTimeFormat(
  locale: string,
  opts: Intl.DateTimeFormatOptions,
): Intl.DateTimeFormat {
  let byLocale = dateTimeFormatObjCache.get(opts);
  if (byLocale !== undefined) {
    const hit = byLocale.get(locale);
    if (hit !== undefined)
      return hit;
  }
  const key = `${locale}|${JSON.stringify(opts)}`;
  let fmt = dateTimeFormatCache.get(key);
  if (fmt === undefined) {
    fmt = new Intl.DateTimeFormat(locale, opts);
    dateTimeFormatCache.set(key, fmt);
  }
  if (byLocale === undefined) {
    byLocale = new Map();
    dateTimeFormatObjCache.set(opts, byLocale);
  }
  byLocale.set(locale, fmt);
  return fmt;
}

const dayNumberFormatCache = new Map<string, Intl.NumberFormat>();

export function formatDayNumber(day: number, locale: string): string {
  let fmt = dayNumberFormatCache.get(locale);
  if (fmt === undefined) {
    fmt = new Intl.NumberFormat(locale);
    dayNumberFormatCache.set(locale, fmt);
  }
  return fmt.format(day);
}

export function formatDate(
  d: Date,
  opts: Intl.DateTimeFormatOptions,
  locale: string,
): string {
  return getDateTimeFormat(locale, opts).format(d);
}

export function formatWeekday(
  d: Date,
  locale: string,
  width: WeekDayFormat = 'short',
): string {
  return getDateTimeFormat(locale, WEEKDAY_FORMAT_OPTS[width]).format(d);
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

const weekdayLabelsCache = new Map<string, string[]>();

/** Localized short/narrow/long weekday names starting from `weekStartsOn`. */
export function getWeekdayLabels(
  weekStartsOn: 0 | 1 | 2 | 3 | 4 | 5 | 6,
  locale: string,
  width: WeekDayFormat,
): string[] {
  const key = `${weekStartsOn}|${locale}|${width}`;
  const cached = weekdayLabelsCache.get(key);
  if (cached !== undefined)
    return cached;
  const anchorSunday = new Date(1970, 0, 4);
  const start = startOfWeek(anchorSunday, weekStartsOn);
  const labels: string[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    labels.push(formatWeekday(d, locale, width));
  }
  weekdayLabelsCache.set(key, labels);
  return labels;
}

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
  return formatDate(d, { month: 'long', year: 'numeric' }, locale);
}

export function formatFullDate(d: Date, locale: string): string {
  return formatDate(
    d,
    { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' },
    locale,
  );
}
