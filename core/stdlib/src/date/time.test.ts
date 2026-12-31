import { describe, expect, it } from 'vitest';
import {
  compareTime,
  formatIsoDateRange,
  formatIsoTime,
  formatIsoTimeRange,
  isSameTime,
  isTimeInRange,
  normalizeDateRange,
  normalizeTime,
  parseIsoDateRange,
  parseIsoTime,
  parseIsoTimeRange,
  to12Hour,
  to24Hour,
} from './index';

describe('time and range utilities', () => {
  it('normalizes, compares, formats, and parses ISO times', () => {
    expect(normalizeTime({ hour: 25, minute: -4 })).toEqual({ hour: 23, minute: 0 });
    expect(isSameTime({ hour: 9, minute: 30 }, { hour: 9, minute: 30, second: 0 })).toBe(true);
    expect(compareTime({ hour: 9, minute: 0 }, { hour: 10, minute: 0 })).toBe(-1);
    expect(isTimeInRange({ hour: 10, minute: 0 }, { hour: 9, minute: 0 }, { hour: 17, minute: 0 })).toBe(true);
    expect(formatIsoTime({ hour: 9, minute: 5, second: 3 }, 'second')).toBe('09:05:03');
    expect(parseIsoTime('14:30:15')).toEqual({ hour: 14, minute: 30, second: 15 });
    expect(parseIsoTime('99:00')).toBeNull();
    expect(to12Hour(0)).toBe(12);
    expect(to12Hour(15)).toBe(3);
    expect(to24Hour(12, 'am')).toBe(0);
    expect(to24Hour(12, 'pm')).toBe(12);
    expect(to24Hour(3, 'pm')).toBe(15);
  });

  it('formats and parses ISO date and time ranges', () => {
    const dr = parseIsoDateRange('2026-06-20/2026-06-10', true);
    expect(formatIsoDateRange(dr)).toBe('2026-06-10/2026-06-20');
    expect(normalizeDateRange({ start: new Date(2026, 5, 20), end: new Date(2026, 5, 10) }, true).start?.getDate()).toBe(10);

    const tr = parseIsoTimeRange('09:00/17:30');
    expect(formatIsoTimeRange(tr)).toBe('09:00/17:30');
  });
});
