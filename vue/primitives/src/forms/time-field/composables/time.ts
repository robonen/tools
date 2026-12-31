import type { TimeGranularity, TimeHourCycle, TimeValue } from '@robonen/stdlib';
import {
  formatIntlDateParts,
  getLocaleDayPeriodLabels,
  getLocaleHourCycle,
} from '@robonen/platform/multi';
import {
  clamp,
  compareTime,
  formatIsoTime,
  isSameTime,
  isTimeInRange,
  normalizeTime,
  parseIsoTime,
  to12Hour,
  to24Hour,
  toTotalSeconds,
  wrap,
} from '@robonen/stdlib';

export type { TimeGranularity, TimeHourCycle, TimeValue };
export {
  compareTime,
  formatIsoTime,
  isSameTime,
  isTimeInRange,
  normalizeTime,
  parseIsoTime,
  to12Hour,
  to24Hour,
  toTotalSeconds,
};

export type EditableTimeSegmentPart = 'hour' | 'minute' | 'second' | 'dayPeriod';
export type TimeFieldSegmentPart = EditableTimeSegmentPart | 'literal';

export interface TimeSegmentDescriptor {
  part: TimeFieldSegmentPart;
  value: string;
  isPlaceholder: boolean;
}

export interface TimeDraft {
  hour: number | null;
  minute: number | null;
  second: number | null;
  dayPeriod: 'am' | 'pm' | null;
}

interface TimeTemplateToken {
  part: TimeFieldSegmentPart;
  literal: string;
}

const pad2 = (n: number): string => (n < 10 ? `0${n}` : String(n));
const SAMPLE_TIME = new Date(2026, 0, 1, 9, 5, 7);
const timeTemplateCache = new Map<string, readonly TimeTemplateToken[]>();

export function detectHourCycle(locale: string): TimeHourCycle {
  return getLocaleHourCycle(locale);
}

export function getDayPeriodLabels(locale: string): { am: string; pm: string } {
  return getLocaleDayPeriodLabels(locale);
}

function getTimeTemplate(
  locale: string,
  granularity: TimeGranularity,
  hourCycle: TimeHourCycle,
): readonly TimeTemplateToken[] {
  const key = `${locale}|${granularity}|${hourCycle}`;
  const cached = timeTemplateCache.get(key);
  if (cached)
    return cached;

  const opts: Intl.DateTimeFormatOptions = {
    hour: '2-digit',
    hourCycle: hourCycle === 12 ? 'h12' : 'h23',
    ...(granularity === 'minute' || granularity === 'second' ? { minute: '2-digit' } : {}),
    ...(granularity === 'second' ? { second: '2-digit' } : {}),
  };

  const rawParts = formatIntlDateParts(SAMPLE_TIME, opts, locale);
  const tokens: TimeTemplateToken[] = [];
  for (let i = 0; i < rawParts.length; i++) {
    const p = rawParts[i]!;
    if (p.type === 'hour' || p.type === 'minute' || p.type === 'second' || p.type === 'dayPeriod')
      tokens.push({ part: p.type, literal: '' });
    else if (p.type === 'literal')
      tokens.push({ part: 'literal', literal: p.value });
  }

  timeTemplateCache.set(key, tokens);
  return tokens;
}

export function draftFromTime(value: TimeValue | null | undefined): TimeDraft {
  if (!value)
    return { hour: null, minute: null, second: null, dayPeriod: null };
  const norm = normalizeTime(value);
  return {
    hour: norm.hour,
    minute: norm.minute,
    second: norm.second ?? 0,
    dayPeriod: norm.hour >= 12 ? 'pm' : 'am',
  };
}

export function timeFromDraft(
  draft: TimeDraft,
  granularity: TimeGranularity,
): TimeValue | null {
  if (draft.hour === null)
    return null;
  if (granularity === 'hour')
    return { hour: draft.hour, minute: 0 };
  if (draft.minute === null)
    return null;
  if (granularity === 'minute')
    return { hour: draft.hour, minute: draft.minute };
  if (draft.second === null)
    return null;
  return { hour: draft.hour, minute: draft.minute, second: draft.second };
}

