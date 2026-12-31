import type { TimeHourCycle, WeekDay } from '@robonen/stdlib';

const localeWeekStartsOnCache = new Map<string, WeekDay>();
const localeHourCycleCache = new Map<string, TimeHourCycle>();
const localeDayPeriodCache = new Map<string, { am: string; pm: string }>();
const localeWeekdayLabelsCache = new Map<string, readonly string[]>();
const dateTimeFormatCache = new Map<string, Intl.DateTimeFormat>();
const dateTimeFormatObjCache = new WeakMap<Intl.DateTimeFormatOptions, Map<string, Intl.DateTimeFormat>>();
const numberFormatCache = new Map<string, Intl.NumberFormat>();

function getDateTimeFormatter(
  options: Intl.DateTimeFormatOptions,
  locale: string,
): Intl.DateTimeFormat {
  let byLocale = dateTimeFormatObjCache.get(options);
  if (byLocale !== undefined) {
    const hit = byLocale.get(locale);
    if (hit !== undefined)
      return hit;
  }

  const key = `${locale}|${JSON.stringify(options)}`;
  let fmt = dateTimeFormatCache.get(key);
  if (fmt === undefined) {
    try {
      fmt = new Intl.DateTimeFormat(locale, options);
    }
    catch {
      fmt = new Intl.DateTimeFormat('en-US', options);
    }
    dateTimeFormatCache.set(key, fmt);
  }
  if (byLocale === undefined) {
    byLocale = new Map();
    dateTimeFormatObjCache.set(options, byLocale);
  }
  byLocale.set(locale, fmt);
  return fmt;
}

/**
 * @name getLocaleWeekStartsOn
 * @category Intl
 * @description Resolves a locale's first day of week (`0 = Sun … 6 = Sat`) via
 * `Intl.Locale` (`getWeekInfo()` / `weekInfo`), cached per locale and falling
 * back to `0` (Sunday) when unavailable.
 *
 * @param {string} locale BCP-47 locale tag (e.g. `'en-US'`, `'de-DE'`)
 * @returns {WeekDay} `0`–`6`
 *
 * @since 0.0.6
 */
export function getLocaleWeekStartsOn(locale: string): WeekDay {
  const cached = localeWeekStartsOnCache.get(locale);
  if (cached !== undefined)
    return cached;

  let resolved: WeekDay = 0;
  try {
    const info = new Intl.Locale(locale) as Intl.Locale & {
      weekInfo?: { firstDay?: number };
      getWeekInfo?: () => { firstDay?: number };
    };
    const firstDay = info.getWeekInfo?.().firstDay ?? info.weekInfo?.firstDay;
    if (typeof firstDay === 'number')
      resolved = (firstDay % 7) as WeekDay;
  }
  catch {
    // Fall back to Sunday when Intl.Locale rejects an invalid tag.
  }

  localeWeekStartsOnCache.set(locale, resolved);
  return resolved;
}

/**
 * @name formatIntlDate
 * @category Intl
 * @description Formats `date` using a cached `Intl.DateTimeFormat` instance
 * keyed by `locale` and `options` (fast WeakMap lookup for shared option objects).
 *
 * @param {Date} date Date to format
 * @param {Intl.DateTimeFormatOptions} options `Intl.DateTimeFormat` options
 * @param {string} locale BCP-47 locale tag
 * @returns {string} Localized date string
 *
 * @since 0.0.6
 */
export function formatIntlDate(
  date: Date,
  options: Intl.DateTimeFormatOptions,
  locale: string,
): string {
  return getDateTimeFormatter(options, locale).format(date);
}

/**
 * @name formatIntlDateParts
 * @category Intl
 * @description Formats `date` into parts using a cached `Intl.DateTimeFormat` instance
 * keyed by `locale` and `options` (falling back to `'en-US'` for invalid locale tags).
 *
 * @param {Date} date Date to format
 * @param {Intl.DateTimeFormatOptions} options `Intl.DateTimeFormat` options
 * @param {string} locale BCP-47 locale tag
 * @returns {Intl.DateTimeFormatPart[]} Localized formatted parts
 *
 * @since 0.0.7
 */
export function formatIntlDateParts(
  date: Date,
  options: Intl.DateTimeFormatOptions,
  locale: string,
): Intl.DateTimeFormatPart[] {
  return getDateTimeFormatter(options, locale).formatToParts(date);
}

