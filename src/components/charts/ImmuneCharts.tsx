'use client';

import Link from 'next/link';
import { scaleLinear } from 'd3-scale';
import { useId, useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent } from 'react';
import { cn } from '@/components/ui/cn';
import { immune } from '@/lib/case';
import { dayToTime, formatDay } from '@/lib/dates';
import { useWidth } from './useWidth';

const HEIGHT = 110;
const PAD_X = 6;
const BASELINE = HEIGHT - 6;
const GRID = [100, 200];
/** A touch that travels further than this is a scrub, not a tap. */
const DRAG = 8;

const { targets, timepoints } = immune;
const times = timepoints.map((day) => dayToTime(day) + 12 * 3_600_000);

// One scale for every target, so the charts compare by eye.
const y = scaleLinear().domain([0, 240]).range([BASELINE, 0]);

// The figure keeps fixed heights, so scrubbing never moves anything.
const figureValue = 'h-8.5 text-figure leading-8.5 tracking-[-0.04em]';
const figureDate = 'h-4 text-label leading-4 whitespace-nowrap text-ink-muted';

// The arrow is clipped shut, then opens to the right of the gene. The timing
// lives only on hover and focus, so it eases out into place and snaps shut.
const arrowEase =
  'group-hover:duration-300 group-focus-visible:duration-300 group-hover:ease-[cubic-bezier(0,0,0.2,1)] group-focus-visible:ease-[cubic-bezier(0,0,0.2,1)]';
const arrow =
  'inline-grid grid-cols-[0fr] text-control leading-none text-ink group-hover:grid-cols-[1fr] group-focus-visible:grid-cols-[1fr] group-hover:transition-[grid-template-columns] group-focus-visible:transition-[grid-template-columns] motion-reduce:transition-none';

type Target = (typeof targets)[number];

/**
 * One small chart per vaccine target, all on the same scale.
 *
 * A measured zero is a dot on the baseline. A test that wasn't run breaks the
 * line and gets a dashed tick, never a zero. Nothing is classified as
 * responding or not: the record supplies no threshold.
 */
export function ImmuneCharts() {
  return (
    // Four across, then two, then one.
    <ul className="grid grid-cols-4 gap-12 max-xl:grid-cols-2 max-sm:grid-cols-1">
      {targets.map((target) => (
        <li key={target.id} className="flex min-w-0 flex-col">
          <TargetCard target={target} />
        </li>
      ))}
    </ul>
  );
}

/**
 * The whole card links to the gene in the molecular profile. Scrubbing its
 * chart changes only this card's number and date.
 */