const DEFAULT_PERIOD_LABELS = { am: 'AM', pm: 'PM' } as const;

/**
 * Builds the localized ordered list of editable and literal time segments using cached `Intl.DateTimeFormat` templates.
 */
export function buildTimeSegments(
  draft: TimeDraft,
  locale: string,
  granularity: TimeGranularity,
  hourCycle: TimeHourCycle,
): TimeSegmentDescriptor[] {
  const tokens = getTimeTemplate(locale, granularity, hourCycle);
  const periodLabels = hourCycle === 12 ? getLocaleDayPeriodLabels(locale) : DEFAULT_PERIOD_LABELS;
  const result: TimeSegmentDescriptor[] = [];

  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i]!;
    if (token.part === 'hour') {
      const isPlaceholder = draft.hour === null;
      const displayHour = isPlaceholder
        ? '--'
        : hourCycle === 12
          ? pad2(to12Hour(draft.hour!))
          : pad2(draft.hour!);
      result.push({ part: 'hour', value: displayHour, isPlaceholder });
    }
    else if (token.part === 'minute') {
      const isPlaceholder = draft.minute === null;
      result.push({ part: 'minute', value: isPlaceholder ? '--' : pad2(draft.minute!), isPlaceholder });
    }
    else if (token.part === 'second') {
      const isPlaceholder = draft.second === null;
      result.push({ part: 'second', value: isPlaceholder ? '--' : pad2(draft.second!), isPlaceholder });
    }
    else if (token.part === 'dayPeriod') {
      const isPlaceholder = draft.dayPeriod === null;
      const period = draft.dayPeriod ?? (draft.hour !== null && draft.hour >= 12 ? 'pm' : 'am');
      result.push({ part: 'dayPeriod', value: isPlaceholder ? periodLabels.am : periodLabels[period], isPlaceholder });
    }
    else {
      result.push({ part: 'literal', value: token.literal, isPlaceholder: false });
    }
  }

  return result;
}

export function stepDraftSegment(
  draft: TimeDraft,
  part: EditableTimeSegmentPart,
  delta: number,
  hourCycle: TimeHourCycle,
  placeholder: TimeValue,
): TimeDraft {
  const next: TimeDraft = {
    hour: draft.hour,
    minute: draft.minute,
    second: draft.second,
    dayPeriod: draft.dayPeriod,
  };

  if (part === 'hour') {
    const base = next.hour === null ? placeholder.hour : next.hour;
    if (hourCycle === 12) {
      const period: 'am' | 'pm' = next.dayPeriod ?? (base >= 12 ? 'pm' : 'am');
      const h12 = to12Hour(base);
      const stepped12 = next.hour === null ? h12 : wrap(h12 + delta, 1, 12);
      next.hour = to24Hour(stepped12, period);
      next.dayPeriod = period;
    }
    else {
      const stepped = next.hour === null ? base : wrap(base + delta, 0, 23);
      next.hour = stepped;
      next.dayPeriod = stepped >= 12 ? 'pm' : 'am';
    }
  }
  else if (part === 'minute') {
    const base = next.minute === null ? placeholder.minute : next.minute;
    next.minute = next.minute === null ? clamp(base, 0, 59) : wrap(base + delta, 0, 59);
  }
  else if (part === 'second') {
    const base = next.second === null ? (placeholder.second ?? 0) : next.second;
    next.second = next.second === null ? clamp(base, 0, 59) : wrap(base + delta, 0, 59);
  }
  else if (part === 'dayPeriod') {
    const current: 'am' | 'pm' = next.dayPeriod ?? (next.hour !== null && next.hour >= 12 ? 'pm' : 'am');
    const toggled: 'am' | 'pm' = current === 'am' ? 'pm' : 'am';
    next.dayPeriod = toggled;
    if (next.hour !== null)
      next.hour = to24Hour(to12Hour(next.hour), toggled);
  }

  return next;
}
