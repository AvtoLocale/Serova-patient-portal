// The care calendar as data: one entry per day, Monday to Sunday, week by
// week. Pure, so the grid, its labels and its range can be tested without a
// browser. Only dates are read from the record, never result values.

import { caseRecord } from './case';
import { addDays, daysBetween, formatDay, mondayOf } from './dates';

/** What the calendar needs from the record. */
export interface CalendarSource {
  /** The record's as_of day. The system date is never used. */
  today: string;
  firstDoseDate: string | null;
  doses: { number: number; date: string; status: string }[];
  bloodDates: string[];
  immuneDates: string[];
  scans: { date: string; type: string; report_status: string }[];
  reportDue: string | null;
  review: string | null;
}

export function sourceFromCase(record: typeof caseRecord = caseRecord): CalendarSource {
  return {
    today: record.as_of,
    firstDoseDate: record.vaccine.first_dose_date ?? null,
    doses: record.doses,
    bloodDates: record.blood_monitoring.results.map((result) => result.date),
    immuneDates: record.immune_response.timepoints,
    scans: record.scans,
    reportDue: record.request.requested_by_date ?? null,
    review: record.request.review_date ?? null,
  };
}

export interface CalendarDay {
  date: string;
  /** Column on desktop, row on phones. 0 is the first week shown. */
  week: number;
  /** 0 for Monday through 6 for Sunday. */
  weekday: number;
  when: 'past' | 'today' | 'future';
  dose: { number: number; planned: boolean } | null;
  blood: boolean;
  immune: boolean;
  scan: { type: string; requested: boolean } | null;
  reportDue: boolean;
  review: boolean;
}

export interface CalendarModel {
  today: string;
  /** A Monday. */
  start: string;
  /** A Sunday. */
  end: string;
  weeks: number;
  days: CalendarDay[];
  todayIndex: number;
  /** Month names over the first week whose Monday falls in that month. */
  months: { week: number; label: string }[];
  /** "Week 21 of treatment", counted from the first dose. Null before it. */
  treatmentWeek: number | null;
  /** Phones start at the week of the last given dose; earlier weeks fold. */
  foldWeek: number;
  givenDoses: number;
  firstDoseDate: string | null;
}

/** Weeks since the first dose, counting the first dose's week as week 1. */
export function treatmentWeek(firstDoseDate: string | null, today: string): number | null {
  if (!firstDoseDate) return null;
  const days = daysBetween(firstDoseDate, today);
  if (days < 0) return null;
  return Math.floor(days / 7) + 1;
}

const byDate = (a: string, b: string) => a.localeCompare(b);

/**
 * Builds the grid. The range is derived from the record, not fixed: it starts
 * on the Monday of the week holding the earliest event (or today, if that is
 * earlier) and ends on the Sunday one week after the week of the last event
 * (or today), so the last planned dose never sits on the edge. For this
 * record that is Mon 25 May to Sun 13 Dec 2026, 29 weeks.
 */
export function buildCalendar(source: CalendarSource): CalendarModel {
  const { today } = source;

  const dated = [
    ...source.doses.map((dose) => dose.date),
    ...source.bloodDates,
    ...source.immuneDates,
    ...source.scans.map((scan) => scan.date),
    ...(source.reportDue ? [source.reportDue] : []),
    ...(source.review ? [source.review] : []),
    today,
  ].sort(byDate);

  const start = mondayOf(dated[0]!);
  const end = addDays(mondayOf(dated[dated.length - 1]!), 13);
  const total = daysBetween(start, end) + 1;

  const doseOn = new Map(source.doses.map((dose) => [dose.date, dose]));
  const blood = new Set(source.bloodDates);
  const immune = new Set(source.immuneDates);
  const scanOn = new Map(source.scans.map((scan) => [scan.date, scan]));

  const days: CalendarDay[] = [];
  for (let i = 0; i < total; i += 1) {
    const date = addDays(start, i);
    const offset = daysBetween(today, date);
    const dose = doseOn.get(date);
    const scan = scanOn.get(date);
    days.push({
      date,
      week: Math.floor(i / 7),
      weekday: i % 7,
      when: offset < 0 ? 'past' : offset === 0 ? 'today' : 'future',
      dose: dose ? { number: dose.number, planned: dose.status !== 'given' } : null,
      blood: blood.has(date),
      immune: immune.has(date),
      scan: scan ? { type: scan.type, requested: scan.report_status === 'requested' } : null,
      reportDue: date === source.reportDue,
      review: date === source.review,
    });
  }

  const months = days
    .filter((day) => day.weekday === 0 && Number(day.date.slice(8)) <= 7)
    .map((day) => ({ week: day.week, label: formatDay(day.date, 'month') }));

  const given = source.doses.filter((dose) => dose.status === 'given').sort((a, b) => byDate(a.date, b.date));
  const lastGiven = given[given.length - 1];

  return {
    today,
    start,
    end,
    weeks: total / 7,
    days,
    todayIndex: daysBetween(start, today),
    months,
    treatmentWeek: treatmentWeek(source.firstDoseDate, today),
    foldWeek: lastGiven ? Math.floor(daysBetween(start, lastGiven.date) / 7) : 0,
    givenDoses: given.length,
    firstDoseDate: source.firstDoseDate ?? given[0]?.date ?? null,
  };
}

/** What happens on a day, in reading order: "Dose 6", "Blood and immune tests". */
export function dayEvents(day: CalendarDay): string[] {
  const events: string[] = [];
  if (day.dose) events.push(`Dose ${day.dose.number}${day.dose.planned ? ', planned' : ''}`);
  if (day.blood && day.immune) events.push('Blood and immune tests');
  else if (day.blood) events.push('Blood test');
  else if (day.immune) events.push('Immune test');
  if (day.scan) events.push(`${day.scan.type} scan${day.scan.requested ? ', report requested' : ''}`);
  if (day.reportDue) events.push('Scan report due');
  if (day.review) events.push('Case review');
  return events;
}

/** The line under the header's date: "Today · Dose 6 · Blood and immune tests". */
export function dayLine(day: CalendarDay): string {
  return [...(day.when === 'today' ? ['Today'] : []), ...dayEvents(day)].join(' · ');
}

/** A cell's accessible name: "Friday 18 September 2026, Dose 6, Blood and immune tests". */
export function dayLabel(day: CalendarDay): string {
  return [
    formatDay(day.date, 'spoken'),
    ...(day.when === 'today' ? ['Today'] : []),
    ...dayEvents(day),
  ].join(', ');
}

/** The grid entry for a calendar day, if it is in range. */
export function dayAt(model: CalendarModel, date: string): CalendarDay | undefined {
  return model.days[daysBetween(model.start, date)];
}
