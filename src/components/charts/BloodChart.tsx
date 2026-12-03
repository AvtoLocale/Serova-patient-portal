'use client';

import { scaleLinear } from 'd3-scale';
import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { blood } from '@/lib/case';
import { dayToTime, formatDay } from '@/lib/dates';
import { monthLabel, monthStarts, useWidth } from './useWidth';

const NOON = 12 * 3_600_000;
const DOMAIN_TOP = 700;
const GRID = [0, 50, 200, 400, 600];
/** Gridline labels closer than this are nudged apart. The lines themselves never move. */
const LABEL_GAP = 14;
const margin = { top: 32, right: 70, bottom: 40, left: 0 };
const chartLabel = 'text-small fill-ink-muted';

const atNoon = (day: string) => dayToTime(day) + NOON;
const xDomain = [atNoon('2026-05-18'), atNoon('2026-11-02')] as const;

function useNarrow(): boolean {
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const query = window.matchMedia('(max-width: 599px)');
    const update = () => setNarrow(query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  return narrow;
}

type BloodChartProps = {
  /** Index of the test the header is showing. */
  active: number;
  onActive: (index: number) => void;
};

/**
 * Tumor DNA in blood over time, as an area chart that scrubs.
 *
 * Draws below the detection limit have no number, so they are never plotted
 * at zero and no line runs to or from them. They sit as open marks in the
 * middle of the band the test can't measure. Each run of measured draws gets
 * its own line and area.
 */
export function BloodChart({ active, onActive }: BloodChartProps) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const narrow = useNarrow();
  const svgRef = useRef<SVGSVGElement>(null);
  const gradientId = `blood-area-${useId().replace(/[^a-zA-Z0-9-]/g, '')}`;
  const [hovering, setHovering] = useState(false);
  const [focused, setFocused] = useState(false);
  const [touched, setTouched] = useState(false);

  const { results, detection_limit: limit, unit } = blood;
  const last = results.length - 1;
  const height = Math.round(width / (narrow ? 1.6 : 2.5));
  const plotRight = Math.max(width - margin.right, margin.left + 1);

  const x = scaleLinear().domain(xDomain).range([margin.left, plotRight]);
  const y = scaleLinear()
    .domain([0, DOMAIN_TOP])
    .range([height - margin.bottom, margin.top]);
  const base = y(0);

  const points = results.map((result) => ({
    ...result,
    cx: x(atNoon(result.date)),
    // A placement mid-band, not a value.
    cy: result.value === null ? y(limit / 2) : y(result.value),
  }));

  const runs: (typeof points)[] = [];
  points.forEach((point, i) => {
    if (point.value === null) return;
    if (i > 0 && points[i - 1]!.value !== null) runs[runs.length - 1]!.push(point);
    else runs.push([point]);
  });

  let floor = Infinity;
  const gridLabels = GRID.map((value) => {
    const labelY = Math.min(y(value), floor - LABEL_GAP);
    floor = labelY;
    return { value, labelY };
  });

  const months = monthStarts(xDomain[0], xDomain[1]).filter((_, i) => !narrow || i % 2 === 0);

  // A tap keeps its test until the next tap lands somewhere else.
  useEffect(() => {
    if (!touched) return;
    const release = (event: globalThis.PointerEvent) => {
      if (svgRef.current?.contains(event.target as Node)) return;
      setTouched(false);
      onActive(last);
    };
    document.addEventListener('pointerdown', release);
    return () => document.removeEventListener('pointerdown', release);
  }, [touched, last, onActive]);

  const nearest = (clientX: number) => {
    const left = svgRef.current?.getBoundingClientRect().left ?? 0;
    const pointer = clientX - left;
    let best = 0;
    points.forEach((point, i) => {
      if (Math.abs(point.cx - pointer) < Math.abs(points[best]!.cx - pointer)) best = i;
    });
    return best;
  };

  const scrub = (event: PointerEvent<SVGSVGElement>) => {
    if (event.pointerType === 'touch') setTouched(true);
    else setHovering(true);
    onActive(nearest(event.clientX));
  };

  const onPointerDown = (event: PointerEvent<SVGSVGElement>) => {
    if (event.pointerType === 'touch') event.currentTarget.setPointerCapture(event.pointerId);
    scrub(event);
  };

  const onPointerMove = (event: PointerEvent<SVGSVGElement>) => {
    if (event.pointerType === 'touch' && event.buttons === 0) return;
    scrub(event);
  };

  const onPointerLeave = (event: PointerEvent<SVGSVGElement>) => {
    if (event.pointerType === 'touch') return;
    setHovering(false);
    if (!focused) onActive(last);
  };

  const onKeyDown = (event: KeyboardEvent<SVGSVGElement>) => {
    const next =
      event.key === 'ArrowLeft'
        ? Math.max(0, active - 1)
        : event.key === 'ArrowRight'
          ? Math.min(last, active + 1)
          : event.key === 'Escape'
            ? last
            : null;
    if (next === null) return;
    event.preventDefault();
    setFocused(true);
    onActive(next);
  };

  const engaged = hovering || focused || touched;

  const summary = results
    .map((r) => `${formatDay(r.date, 'full')}: ${r.value === null ? `under ${limit}` : r.value} ${unit}`)
    .join('. ');

  return (
    <div ref={ref}>
      {width > 0 && (
        <svg
          ref={svgRef}
          width={width}
          height={height}
          viewBox={`0 0 ${width} ${height}`}
          tabIndex={0}
          role="img"
          aria-label={`${blood.label}, ${results.length} tests. ${summary}. Use the left and right arrow keys to step through the tests.`}
          className="block overflow-visible touch-pan-y"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerLeave={onPointerLeave}
          onKeyDown={onKeyDown}
          onFocus={(event) => setFocused(event.currentTarget.matches(':focus-visible'))}
          onBlur={() => {
            setFocused(false);
            if (!hovering && !touched) onActive(last);
          }}
        >
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="var(--color-blood)" stopOpacity={0.26} />
              <stop offset="1" stopColor="var(--color-blood)" stopOpacity={0.02} />
            </linearGradient>
          </defs>

          <rect
            x={margin.left}
            y={y(limit)}
            width={plotRight - margin.left}
            height={base - y(limit)}
            fill="var(--color-blood-band)"
          />

          {GRID.map((value) => (
            <line
              key={value}
              x1={margin.left}
              x2={plotRight}
              y1={y(value)}
              y2={y(value)}
              stroke={value === limit ? 'var(--color-blood-limit)' : 'var(--color-rule)'}
              strokeWidth={1}
              strokeDasharray={value === limit ? '3 4' : undefined}
            />
          ))}

          {gridLabels.map(({ value, labelY }) => (
            <text
              key={value}
              className={chartLabel}
              x={width}
              y={labelY}
              textAnchor="end"
              dominantBaseline="central"
            >
              {value}
            </text>
          ))}

          <text className="text-small fill-blood" x={margin.left} y={y(limit) - 6}>
            Detection limit
          </text>

          {months.map((time) => (
            <text key={time} className={chartLabel} x={x(time)} y={height - 12} textAnchor="middle">
              {monthLabel(time)}
            </text>
          ))}

          {runs.map((run) => (
            <path
              key={`area-${run[0]!.date}`}
              d={`M${run[0]!.cx},${base}${run.map((p) => `L${p.cx},${p.cy}`).join('')}L${run[run.length - 1]!.cx},${base}Z`}
              fill={`url(#${gradientId})`}
            />
          ))}

          {runs.map((run) => (
            <path
              key={`line-${run[0]!.date}`}
              d={run.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.cx},${p.cy}`).join('')}
              fill="none"
              stroke="var(--color-blood)"
              strokeWidth={2}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          ))}

          {engaged && (
            <line
              x1={points[active]!.cx}
              x2={points[active]!.cx}
              y1={margin.top}
              y2={base}
              stroke="var(--color-guide)"
              strokeWidth={1}
            />
          )}

          {points.map((point, i) => {
            const isLatest = i === last;
            const isActive = engaged && i === active;
            const grow = isActive ? 2 : 0;
            if (point.value === null) {
              return (
                <g key={point.date}>
                  <circle
                    cx={point.cx}
                    cy={point.cy}
                    r={4 + grow}
                    fill="var(--color-raised)"
                    stroke="var(--color-blood)"
                    strokeWidth={1.5}
                  />
                  {isActive && (
                    <text className={chartLabel} x={point.cx} y={y(limit) - 6} textAnchor="middle">
                      {`<${limit}`}
                    </text>
                  )}
                </g>
              );
            }
            return (
              <g key={point.date}>
                {isLatest && (
                  <circle
                    cx={point.cx}
                    cy={point.cy}
                    r={12}
                    fill="var(--color-blood)"
                    fillOpacity={0.12}
                  />
                )}
                <circle
                  cx={point.cx}
                  cy={point.cy}
                  r={(isLatest ? 5 : 4) + grow}
                  fill={isLatest ? 'var(--color-raised)' : 'var(--color-blood)'}
                  stroke={isLatest ? 'var(--color-blood)' : undefined}
                  strokeWidth={isLatest ? 2 : undefined}
                />
                {(isLatest || isActive) && (
                  <text
                    className="text-body tabular-nums fill-ink"
                    x={point.cx}
                    y={point.cy - 16}
                    textAnchor="middle"
                  >
                    {point.value}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      )}
    </div>
  );
}
