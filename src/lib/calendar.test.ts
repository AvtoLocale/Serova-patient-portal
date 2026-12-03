import { describe, expect, it } from 'vitest';
import {
  buildCalendar,
  dayAt,
  dayEvents,
  dayLabel,
  dayLine,
  sourceFromCase,
  treatmentWeek,
  type CalendarSource,
} from './calendar';

const model = buildCalendar(sourceFromCase());

function day(date: string) {
  const found = dayAt(model, date);
  if (!found) throw new Error(`${date} is not in the calendar`);
  return found;
}

describe('calendar range', () => {
  it('runs Mon 25 May to Sun 13 Dec 2026, 29 weeks, for this record', () => {
    expect(model.start).toBe('2026-05-25');
    expect(model.end).toBe('2026-12-13');
    expect(model.weeks).toBe(29);
    expect(model.days).toHaveLength(29 * 7);
    expect(model.days[0]!.weekday).toBe(0);
    expect(model.days[model.days.length - 1]!.weekday).toBe(6);
  });

  it('is derived from the events, not fixed', () => {
    const source: CalendarSource = {
      today: '2026-03-04',
      firstDoseDate: '2026-03-04',
      doses: [
        { number: 1, date: '2026-03-04', status: 'given' },
        { number: 2, date: '2026-03-18', status: 'planned' },
      ],
      bloodDates: ['2026-03-02'],
      immuneDates: [],
      scans: [],
      reportDue: null,
      review: null,
    };
    const small = buildCalendar(source);
    // Earliest event Mon 2 Mar; last event Wed 18 Mar, plus a week to Sun 29 Mar.
    expect(small.start).toBe('2026-03-02');
    expect(small.end).toBe('2026-03-29');
    expect(small.weeks).toBe(4);
  });

  it('always includes today, even with nothing around it', () => {
    const small = buildCalendar({
      today: '2026-04-15',
      firstDoseDate: null,
      doses: [{ number: 1, date: '2026-03-04', status: 'given' }],
      bloodDates: [],
      immuneDates: [],
      scans: [],
      reportDue: null,
      review: null,
    });
    expect(small.days[small.todayIndex]!.date).toBe('2026-04-15');
    expect(small.treatmentWeek).toBeNull();
  });
});

describe('today and treatment week', () => {
  it('uses as_of as today', () => {
    expect(model.today).toBe('2026-10-30');
    expect(model.days[model.todayIndex]!.date).toBe('2026-10-30');
    expect(day('2026-10-30').when).toBe('today');
    expect(day('2026-10-29').when).toBe('past');
    expect(day('2026-10-31').when).toBe('future');
  });

  it('counts week 21 of treatment from the first dose', () => {
    expect(model.treatmentWeek).toBe(21);
    expect(treatmentWeek('2026-06-12', '2026-06-12')).toBe(1);
    expect(treatmentWeek('2026-06-12', '2026-06-18')).toBe(1);
    expect(treatmentWeek('2026-06-12', '2026-06-19')).toBe(2);
    expect(treatmentWeek('2026-06-12', '2026-06-11')).toBeNull();
  });
});

describe('days', () => {
  it('puts each day in its week and weekday', () => {
    const dose6 = day('2026-09-18');
    expect(dose6.weekday).toBe(4);
    expect(dose6.week).toBe(16);
  });

  it('marks given and planned doses', () => {
    expect(day('2026-09-18').dose).toEqual({ number: 6, planned: false });
    expect(day('2026-11-06').dose).toEqual({ number: 7, planned: true });
    expect(day('2026-12-04').dose).toEqual({ number: 8, planned: true });
  });

  it('marks test days, scans, the report due day and the case review', () => {
    expect(day('2026-09-04')).toMatchObject({ blood: true, immune: false });
    expect(day('2026-07-10')).toMatchObject({ blood: false, immune: true });
    expect(day('2026-05-26').scan).toEqual({ type: 'CT', requested: false });
    expect(day('2026-10-27').scan).toEqual({ type: 'CT', requested: true });
    expect(day('2026-11-03').reportDue).toBe(true);
    expect(day('2026-11-05').review).toBe(true);
  });
});

describe('words', () => {
  it('names what happens on a day', () => {
    expect(dayEvents(day('2026-09-18'))).toEqual(['Dose 6', 'Blood and immune tests']);
    expect(dayEvents(day('2026-07-10'))).toEqual(['Dose 3', 'Immune test']);
    expect(dayEvents(day('2026-09-04'))).toEqual(['Blood test']);
    expect(dayEvents(day('2026-11-06'))).toEqual(['Dose 7, planned']);
    expect(dayEvents(day('2026-08-18'))).toEqual(['CT scan']);
    expect(dayEvents(day('2026-10-27'))).toEqual(['CT scan, report requested']);
    expect(dayEvents(day('2026-11-03'))).toEqual(['Scan report due']);
    expect(dayEvents(day('2026-11-05'))).toEqual(['Case review']);
    expect(dayEvents(day('2026-10-01'))).toEqual([]);
  });

  it('writes the header line, with Today first', () => {
    expect(dayLine(day('2026-10-30'))).toBe('Today');
    expect(dayLine(day('2026-09-18'))).toBe('Dose 6 · Blood and immune tests');
    expect(dayLine(day('2026-10-01'))).toBe('');
  });

  it('gives each cell a full spoken label', () => {
    expect(dayLabel(day('2026-09-18'))).toBe(
      'Friday 18 September 2026, Dose 6, Blood and immune tests',
    );
    expect(dayLabel(day('2026-10-30'))).toBe('Friday 30 October 2026, Today');
    expect(dayLabel(day('2026-10-01'))).toBe('Thursday 1 October 2026');
  });

  it('never carries a result value', () => {
    const text = model.days.map((d) => dayLabel(d)).join(' ');
    expect(text).not.toMatch(/ppm|126|74/);
  });
});

describe('labels and fold', () => {
  it('names each month over its first full week, skipping the partial May', () => {
    expect(model.months.map((m) => m.week)).toEqual([1, 6, 10, 15, 19, 23, 28]);
    expect(model.months[0]!.label).toBe('Jun');
    expect(model.months[model.months.length - 1]!.label).toBe('Dec');
  });

  it('folds phones to the week of the last given dose', () => {
    expect(model.foldWeek).toBe(16);
    expect(model.givenDoses).toBe(6);
    expect(model.firstDoseDate).toBe('2026-06-12');
  });
});
