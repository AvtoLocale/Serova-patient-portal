// The panels on Results. Charts are open here: someone who came to this page
// came for the measurements. Each chart sits in a full-width white card with
// its raw values and how the test works one click further in, inside the same
// card. The text around the cards keeps the page margin.

import Link from 'next/link';
import { ImmuneCharts } from '@/components/charts/ImmuneCharts';
import { More } from '@/components/More';
import { Panel } from '@/components/shell/Panel';
import { DataTable, Td, Th } from '@/components/ui/DataTable';
import { Notes } from '@/components/ui/Notes';
import { card } from '@/components/ui/recipes';
import { BloodExplorer } from './BloodExplorer';
import { blood, immune, scans } from '@/lib/case';
import { formatDay } from '@/lib/dates';

// Wide enough for the longest scrubbed blood note on one line. The blood lead
// and the scans list both size their first column from it, so they line up.
const leadCol = '[--lead-col:296px] max-lg:[--lead-col:minmax(9rem,0.6fr)]';

const section = 'flex flex-col gap-12';
const text = 'flex flex-col gap-2';
const headline = 'max-w-measure text-intro text-pretty';
const explain = 'max-w-measure leading-[calc(20/15)] text-pretty text-ink-muted';
const data = card({ size: 'roomy', bleed: true }, 'flex flex-col gap-6 *:min-w-0');
// The disclosure under a chart, kept inside the same card.
const more = 'border-t border-rule pt-4';

// ---------------------------------------------------------------- blood

const countWords = ['', 'once', 'twice', 'three times', 'four times'];

/** "Below detection twice, then 74, now 126." built from the results themselves. */
function bloodHeadline(): string {
  const results = blood.results;
  const latest = results[results.length - 1]!;
  const previous = results[results.length - 2];
  const say = (value: number | null) => (value === null ? 'below detection' : String(value));

  if (!previous) return `${say(latest.value)}.`;

  let run = 0;
  for (let i = results.length - 3; i >= 0 && results[i]!.status === 'below_detection'; i -= 1) {
    run += 1;
  }
  const lead = run > 0 ? `Below detection ${countWords[run] ?? `${run} times`}, then ` : 'Last time ';
  const sentence = `${lead}${say(previous.value)}, now ${say(latest.value)}.`;
  return sentence.charAt(0).toUpperCase() + sentence.slice(1);
}

export function BloodPanel() {
  const results = blood.results;

  return (
    <Panel id="blood" title={blood.label} hideTitle>
      <div className={`${section} ${leadCol}`}>
        <BloodExplorer
          text={
            <div className={text}>
              <p className={headline}>{bloodHeadline()}</p>
              <p className={explain}>
                This test counts tumor DNA in your blood, in parts per million. Lower means less was
                found. On its own, the number doesn&rsquo;t show whether treatment is working, so
                your team reads it alongside your scans.
              </p>
            </div>
          }
          more={
            <div className={more}>
              <More show="See the numbers and how the test works" hide="Hide the numbers">
                <DataTable caption="Every blood draw so far">
                  <thead>
                    <tr>
                      <Th scope="col">Date</Th>
                      <Th scope="col" numeric>
                        Tumor DNA
                      </Th>
                    </tr>
                  </thead>
                  <tbody>
                    {results.map((result) => (
                      <tr key={result.date}>
                        <Td>{formatDay(result.date, 'full')}</Td>
                        <Td numeric>
                          {result.value === null
                            ? `Below detection (under ${blood.detection_limit} ${blood.unit})`
                            : `${result.value} ${blood.unit}`}
                        </Td>
                      </tr>
                    ))}
                  </tbody>
                </DataTable>
                <Notes>
                  <li>
                    Below detection means under {blood.detection_limit} {blood.unit}, too little to
                    measure. It isn&rsquo;t zero. Every draw uses the same limit.
                  </li>
                  <li>ppm stands for parts per million.</li>
                </Notes>
              </More>
            </div>
          }
        />
      </div>
    </Panel>
  );
}

// ---------------------------------------------------------------- immune

export function ImmunePanel() {
  const { targets, timepoints } = immune;
  const latestDay = timepoints[timepoints.length - 1]!;

  return (
    <Panel id="immune" title="Immune response to each target" hideTitle>
      <div className={section}>
        <div className={text}>
          <p className={headline}>
            Your T cells respond differently to each of your {targets.length} targets.
          </p>
          <p className={explain}>
            Each chart counts the T cells that responded to one target, per million blood cells,
            over {timepoints.length} tests from {formatDay(timepoints[0]!)} to{' '}
            {formatDay(latestDay)}. A bigger number is a stronger measured response to that target.
            It isn&rsquo;t proof the cancer is clearing.
          </p>
        </div>

        <div className={data}>
          <ImmuneCharts />

          <p className="text-small text-ink-muted">
            All {targets.length} charts share one scale. The number is the latest measurement.
            Each code names the gene that target sits in, and links to your molecular profile.
          </p>

          <div className={more}>
            <More show="See every measurement" hide="Hide the measurements">
              <DataTable caption="Responding T cells per million blood cells">
                <thead>
                  <tr>
                    <Th scope="col">Target</Th>
                    {timepoints.map((day) => (
                      <Th key={day} scope="col" numeric>
                        {formatDay(day)}
                      </Th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {targets.map((target) => (
                    <tr key={target.id}>
                      <Th scope="row">
                        {target.label}{' '}
                        <Link
                          href={`/profile?gene=${target.ensembl_id}`}
                          className="font-mono text-label text-ink-muted underline"
                        >
                          {target.gene}
                        </Link>
                      </Th>
                      {target.values.map((value, i) => (
                        <Td key={timepoints[i]} numeric>
                          {value === null ? (
                            <span className="text-ink-muted">Not measured</span>
                          ) : (
                            value
                          )}
                        </Td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </DataTable>
              <Notes>
                <li>A zero is a real measurement: the test ran and found no responding cells.</li>
                <li>
                  Not measured means there is no result for that target on that day. It isn&rsquo;t
                  a zero.
                </li>
                <li>
                  There is no pass mark. These numbers aren&rsquo;t sorted into responding or not
                  responding.
                </li>
              </Notes>
            </More>
          </div>
        </div>
      </div>
    </Panel>
  );
}

// ---------------------------------------------------------------- scans

/**
 * Submitting the request doesn't change this panel. Until the clinical team
 * reviews a report, the latest scan has no findings to show.
 */
export function ScansPanel() {
  const newestFirst = [...scans].reverse();
  return (
    <Panel id="scans" title="Scans">
      <ul className={`flex flex-col border-t border-rule ${leadCol}`}>
        {newestFirst.map((scan) => (
          // Same columns as the blood lead, so the summaries line up with the text above.
          <li
            key={scan.id}
            className="grid grid-cols-[var(--lead-col)_minmax(0,1fr)] items-baseline gap-x-12 border-b border-rule py-4 max-md:grid-cols-[1fr] max-md:gap-y-0.5"
          >
            <span className="text-ink-muted">
              {formatDay(scan.date)}, {scan.type}
            </span>
            {scan.summary ? (
              <span>{scan.summary}</span>
            ) : (
              <span>
                Report requested. No findings yet.
                <span className="mt-0.5 block text-small text-pretty text-ink-muted">
                  Findings appear here once your clinical team has reviewed the report.
                </span>
              </span>
            )}
          </li>
        ))}
      </ul>
    </Panel>
  );
}
