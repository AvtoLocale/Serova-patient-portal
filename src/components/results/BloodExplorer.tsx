'use client';

import { useState, type ReactNode } from 'react';
import { BloodChart } from '@/components/charts/BloodChart';
import { card } from '@/components/ui/recipes';
import { Stat, StatLabel, StatNote, StatUnit, StatValue } from '@/components/ui/Stat';
import { blood } from '@/lib/case';
import { formatDay } from '@/lib/dates';

const { results, detection_limit: limit, unit } = blood;
const last = results.length - 1;

function changeNote(index: number): ReactNode {
  const result = results[index]!;
  if (index === 0) return 'First test';
  if (result.value === null) return 'Below the detection limit';

  const previous = results[index - 1]!;
  if (previous.value === null) {
    const lastMeasured = results.slice(0, index).findLast((r) => r.value !== null);
    return lastMeasured
      ? `First measurable result since ${formatDay(lastMeasured.date)}`
      : 'First measurable result';
  }

  const difference = result.value - previous.value;
  const amount =
    difference === 0 ? 'No change' : `${difference > 0 ? '↑' : '↓'}${Math.abs(difference)}`;
  return (
    <>
      <span className="text-ink">{amount}</span>{' '}
      {index === last ? 'since last test' : `since ${formatDay(previous.date)}`}
    </>
  );
}

/**
 * The blood header figure and the chart below it, sharing one test. Scrubbing
 * the chart changes the figure; leaving it goes back to the latest test.
 */
export function BloodExplorer({ text, more }: { text: ReactNode; more: ReactNode }) {
  const [active, setActive] = useState(last);
  const result = results[active]!;

  return (
    <>
      {/* A big number on the left, what it means on the right, split by a
          hairline. Stacks before the scrubbed note runs out of room on one line. */}
      <div className="grid grid-cols-[var(--lead-col)_minmax(0,1fr)] items-end gap-x-12 max-lg:grid-cols-[1fr] max-lg:gap-y-6">
        {/* The figure changes while the chart is scrubbed. Every line keeps one
            height so nothing around it moves. */}
        <Stat
          className="border-r border-rule pr-12 *:whitespace-nowrap *:tabular-nums max-lg:border-r-0 max-lg:border-b max-lg:pr-0 max-lg:pb-6"
          aria-live="polite"
          aria-atomic="true"
        >
          <StatLabel className="h-[1.25em]">
            {active === last ? blood.label : formatDay(result.date, 'long')}
          </StatLabel>
          <StatValue className="h-[0.75em] flex-nowrap text-blood">
            {result.value ?? `<${limit}`}
            <StatUnit>{unit}</StatUnit>
          </StatValue>
          <StatNote className="h-[calc(22em/15)]">{changeNote(active)}</StatNote>
        </Stat>
        {text}
      </div>

      <div className={card({ size: 'roomy', bleed: true }, 'flex flex-col gap-6 *:min-w-0')}>
        <BloodChart active={active} onActive={setActive} />
        {more}
      </div>
    </>
  );
}
