// Every date in the record is a calendar day ("2026-10-30"). They are handled in
// UTC so a viewer's timezone can't shift one, and "today" is always the record's
// as_of date. No date ever comes from the system clock.
//
// One exception reads the clock, and only for the time of day: the Overview
// greeting takes the viewer's hour to say good morning, afternoon or evening,
// after the page has loaded. It never decides a date.

import { caseRecord } from './case';

const DAY = 86_400_000;

/** The fixed current date for the exercise. */
export const today: string = caseRecord.as_of;

/** Milliseconds at UTC midnight for a YYYY-MM-DD day. */
export function dayToTime(day: string): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  if (!match) throw new Error(`Not a calendar day: ${day}`);
  return Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

/** Whole days from one calendar day to another. Negative when `to` is earlier. */
export function daysBetween(from: string, to: string): number {
  return Math.round((dayToTime(to) - dayToTime(from)) / DAY);
}

export function isPast(day: string, reference: string = today): boolean {
  return daysBetween(reference, day) < 0;
}

/** The calendar day a number of days after another. Negative goes back. */
export function addDays(day: string, days: number): string {
  return new Date(dayToTime(day) + days * DAY).toISOString().slice(0, 10);
}

/** 0 for Monday through 6 for Sunday. */
export function weekdayIndex(day: string): number {
  return (new Date(dayToTime(day)).getUTCDay() + 6) % 7;
}

/** The Monday that starts the week a day falls in. */
export function mondayOf(day: string): string {
  return addDays(day, -weekdayIndex(day));
}

const formatters = {
  short: new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }),
  long: new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' }),
  full: new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }),
  weekday: new Intl.DateTimeFormat('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  }),
  weekdayShort: new Intl.DateTimeFormat('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  }),
  month: new Intl.DateTimeFormat('en-GB', { month: 'short', timeZone: 'UTC' }),
  spoken: new Intl.DateTimeFormat('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }),
};

/**
 * "3 Nov", or with a style: "3 November", "3 Nov 2026", "Tuesday 3 Nov",
 * "Tue 3 Nov", "Nov", "Tuesday 3 November 2026".
 */
export function formatDay(day: string, style: keyof typeof formatters = 'short'): string {
  return formatters[style].format(dayToTime(day)).replace(',', '');
}

/** "today", "tomorrow", "in 4 days", "yesterday", "4 days ago", relative to as_of. */
export function relativeDay(day: string, reference: string = today): string {
  const days = daysBetween(reference, day);
  if (days === 0) return 'today';
  if (days === 1) return 'tomorrow';
  if (days === -1) return 'yesterday';
  return days > 0 ? `in ${days} days` : `${-days} days ago`;
}
