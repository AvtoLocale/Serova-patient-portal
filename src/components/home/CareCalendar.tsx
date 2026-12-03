'use client';

import Link from 'next/link';
import {
  useId,
  useState,
  type CSSProperties,
  type FocusEvent,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import { cn } from '@/components/ui/cn';
import { card } from '@/components/ui/recipes';
import { buildCalendar, dayLabel, dayLine, sourceFromCase, type CalendarDay } from '@/lib/calendar';
import { formatDay } from '@/lib/dates';
import { useRequestState } from '@/lib/request/store';

const model = buildCalendar(sourceFromCase());
const todayWeek = model.days[model.todayIndex]!.week;

const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

// Miniatures of the cells they name. "Report due" is last and is listed only
// while the request is open, like its cell.
const key = [
  { kind: 'dose', label: 'Dose', swatch: 'bg-schedule' },
  { kind: 'planned', label: 'Planned dose', swatch: 'bg-transparent inset-ring inset-ring-schedule' },
  {
    kind: 'test',
    label: 'Blood or immune test',
    swatch: 'after:size-1.5 after:rounded-full after:bg-schedule',
  },
  {
    kind: 'scan',
    label: 'Scan',
    swatch: 'after:size-1.5 after:rounded-full after:inset-ring after:inset-ring-schedule',
  },
  { kind: 'review', label: 'Case review', swatch: 'bg-transparent inset-ring inset-ring-ink' },
  { kind: 'due', label: 'Report due', swatch: 'bg-urgent' },
];

const headLine =
  'text-body leading-[calc(22/15)] whitespace-nowrap text-pretty text-ink-muted';

// Outlines are inset rings so no state changes a cell's size. The selected
// day gets a ring outside the cell with a white gap, so it reads apart from
// the planned-dose and case-review outlines it may sit on.
const cell =
  'relative grid aspect-square min-w-0 place-items-center rounded-cell bg-cell text-small leading-none text-schedule tabular-nums animate-cell-in [animation-delay:var(--delay,0ms)] focus-visible:z-2 motion-reduce:animate-none max-2xl:text-[11px] max-lg:text-small';
const selectedRing = 'z-1 ring-[1.5px] ring-ink ring-offset-2 ring-offset-raised';

const doses = {
  given: 'bg-schedule text-raised',
  // Provisional: an outline, never a filled square.
  planned: 'bg-transparent inset-ring inset-ring-schedule',
};
const frames = {
  review: 'bg-transparent inset-ring inset-ring-ink',
  // The one filled orange day. It is also the way into the request.
  due: 'bg-urgent text-urgent-ink',
};
const marks = {
  test: 'bg-schedule',
  scan: 'inset-ring inset-ring-schedule',
  'scan-open': 'inset-ring inset-ring-urgent',
};

type CellState = {
  dose?: keyof typeof doses;
  frame?: keyof typeof frames;
  mark?: keyof typeof marks;
};

// Cells fade in week by week up to today, then the weeks still to come.
const STEP = 14;
function fadeDelay(day: CalendarDay): number {
  if (day.when !== 'future') return day.week * STEP;
  return (todayWeek + 1) * STEP + 180 + (day.week - todayWeek) * STEP;
}

/** The requested scan's dot is orange only while the request is open. */
function cellState(day: CalendarDay, requestOpen: boolean): CellState {
  // A dose square wins over anything drawn inside the cell.
  if (day.dose) return { dose: day.dose.planned ? 'planned' : 'given' };
  return {
    frame: day.review ? 'review' : day.reportDue ? 'due' : undefined,
    mark: day.scan
      ? day.scan.requested && requestOpen
        ? 'scan-open'
        : 'scan'
      : day.blood || day.immune
        ? 'test'
        : undefined,
  };
}

/**
 * The treatment as a week-by-day grid, read left to right: what has happened
 * and what is coming. Dates only; the results themselves live on Results.
 *
 * The header describes the outlined cell, which is today until a day is
 * hovered, tapped or focused. On phones the grid turns sideways, weeks become
 * rows, and the weeks before the last given dose fold into one line.
 */
export function CareCalendar() {
  const [selected, setSelected] = useState<number | null>(null);
  const [tabStop, setTabStop] = useState(model.todayIndex);
  const [expanded, setExpanded] = useState(false);
  const titleId = useId();
  const gridId = useId();
  const hintId = useId();

  // Null until stored state is read. The due day waits for it, so a patient
  // who has already responded never sees it flash. Once a response is sent
  // there is nothing left to be due: the day, its header line, its label and
  // its key entry all go.
  const request = useRequestState();
  const requestOpen = request !== null && request.submission === null;
  const days = requestOpen
    ? model.days
    : model.days.map((day) => (day.reportDue ? { ...day, reportDue: false } : day));

  const shown = days[selected ?? model.todayIndex]!;
  const firstRow = expanded ? 0 : model.foldWeek;
  const firstRowIsMonth = model.months.some((month) => month.week === firstRow);

  const choose = (index: number) => {
    setSelected(index);
    setTabStop(index);
  };

  const onLeave = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse') setSelected(null);
  };

  // Tabbing out returns the header to today. A tap elsewhere on a phone moves
  // focus nowhere in particular, so the tapped day stays.
  const onBlur = (event: FocusEvent<HTMLDivElement>) => {
    const next = event.relatedTarget;
    if (next instanceof Node && !event.currentTarget.contains(next)) setSelected(null);
  };

  // Arrow keys follow the layout on screen: across is a week on desktop and a
  // day on phones. Up and down stay inside the week the other way round.
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const index = Number((event.target as HTMLElement).dataset.index);
    if (Number.isNaN(index)) return;
    const columns = getComputedStyle(event.currentTarget).gridAutoFlow.startsWith('column');
    const across = columns ? 7 : 1;
    const down = columns ? 1 : 7;
    const weekStart = index - (index % 7);

    let next: number;
    switch (event.key) {
      case 'ArrowRight':
        next = index + across;
        break;
      case 'ArrowLeft':
        next = index - across;
        break;
      case 'ArrowDown':
        next = index + down;
        break;
      case 'ArrowUp':
        next = index - down;
        break;
      case 'Home':
        next = weekStart;
        break;
      case 'End':
        next = weekStart + 6;
        break;
      default:
        return;
    }
    event.preventDefault();
    const leavesWeek = Math.abs(next - index) === 1 && Math.floor(next / 7) !== Math.floor(index / 7);
    if (next < 0 || next >= model.days.length || leavesWeek) return;
    event.currentTarget.querySelector<HTMLElement>(`[data-index="${next}"]`)?.focus();
  };

  const toggleFold = () => {
    if (expanded && tabStop < model.foldWeek * 7) setTabStop(model.todayIndex);
    setExpanded((open) => !open);
  };

  return (
    <section className={card({ bleed: true }, 'flex flex-col gap-4')} aria-labelledby={titleId}>
      <h2 id={titleId} className="sr-only">
        Treatment calendar
      </h2>

      {/* Not a live region: it changes on hover, and each cell already
          carries its full label for screen readers. A fixed height, so
          hovering never makes the grid jump. */}
      <div className="flex flex-col gap-0.5">
        <div className="flex items-center justify-between gap-4 max-lg:flex-wrap max-lg:gap-y-0">
          <p className="text-intro whitespace-nowrap">
            {formatDay(shown.date, 'weekdayShort')}
          </p>
          {model.treatmentWeek !== null && (
            <p className={headLine}>
              Week <span className="text-ink">{model.treatmentWeek}</span> of treatment
            </p>
          )}
        </div>
        <p className={cn(headLine, 'h-5.5 overflow-hidden text-ellipsis')}>
          {dayLine(shown)}
        </p>
      </div>

      {/* Weekday labels on the left, month labels above, weeks as columns.
          On phones it turns sideways: weeks become rows and the days of the
          week columns. The same cells reflow, so there is one grid for
          assistive tech and tab order. */}
      <div
        className="grid grid-cols-[32px_minmax(0,1fr)] gap-x-4 gap-y-1 max-2xl:grid-cols-[28px_minmax(0,1fr)] max-2xl:gap-x-3 max-lg:max-w-110 max-lg:grid-cols-[32px_minmax(0,1fr)]"
        style={
          {
            '--weeks': model.weeks,
            '--rows': model.weeks - firstRow,
          } as CSSProperties
        }
      >
        {model.foldWeek > 0 && model.firstDoseDate && (
          <button
            type="button"
            className="col-2 row-1 mb-1 hidden min-h-10 items-center rounded-cell bg-cell px-3 text-left text-small leading-normal text-ink-muted max-lg:flex"
            aria-expanded={expanded}
            aria-controls={gridId}
            onClick={toggleFold}
          >
            {model.givenDoses} {model.givenDoses === 1 ? 'dose' : 'doses'} since{' '}
            {formatDay(model.firstDoseDate)} ·{' '}
            <span className="ml-[0.3em] text-ink underline decoration-1 underline-offset-[0.2em]">
              {expanded ? 'show less' : 'show all'}
            </span>
          </button>
        )}

        <div
          className="col-2 row-1 grid grid-cols-[repeat(var(--weeks),minmax(0,1fr))] gap-x-1 text-small text-ink-muted max-2xl:gap-x-[3px] max-lg:col-1 max-lg:row-3 max-lg:grid-cols-none max-lg:grid-rows-[repeat(var(--rows),minmax(0,1fr))] max-lg:items-center max-lg:gap-x-0 max-lg:gap-y-1"
          aria-hidden="true"
        >
          {/* Each name starts over its column and runs into the next ones. */}
          {model.months.map((month) => (
            <span
              key={month.week}
              className={cn(
                'col-(--col) row-1 whitespace-nowrap max-lg:col-1 max-lg:row-(--row)',
                month.week < firstRow && 'max-lg:hidden',
              )}
              style={{ '--col': month.week + 1, '--row': month.week - firstRow + 1 } as CSSProperties}
            >
              {month.label}
            </span>
          ))}
          {!firstRowIsMonth && (
            <span
              className="hidden whitespace-nowrap max-lg:col-1 max-lg:row-(--row) max-lg:block"
              style={{ '--row': 1 } as CSSProperties}
            >
              {formatDay(model.days[firstRow * 7]!.date, 'month')}
            </span>
          )}
        </div>

        <div
          className="col-1 row-2 grid grid-rows-7 items-center gap-y-1 text-small text-ink-muted max-2xl:gap-y-[3px] max-lg:col-2 max-lg:grid-cols-7 max-lg:grid-rows-none max-lg:gap-x-1 max-lg:gap-y-0 max-lg:text-center"
          aria-hidden="true"
        >
          {weekdays.map((name) => (
            <span key={name}>
              <span className="max-lg:hidden">{name}</span>
              <span className="hidden max-lg:inline">{name.charAt(0)}</span>
            </span>
          ))}
        </div>

        <div
          id={gridId}
          role="group"
          aria-label={`Days from ${formatDay(model.start)} to ${formatDay(model.end, 'full')}`}
          aria-describedby={hintId}
          className="col-2 row-2 grid grid-flow-col grid-cols-[repeat(var(--weeks),minmax(0,1fr))] grid-rows-[repeat(7,auto)] gap-1 max-2xl:gap-[3px] max-lg:row-3 max-lg:grid-flow-row max-lg:grid-cols-7 max-lg:grid-rows-none max-lg:gap-1"
          onKeyDown={onKeyDown}
          onPointerLeave={onLeave}
          onBlur={onBlur}
        >
          {days.map((day, index) => {
            const state = cellState(day, requestOpen);
            const shared = {
              className: cn(
                cell,
                day.when === 'future' && 'bg-cell-future',
                state.dose && doses[state.dose],
                state.frame && frames[state.frame],
                index === (selected ?? model.todayIndex) && selectedRing,
                !expanded && day.week < model.foldWeek && 'max-lg:hidden',
              ),
              'data-index': index,
              'aria-current': day.when === 'today' ? ('date' as const) : undefined,
              tabIndex: index === tabStop ? 0 : -1,
              style: { '--delay': `${fadeDelay(day)}ms` } as CSSProperties,
              onPointerEnter: (event: PointerEvent<HTMLElement>) =>
                event.pointerType === 'mouse' && setSelected(index),
              onFocus: () => choose(index),
            };
            const inside = day.dose ? (
              day.dose.number
            ) : state.mark ? (
              <span className={cn('aspect-square w-[37.5%] rounded-full', marks[state.mark])} />
            ) : null;

            // The due day is only here while the request is open, and it
            // links to the request. Every other day is a button that selects.
            if (day.reportDue) {
              return (
                <Link
                  key={day.date}
                  href="/request"
                  aria-label={`${dayLabel(day)}. Respond to the request.`}
                  {...shared}
                >
                  {inside}
                </Link>
              );
            }
            return (
              <button
                key={day.date}
                type="button"
                aria-label={dayLabel(day)}
                {...shared}
                onClick={() => choose(index)}
              >
                {inside}
              </button>
            );
          })}
        </div>
        <p id={hintId} className="sr-only">
          Arrow keys move between days.
        </p>
      </div>

      <ul
        className="mt-2 flex flex-wrap gap-x-4 gap-y-2 pl-12 text-small text-ink-muted max-2xl:pl-10 max-lg:pl-0"
        aria-label="Key"
      >
        {key.filter((item) => item.kind !== 'due' || requestOpen).map((item) => (
          <li key={item.kind} className="flex items-center gap-2 whitespace-nowrap">
            <span
              className={cn(
                'grid size-4 flex-none place-items-center rounded-[2px] bg-cell',
                item.swatch,
              )}
              aria-hidden="true"
            />
            {item.label}
          </li>
        ))}
      </ul>
    </section>
  );
}
