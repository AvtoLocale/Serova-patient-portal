import { Stat, StatLabel, StatNote, StatUnit, StatValue } from '@/components/ui/Stat';
import { blood } from '@/lib/case';
import { formatDay } from '@/lib/dates';
import { bloodFigure, doseCount, nextUp } from '@/lib/overview';

// A row of figures split by hairlines. On phones they stack, split by rules above.
const figure =
  'flex-1 max-w-70 border-rule pr-4 not-last:border-r max-md:max-w-none max-md:py-6 max-md:pr-0 max-md:not-last:border-r-0 max-md:not-first:border-t max-md:first:pt-0 max-md:last:pb-0';

/**
 * Three figures under the feed: the next meeting or dose, how far through the
 * doses Gordon is, and the latest blood result. The charts behind the blood
 * figure live on Results.
 */
export function Stats() {
  const next = nextUp();
  const doses = doseCount();
  const result = bloodFigure();

  return (
    <section
      className="flex items-stretch gap-8 py-12 max-md:flex-col max-md:gap-0 max-md:py-8"
      aria-labelledby="stats-title"
    >
      <h2 id="stats-title" className="sr-only">
        At a glance
      </h2>

      <Stat className={figure}>
        <StatLabel>Next up</StatLabel>
        {next ? (
          <>
            <StatValue>
              {Number(next.date.slice(8))}
              <StatUnit>{formatDay(next.date, 'month')}</StatUnit>
            </StatValue>
            <StatNote>{next.label}</StatNote>
          </>
        ) : (
          <StatNote>Nothing planned yet</StatNote>
        )}
      </Stat>

      <Stat className={figure}>
        <StatLabel>Doses</StatLabel>
        <StatValue>
          {doses.given}
          <StatUnit>of {doses.total}</StatUnit>
        </StatValue>
        {doses.next && (
          <StatNote>
            Next <span className="text-ink">{formatDay(doses.next, 'long')}</span>
          </StatNote>
        )}
      </Stat>

      <Stat className={figure}>
        <StatLabel>{blood.label}</StatLabel>
        {result ? (
          <>
            <StatValue>
              {result.value}
              <StatUnit>{blood.unit}</StatUnit>
            </StatValue>
            {result.change ? (
              <StatNote>
                <span className="text-ink">
                  {result.change.arrow}
                  {result.change.amount}
                </span>{' '}
                since last test
              </StatNote>
            ) : result.latestBelow ? (
              <StatNote>Below what the test can detect</StatNote>
            ) : result.previousBelow ? (
              <StatNote>Last test was below detection</StatNote>
            ) : null}
          </>
        ) : (
          <StatNote>No results yet</StatNote>
        )}
      </Stat>
    </section>
  );
}
