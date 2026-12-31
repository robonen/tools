import { clamp } from '../math/basic/clamp';

export interface TimeValue {
  /** Hour in 24-hour clock (`0–23`). */
  hour: number;
  /** Minute (`0–59`). */
  minute: number;
  /** Optional second (`0–59`). */
  second?: number;
}

export type TimeGranularity = 'hour' | 'minute' | 'second';
export type TimeHourCycle = 12 | 24;

export interface TimeRangeValue {
  start: TimeValue | null;
  end: TimeValue | null;
}

const pad2 = (n: number): string => (n < 10 ? `0${n}` : String(n));

/**
 * @name normalizeTime
 * @category Date
 * @description Clamps and truncates a {@link TimeValue} to valid `0–23` / `0–59` bounds.
 * @since 0.0.14
 */
export function normalizeTime(value: TimeValue): TimeValue {
  const hour = clamp(Math.trunc(value.hour), 0, 23);
  const minute = clamp(Math.trunc(value.minute), 0, 59);
  if (value.second === undefined)
    return { hour, minute };
  return { hour, minute, second: clamp(Math.trunc(value.second), 0, 59) };
}

/**
 * @name isSameTime
 * @category Date
 * @description Whether two {@link TimeValue} objects represent the same wall-clock time.
 * @since 0.0.14
 */
export function isSameTime(a: TimeValue | null | undefined, b: TimeValue | null | undefined): boolean {
  if (a === b)
    return true;
  if (!a || !b)
    return false;
  return a.hour === b.hour && a.minute === b.minute && (a.second ?? 0) === (b.second ?? 0);
}

/**
 * @name toTotalSeconds
 * @category Date
 * @description Converts a {@link TimeValue} to seconds since midnight (`0–86399`).
 * @since 0.0.14
 */
export function toTotalSeconds(value: TimeValue): number {
  return value.hour * 3600 + value.minute * 60 + (value.second ?? 0);
}

/**
 * @name compareTime
 * @category Date
 * @description Compares two {@link TimeValue} objects, returning `-1`, `0`, or `1`.
 * @since 0.0.14
 */
export function compareTime(a: TimeValue, b: TimeValue): number {
  const diff = toTotalSeconds(a) - toTotalSeconds(b);
  return diff < 0 ? -1 : diff > 0 ? 1 : 0;
}

/**
 * @name isTimeInRange
 * @category Date
 * @description Whether `value` falls within optional inclusive `[min, max]` time bounds.
 * @since 0.0.14
 */
export function isTimeInRange(
  value: TimeValue,
  min?: TimeValue | null,
  max?: TimeValue | null,
): boolean {
  if (min && compareTime(value, min) < 0)
    return false;
  if (max && compareTime(value, max) > 0)
    return false;
  return true;
}

/**
 * @name formatIsoTime
 * @category Date
 * @description Formats a {@link TimeValue} as ISO-8601 local time (`HH:mm` or `HH:mm:ss`).
 * @since 0.0.14
 */
export function formatIsoTime(
  value: TimeValue | null | undefined,
  granularity: TimeGranularity = 'minute',
): string {
  if (!value)
    return '';
  const norm = normalizeTime(value);
  if (granularity === 'hour')
    return `${pad2(norm.hour)}:00`;
  if (granularity === 'second')
    return `${pad2(norm.hour)}:${pad2(norm.minute)}:${pad2(norm.second ?? 0)}`;
  return `${pad2(norm.hour)}:${pad2(norm.minute)}`;
}

/**
 * @name parseIsoTime
 * @category Date
 * @description Parses an ISO-8601 time string (`HH`, `HH:mm`, `HH:mm:ss`) into a {@link TimeValue}, or `null`.
 * @since 0.0.14
 */
export function parseIsoTime(input: string): TimeValue | null {
  const match = /^(\d{1,2})(?::(\d{1,2})(?::(\d{1,2}))?)?$/.exec(input.trim());
  if (!match)
    return null;
  const hour = Number(match[1]);
  const minute = match[2] !== undefined ? Number(match[2]) : 0;
  const second = match[3] !== undefined ? Number(match[3]) : undefined;
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59 || (second !== undefined && (second < 0 || second > 59)))
    return null;
  return second !== undefined ? { hour, minute, second } : { hour, minute };
}

/**
 * @name to12Hour
 * @category Date
 * @description Converts a 24-hour clock hour (`0–23`) to 12-hour clock (`1–12`).
 * @since 0.0.14
 */
export function to12Hour(hour24: number): number {
  const mod = hour24 % 12;
  return mod === 0 ? 12 : mod;
}

/**
 * @name to24Hour
 * @category Date
 * @description Converts a 12-hour clock hour (`1–12`) and `'am' | 'pm'` period to 24-hour clock (`0–23`).
 * @since 0.0.14
 */
export function to24Hour(hour12: number, period: 'am' | 'pm'): number {
  const h = clamp(hour12, 1, 12) % 12;
  return period === 'pm' ? h + 12 : h;
}

/**
 * @name formatIsoTimeRange
 * @category Date
 * @description Formats a {@link TimeRangeValue} as `'HH:mm/HH:mm'` (or `''` when both bounds are null).
 * @since 0.0.14
 */
export function formatIsoTimeRange(
  range: TimeRangeValue | null | undefined,
  granularity: TimeGranularity = 'minute',
): string {
  if (!range)
    return '';
  const s = formatIsoTime(range.start, granularity);
  const e = formatIsoTime(range.end, granularity);
  return s || e ? `${s}/${e}` : '';
}

/**
 * @name parseIsoTimeRange
 * @category Date
 * @description Parses a `'start/end'` ISO time range string into a {@link TimeRangeValue}.
 * @since 0.0.14
 */
export function parseIsoTimeRange(input: string): TimeRangeValue {
  const slash = input.indexOf('/');
  const sRaw = slash === -1 ? input.trim() : input.slice(0, slash).trim();
  const eRaw = slash === -1 ? '' : input.slice(slash + 1).trim();
  return {
    start: sRaw ? parseIsoTime(sRaw) : null,
    end: eRaw ? parseIsoTime(eRaw) : null,
  };
}
