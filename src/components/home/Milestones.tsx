import type { CSSProperties } from 'react';
import { cn } from '@/components/ui/cn';
import { milestones } from '@/lib/case';
import { formatDay } from '@/lib/dates';

/**
 * How the case got here, from the record's milestones: one row of steps
 * joined by a hairline, read left to right. A completed step is a filled
 * dot; a planned one is an outline, like a planned dose on the calendar.
 * On narrow screens the row turns into a list read top to bottom.
 */
export function Milestones() {
  const steps = [...milestones].sort((a, b) => a.date.localeCompare(b.date));

  return (
    <section className="flex flex-col gap-6 pt-12" aria-labelledby="milestones-title">
      <h2 id="milestones-title" className="text-control leading-[calc(24/14)]">
        Your case so far
      </h2>
      <ol
        className="grid grid-cols-[repeat(var(--steps),minmax(0,1fr))] max-lg:flex max-lg:flex-col"
        style={{ '--steps': steps.length } as CSSProperties}
      >
        {steps.map((step) => {
          const planned = step.status !== 'completed';
          return (
            <li key={step.id} className="group flex min-w-0 flex-col gap-3 max-lg:flex-row max-lg:gap-4">
              {/* The dot, then the line that runs into the next step's dot. In the
                  vertical list a short piece above the dot closes the join. */}
              <span
                className="flex items-center after:h-px after:flex-auto after:bg-rule-strong group-last:after:hidden max-lg:flex-col max-lg:before:h-1 max-lg:before:w-px max-lg:before:flex-none max-lg:before:bg-rule-strong max-lg:group-first:before:bg-transparent max-lg:after:h-auto max-lg:after:w-px"
                aria-hidden="true"
              >
                <span
                  className={cn(
                    'size-2.5 flex-none rounded-full',
                    planned ? 'inset-ring inset-ring-schedule' : 'bg-schedule',
                  )}
                />
              </span>
              <span className="flex min-w-0 flex-col gap-1 pr-4 max-lg:pr-0 max-lg:pb-5 max-lg:group-last:pb-0">
                <span className="text-control leading-[1.3] text-pretty">{step.label}</span>
                <span className="text-label leading-[1.35] text-ink-muted">
                  {formatDay(step.date)}
                  {planned && ', planned'}
                </span>
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
