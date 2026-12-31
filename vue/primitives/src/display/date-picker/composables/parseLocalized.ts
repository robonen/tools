import type { DateAdapter } from '../../../utilities/config-provider';
import { formatIntlDateParts } from '@robonen/platform/multi';

/**
 * Parse text typed the way the field displays it — in the locale's own part
 * order and separators — into a date.
 *
 * Two-digit years follow `00–69` → `2000s`, `70–99` → `1900s`. Overflowing
 * days (`31.02`) are rejected rather than rolled over.
 */
export function parseLocalizedDate<TDate>(
  text: string,
  locale: string,
  format: Intl.DateTimeFormatOptions,
  adapter: DateAdapter<TDate>,
): TDate | null {
  const groups = text.match(/\d+/g);
  if (!groups)
    return null;

  const order = formatIntlDateParts(new Date(2001, 1, 3), format, locale)
    .map(part => part.type)
    .filter((type): type is 'day' | 'month' | 'year' => type === 'day' || type === 'month' || type === 'year');

  if (order.length !== 3 || groups.length !== 3 || new Set(order).size !== 3)
    return null;

  const fields = { day: 0, month: 0, year: 0 };
  order.forEach((type, index) => {
    fields[type] = Number.parseInt(groups[index]!, 10);
  });

  const yearDigits = groups[order.indexOf('year')]!.length;
  if (yearDigits <= 2)
    fields.year += fields.year < 70 ? 2000 : 1900;

  if (fields.month < 1 || fields.month > 12 || fields.day < 1 || fields.day > 31)
    return null;

  const date = adapter.fromParts(fields);
  const parts = adapter.getParts(date);
  return parts.month === fields.month && parts.day === fields.day ? date : null;
}