const HOUR_CYCLE_OPTS: Intl.DateTimeFormatOptions = { hour: 'numeric' };

/**
 * @name getLocaleHourCycle
 * @category Intl
 * @description Detects whether `locale` prefers a 12-hour or 24-hour clock via
 * `Intl.DateTimeFormat#resolvedOptions().hourCycle`, cached per locale.
 *
 * @param {string} locale BCP-47 locale tag
 * @returns {TimeHourCycle} `12` or `24`
 *
 * @since 0.0.7
 */
export function getLocaleHourCycle(locale: string): TimeHourCycle {
  const cached = localeHourCycleCache.get(locale);
  if (cached !== undefined)
    return cached;

  let resolved: TimeHourCycle;
  try {
    const hc = getDateTimeFormatter(HOUR_CYCLE_OPTS, locale).resolvedOptions().hourCycle;
    resolved = hc === 'h11' || hc === 'h12' ? 12 : 24;
  }
  catch {
    resolved = 24;
  }
  localeHourCycleCache.set(locale, resolved);
  return resolved;
}

const DAY_PERIOD_OPTS: Intl.DateTimeFormatOptions = { hour: 'numeric', hour12: true };
const AM_SAMPLE = new Date(2026, 0, 1, 9, 0, 0);
const PM_SAMPLE = new Date(2026, 0, 1, 21, 0, 0);

/**
 * @name getLocaleDayPeriodLabels
 * @category Intl
 * @description Returns cached localized AM/PM labels for `locale`.
 *
 * @param {string} locale BCP-47 locale tag
 * @returns {{ am: string; pm: string }} Localized AM and PM labels
 *
 * @since 0.0.7
 */
export function getLocaleDayPeriodLabels(locale: string): { am: string; pm: string } {
  const cached = localeDayPeriodCache.get(locale);
  if (cached !== undefined)
    return cached;

  let labels: { am: string; pm: string };
  try {
    const fmt = getDateTimeFormatter(DAY_PERIOD_OPTS, locale);
    const am = fmt.formatToParts(AM_SAMPLE).find(p => p.type === 'dayPeriod')?.value ?? 'AM';
    const pm = fmt.formatToParts(PM_SAMPLE).find(p => p.type === 'dayPeriod')?.value ?? 'PM';
    labels = { am, pm };
  }
  catch {
    labels = { am: 'AM', pm: 'PM' };
  }
  localeDayPeriodCache.set(locale, labels);
  return labels;
}

/**
 * @name getLocaleWeekdayLabels
 * @category Intl
 * @description Returns cached localized weekday labels starting at `weekStartsOn`.
 *
 * @param {WeekDay} weekStartsOn First day of week (`0`–`6`)
 * @param {string} locale BCP-47 locale tag
 * @param {'narrow' | 'short' | 'long'} [width='short'] Label width
 * @returns {string[]} 7 localized weekday labels
 *
 * @since 0.0.7
 */
export function getLocaleWeekdayLabels(
  weekStartsOn: WeekDay,
  locale: string,
  width: 'narrow' | 'short' | 'long' = 'short',
): string[] {
  const key = `${weekStartsOn}|${locale}|${width}`;
  const cached = localeWeekdayLabelsCache.get(key);
  if (cached !== undefined)
    return cached.slice();

  const fmt = getDateTimeFormatter({ weekday: width }, locale);
  // 2024-01-07 is a Sunday (day 0).
  const labels: string[] = [];
  for (let i = 0; i < 7; i++) {
    const dayOffset = (weekStartsOn + i) % 7;
    labels.push(fmt.format(new Date(2024, 0, 7 + dayOffset)));
  }
  localeWeekdayLabelsCache.set(key, labels);
  return labels.slice();
}

/**
 * @name formatIntlNumber
 * @category Intl
 * @description Formats a number using a cached `Intl.NumberFormat(locale)`.
 *
 * @param {number} value Number to format
 * @param {string} locale BCP-47 locale tag
 * @returns {string} Localized number string
 *
 * @since 0.0.6
 */
export function formatIntlNumber(value: number, locale: string): string {
  let fmt = numberFormatCache.get(locale);
  if (fmt === undefined) {
    fmt = new Intl.NumberFormat(locale);
    numberFormatCache.set(locale, fmt);
  }
  return fmt.format(value);
}
