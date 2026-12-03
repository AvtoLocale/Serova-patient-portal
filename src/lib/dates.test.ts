import { describe, expect, it } from 'vitest';
import { caseRecord, request } from './case';
import {
  addDays,
  daysBetween,
  formatDay,
  isPast,
  mondayOf,
  relativeDay,
  today,
  weekdayIndex,
} from './dates';

describe('dates', () => {
  it('uses as_of as today, not the system date', () => {
    expect(today).toBe(caseRecord.as_of);
    expect(today).toBe('2026-10-30');
  });

  it('counts whole days, across a month and a clock change', () => {
    expect(daysBetween(today, request.requested_by_date)).toBe(4);
    expect(daysBetween(today, request.review_date)).toBe(6);
    expect(daysBetween('2026-10-24', '2026-10-26')).toBe(2); // UK clocks go back on 25 Oct
    expect(daysBetween('2026-11-03', today)).toBe(-4);
  });

  it('labels days relative to as_of', () => {
    expect(relativeDay('2026-11-03')).toBe('in 4 days');
    expect(relativeDay('2026-10-31')).toBe('tomorrow');
    expect(relativeDay('2026-10-30')).toBe('today');
    expect(relativeDay('2026-10-29')).toBe('yesterday');
    expect(isPast('2026-10-27')).toBe(true);
    expect(isPast('2026-11-06')).toBe(false);
  });

  it('formats calendar days without a timezone shift', () => {
    expect(formatDay('2026-11-03')).toBe('3 Nov');
    expect(formatDay('2026-11-03', 'long')).toBe('3 November');
    expect(formatDay('2026-11-03', 'full')).toBe('3 Nov 2026');
    expect(formatDay('2026-11-03', 'weekday')).toBe('Tuesday 3 Nov');
    expect(formatDay('2026-10-30', 'weekdayShort')).toBe('Fri 30 Oct');
    expect(formatDay('2026-09-18', 'spoken')).toBe('Friday 18 September 2026');
  });

  it('steps through calendar days and weeks in UTC', () => {
    expect(addDays('2026-10-24', 2)).toBe('2026-10-26');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-06-01', -7)).toBe('2026-05-25');
    expect(weekdayIndex('2026-05-25')).toBe(0); // Monday
    expect(weekdayIndex('2026-12-13')).toBe(6); // Sunday
    expect(mondayOf('2026-05-26')).toBe('2026-05-25');
    expect(mondayOf('2026-10-25')).toBe('2026-10-19');
  });
});