function TargetCard({ target }: { target: Target }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [active, setActive] = useState<number | null>(null);
  const gradientId = `immune-area-${useId().replace(/[^a-zA-Z0-9-]/g, '')}`;
  const touch = useRef<{ x: number; dragged: boolean } | null>(null);
  const dragged = useRef(false);

  const series = target.values.map((value, i) => ({ value, date: timepoints[i]!, time: times[i]! }));
  const last = series.length - 1;
  const latest = series.findLastIndex((d) => d.value !== null);
  const shown = series[active ?? latest];
  const missing = series.filter((d) => d.value === null).map((d) => formatDay(d.date));

  const x = scaleLinear()
    .domain([times[0]!, times[last]!])
    .range([PAD_X, Math.max(width - PAD_X, PAD_X + 1)]);

  const points = series.map((d) => ({ ...d, cx: x(d.time), cy: d.value === null ? null : y(d.value) }));
  const runs: { cx: number; cy: number }[][] = [];
  points.forEach((point, i) => {
    if (point.cy === null) return;
    const run = { cx: point.cx, cy: point.cy };
    if (i > 0 && points[i - 1]!.cy !== null) runs[runs.length - 1]!.push(run);
    else runs.push([run]);
  });
  const drawn = runs.filter((run) => run.length > 1);

  const nearest = (event: PointerEvent<SVGSVGElement>) => {
    const pointer = event.clientX - event.currentTarget.getBoundingClientRect().left;
    let best = 0;
    points.forEach((point, i) => {
      if (Math.abs(point.cx - pointer) < Math.abs(points[best]!.cx - pointer)) best = i;
    });
    return best;
  };

  const onPointerDown = (event: PointerEvent<SVGSVGElement>) => {
    if (event.pointerType === 'touch') touch.current = { x: event.clientX, dragged: false };
  };

  const onPointerMove = (event: PointerEvent<SVGSVGElement>) => {
    if (event.pointerType === 'touch') {
      const start = touch.current;
      if (!start) return;
      if (!start.dragged && Math.abs(event.clientX - start.x) < DRAG) return;
      start.dragged = true;
    }
    setActive(nearest(event));
  };

  const onPointerUp = () => {
    dragged.current = touch.current?.dragged ?? false;
    touch.current = null;
  };

  const onPointerLeave = () => setActive(null);

  // A drag that ends on the card would otherwise land as a tap. Any new press
  // starts clean, so a drag that never produced a click can't swallow one.
  const onClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (dragged.current) event.preventDefault();
    dragged.current = false;
  };

  const onKeyDown = (event: KeyboardEvent<HTMLAnchorElement>) => {
    const from = active ?? latest;
    const next =
      event.key === 'ArrowLeft'
        ? Math.max(0, from - 1)
        : event.key === 'ArrowRight'
          ? Math.min(last, from + 1)
          : event.key === 'Escape'
            ? null
            : undefined;
    if (next === undefined) return;
    event.preventDefault();
    setActive(next);
  };

  const latestPoint = series[latest];
  const label = [
    `${target.label}, ${target.gene}.`,
    latestPoint
      ? `Latest ${latestPoint.value} responding T cells per million on ${formatDay(latestPoint.date)}.`
      : 'Not measured yet.',
    missing.length > 0 ? `Not measured on ${missing.join(', ')}.` : '',
    'Opens molecular profile.',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    // The whole card is the link. Its tint reaches past the content into the
    // grid gap, so the content still lines up with the text around the grid.
    <Link
      href={`/profile?gene=${target.ensembl_id}`}
      className="group -m-4 flex flex-col rounded-md p-4 transition-colors hover:bg-lift focus-visible:bg-lift"
      aria-label={label}
      onPointerDownCapture={() => {
        dragged.current = false;
      }}
      onClick={onClick}
      onKeyDown={onKeyDown}
      onBlur={() => setActive(null)}
    >
      <div className="mb-4 flex items-start justify-between gap-2">
        {/* As tall as the number, so the name sits level with it. */}
        <span className="flex h-8.5 min-w-0 items-center gap-2 text-small leading-normal whitespace-nowrap text-ink-muted">
          {target.label}
          <span className="inline-flex min-w-0 items-center">
            <span className="font-mono text-small leading-normal text-ink underline decoration-rule-strong decoration-1 underline-offset-[0.25em]">
              {target.gene}
            </span>
            <span className={cn(arrow, arrowEase)} aria-hidden="true">
              <span className="overflow-hidden">
                <span className="block pl-1.5">→</span>
              </span>
            </span>
          </span>
        </span>
        <span className="flex flex-col items-end tabular-nums" aria-live="polite">
          {shown?.value === null || !shown ? (
            <>
              <span className={`${figureValue} text-ink-muted`}>–</span>
              <span className={figureDate}>
                {shown ? `Not measured ${formatDay(shown.date)}` : ''}
              </span>
            </>
          ) : (
            <>
              <span className={`${figureValue} text-immune`}>{shown.value}</span>
              <span className={figureDate}>{formatDay(shown.date)}</span>
            </>
          )}
        </span>
      </div>

      <div ref={ref}>
        {width > 0 && (
          <svg
            width={width}
            height={HEIGHT}
            viewBox={`0 0 ${width} ${HEIGHT}`}
            aria-hidden="true"
            className="block overflow-visible touch-pan-y"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerLeave={onPointerLeave}
            onPointerCancel={onPointerLeave}
          >
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="var(--color-immune)" stopOpacity={0.28} />
                <stop offset="1" stopColor="var(--color-immune)" stopOpacity={0.02} />
              </linearGradient>
            </defs>

            {GRID.map((value) => (
              <g key={value}>
                <line
                  x1={0}
                  x2={width}
                  y1={y(value)}
                  y2={y(value)}
                  stroke="var(--color-rule)"
                  strokeWidth={1}
                />
                <text className="text-[11px] fill-ink-muted" x={0} y={y(value) - 4}>
                  {value}
                </text>
              </g>
            ))}
            <line
              x1={0}
              x2={width}
              y1={BASELINE}
              y2={BASELINE}
              stroke="var(--color-guide)"
              strokeWidth={1}
            />

            {drawn.map((run) => (
              <path
                key={`area-${run[0]!.cx}`}
                d={`M${run[0]!.cx},${BASELINE}${run.map((p) => `L${p.cx},${p.cy}`).join('')}L${run[run.length - 1]!.cx},${BASELINE}Z`}
                fill={`url(#${gradientId})`}
              />
            ))}
            {drawn.map((run) => (
              <path
                key={`line-${run[0]!.cx}`}
                d={run.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.cx},${p.cy}`).join('')}
                fill="none"
                stroke="var(--color-immune)"
                strokeWidth={2}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            ))}

            {active !== null && (
              <line
                x1={points[active]!.cx}
                x2={points[active]!.cx}
                y1={0}
                y2={BASELINE}
                stroke="var(--color-guide)"
                strokeWidth={1}
              />
            )}

            {points.map((point, i) => {
              if (point.cy === null) {
                return (
                  <line
                    key={point.date}
                    x1={point.cx}
                    x2={point.cx}
                    y1={BASELINE - 18}
                    y2={BASELINE}
                    stroke="var(--color-guide)"
                    strokeWidth={1}
                    strokeDasharray="2 3"
                  />
                );
              }
              const grow = i === active ? 2 : 0;
              return i === latest ? (
                <circle
                  key={point.date}
                  cx={point.cx}
                  cy={point.cy}
                  r={4 + grow}
                  fill="var(--color-raised)"
                  stroke="var(--color-immune)"
                  strokeWidth={2}
                />
              ) : (
                <circle
                  key={point.date}
                  cx={point.cx}
                  cy={point.cy}
                  r={3 + grow}
                  fill="var(--color-immune)"
                />
              );
            })}
          </svg>
        )}
      </div>

      {missing.length > 0 && (
        <p className="mt-2 text-small text-ink-muted">Not measured on {missing.join(', ')}</p>
      )}
    </Link>
  );
}
