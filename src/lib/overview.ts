// The figures at the top of Overview, worked out from the record. Pure, so
// each rule can be tested on its own.

import { blood as bloodRecord, doses as doseRecord, milestones as milestoneRecord } from './case';
import { today } from './dates';

type DoseLike = { number: number; date: string; status: string };
type MilestoneLike = { label: string; date: string; status: string };
type BloodLike = { date: string; value: number | null };

export interface NextUp {
  date: string;
  label: string;
}

/**
 * The soonest planned meeting or dose after as_of: a planned milestone such as
 * the case review, or a planned dose. Deadlines like the report due date are
 * not meetings and are left to the feed.
 */
export function nextUp(
  milestones: MilestoneLike[] = milestoneRecord,
  doses: DoseLike[] = doseRecord,
  asOf: string = today,
): NextUp | null {
  const upcoming = [
    // The record says "Next case review"; the stat's label already says "Next up".
    ...milestones
      .filter((m) => m.status === 'planned')
      .map((m) => ({ date: m.date, label: sentenceCase(m.label.replace(/^next\s+/i, '')) })),
    ...doses
      .filter((d) => d.status === 'planned')
      .map((d) => ({ date: d.date, label: `Dose ${d.number}` })),
  ].filter((item) => item.date > asOf);

  // Stable sort: on a tie the milestone, listed first, wins.
  upcoming.sort((a, b) => a.date.localeCompare(b.date));
  return upcoming[0] ?? null;
}

export interface DoseCount {
  given: number;
  total: number;
  /** The next planned dose after as_of. */
  next: string | null;
}

export function doseCount(doses: DoseLike[] = doseRecord, asOf: string = today): DoseCount {
  const next = doses
    .filter((d) => d.status === 'planned' && d.date > asOf)
    .map((d) => d.date)
    .sort()[0];
  return {
    given: doses.filter((d) => d.status === 'given').length,
    total: doses.length,
    next: next ?? null,
  };
}

export interface BloodFigure {
  /** "126", or "<50" when the latest draw was below detection. */
  value: string;
  /** Change since the previous draw, when both have a measured value. */
  change: { arrow: '↑' | '↓' | ''; amount: number } | null;
  latestBelow: boolean;
  previousBelow: boolean;
}

/** The latest draw and how far it moved. Up and down are not good or bad. */
export function bloodFigure(
  results: BloodLike[] = bloodRecord.results,
  detectionLimit: number = bloodRecord.detection_limit,
): BloodFigure | null {
  const sorted = [...results].sort((a, b) => a.date.localeCompare(b.date));
  const latest = sorted[sorted.length - 1];
  if (!latest) return null;
  const previous = sorted[sorted.length - 2];

  let change: BloodFigure['change'] = null;
  if (latest.value !== null && previous && previous.value !== null) {
    const diff = latest.value - previous.value;
    change = { arrow: diff > 0 ? '↑' : diff < 0 ? '↓' : '', amount: Math.abs(diff) };
  }

  return {
    value: latest.value === null ? `<${detectionLimit}` : String(latest.value),
    change,
    latestBelow: latest.value === null,
    previousBelow: Boolean(previous && previous.value === null),
  };
}

export type PartOfDay = 'morning' | 'afternoon' | 'evening';

/** Before 12 is morning, 12 to 17 afternoon, 18 on evening. */
export function partOfDay(hour: number): PartOfDay {
  if (hour < 12) return 'morning';
  if (hour < 18) return 'afternoon';
  return 'evening';
}

function sentenceCase(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
