'use client';

import { Fragment, useState, type CSSProperties, type ReactNode, type Ref } from 'react';
import { cn } from '@/components/ui/cn';
import { card } from '@/components/ui/recipes';
import {
  libraries,
  libraryLetter,
  pct,
  timepointGroups,
  timepointMeaning,
  type GeneRow,
} from '@/lib/genes';

// Shading runs from the card's sunken gray at 80% to slate at 100%. No target
// falls below 85%, so starting at zero would leave every cell the same dark.
const FROM = [236, 236, 232];
const TO = [34, 61, 74];
const FLOOR = 80;
const depth = (p: number) => Math.max(0, Math.min(1, (p - FLOOR) / (100 - FLOOR)));
const shade = (p: number) =>
  `rgb(${FROM.map((v, i) => Math.round(v + (TO[i]! - v) * depth(p))).join(',')})`;
const inkOn = (p: number) => (depth(p) > 0.55 ? 'var(--color-raised)' : 'var(--color-ink)');

const columns = `var(--label-col) ${timepointGroups
  .map((group) => `repeat(${group.libraries.length}, minmax(0, 1fr))`)
  .join(' var(--tp-gap) ')}`;

const reading = 'text-lede';
const context = 'leading-[calc(22/15)] text-pretty text-ink-muted [&_em]:text-ink [&_em]:not-italic';

// The ring sits outside the cell with a white gap, like the calendar's
// selected day, so no state changes a cell's size.
const cell =
  'grid h-12 min-w-0 cursor-default place-items-center rounded-cell text-small leading-none tabular-nums transition-shadow focus-visible:relative focus-visible:z-2 max-md:h-[38px] max-md:text-[11px]';
const ringed = 'relative z-1 shadow-[0_0_0_2px_var(--color-raised),0_0_0_3.5px_var(--color-ink)]';
const ringedOnHover =
  'hover:relative hover:z-1 hover:shadow-[0_0_0_2px_var(--color-raised),0_0_0_3.5px_var(--color-ink)]';

interface Active {
  row: number;
  library: number;
}

/**
 * "How highly did each of my target genes rank in each sample?"
 *
 * Genes by samples. Each cell is the share of that sample's gene records with
 * a lower value than this gene, zeros included; darker ranks higher. Samples are grouped
 * by timepoint but never joined: they differ in tissue and preparation, so a
 * trend across them would be made up.
 */
export function TargetGeneGrid({
  rows,
  linked,
  cardRef,
  children,
}: {
  rows: GeneRow[];
  linked: string | null;
  cardRef?: Ref<HTMLElement>;
  children?: ReactNode;
}) {
  const [active, setActive] = useState<Active | null>(null);
  const lowest = Math.floor(Math.min(...rows.flatMap((row) => row.percentiles)));
  const linkedRow = linked ? rows.find((row) => row.ensemblId === linked) : undefined;

  let read: ReactNode;
  if (active) {
    const row = rows[active.row]!;
    const library = libraries[active.library]!;
    read = (
      <>
        <span className={reading}>
          {row.symbol} in sample {libraryLetter(library)}
        </span>
        <span className={context}>
          Higher than <em>{pct(row.percentiles[active.library]!)}</em> of the{' '}
          {library.records.toLocaleString('en-GB')} gene records in this sample. {library.timepoint},{' '}
          {timepointMeaning[library.timepoint] ?? ''}.
        </span>
      </>
    );
  } else if (linkedRow) {
    read = <RangeReading row={linkedRow} />;
  } else {
    read = (
      <>
        <span className={reading}>All {rows.length} rank high in every sample</span>
        <span className={context}>
          Each is higher than at least <em>{lowest}%</em> of the gene records in its sample.
        </span>
      </>
    );
  }

  // The target-gene card: a reading that follows the pointer, the grid, a
  // footnote, then the next layer behind a hairline. Slate is the only data
  // color.
  return (
    <section
      ref={cardRef}
      className={card(
        { bleed: true },
        'flex flex-col gap-6 scroll-mt-[calc(var(--spacing-header)_+_16px)] *:min-w-0',
      )}
      aria-label="How highly your target genes ranked in each sample"
    >
      {/* Changes on hover and focus, then returns to the summary. A fixed
          height so the chart below never jumps. */}
      <p className="flex min-h-12 max-w-[64ch] flex-col gap-0.5 max-md:min-h-23" aria-live="polite">
        {read}
      </p>

      {/* Gene names, then one column per sample. A wider empty column marks a
          change of timepoint; nothing connects across it. */}
      <div
        className="grid grid-cols-(--columns) items-center gap-1 [--label-col:7rem] [--tp-gap:clamp(8px,2vw,24px)] max-md:gap-[3px] max-md:[--label-col:4.25rem]"
        style={{ '--columns': columns } as CSSProperties}
        onMouseLeave={() => setActive(null)}
      >
        <div />
        {timepointGroups.map((group, g) => (
          <Fragment key={group.timepoint}>
            {g > 0 && <div />}
            <div
              className="border-b border-rule pb-1.5 text-center font-mono text-label text-ink-muted"
              style={{ gridColumn: `span ${group.libraries.length}` }}>
              {group.timepoint}
            </div>
          </Fragment>
        ))}

        <div />
        {timepointGroups.map((group, g) => (
          <Fragment key={group.timepoint}>
            {g > 0 && <div />}
            {group.libraries.map((library) => (
              <div
                key={library.id}
                className="pt-1.5 pb-1 text-center text-small leading-normal text-ink-muted"
                title={library.label}
              >
                {libraryLetter(library)}
              </div>
            ))}
          </Fragment>
        ))}

        {rows.map((row, r) => (
          <Fragment key={row.ensemblId}>
            <div className="flex min-w-0 flex-col pr-2">
              <span
                className={cn(
                  'leading-[1.3] wrap-anywhere',
                  row.ensemblId === linked && 'underline decoration-1 underline-offset-[0.25em]',
                )}
              >
                {row.symbol}
              </span>
              <span className="text-small text-ink-muted max-md:hidden">{row.targetLabel}</span>
            </div>
            {timepointGroups.map((group, g) => (
              <Fragment key={group.timepoint}>
                {g > 0 && <div />}
                {group.libraries.map((library) => {
                  const l = libraries.indexOf(library);
                  const p = row.percentiles[l]!;
                  const isActive = active?.row === r && active.library === l;
                  return (
                    <button
                      key={library.id}
                      type="button"
                      className={cn(cell, isActive ? ringed : ringedOnHover)}
                      style={{ background: shade(p), color: inkOn(p) }}
                      aria-label={`${row.symbol} in sample ${libraryLetter(library)}: higher than ${pct(p)} of gene records in that sample`}
                      onMouseEnter={() => setActive({ row: r, library: l })}
                      onFocus={() => setActive({ row: r, library: l })}
                      onBlur={() => setActive(null)}
                    >
                      {Math.floor(p)}
                    </button>
                  );
                })}
              </Fragment>
            ))}
          </Fragment>
        ))}
      </div>

      <p className="max-w-[72ch] text-small text-pretty text-ink-muted">
        Darker means the gene ranks higher in that sample. Shading starts at {FLOOR}%; none of your
        targets falls below {lowest}%. Samples were prepared differently, so compare within a sample,
        not across them.
      </p>

      {/* The disclosure under the chart, kept inside the same card. */}
      {children && <div className="border-t border-rule pt-4">{children}</div>}
    </section>
  );
}

/** "TP53: higher than 75–96% of genes, depending on the sample." */
function RangeReading({ row }: { row: GeneRow }) {
  const lo = Math.floor(Math.min(...row.percentiles));
  const hi = Math.floor(Math.max(...row.percentiles));
  return (
    <>
      <span className={reading}>{row.symbol}</span>
      <span className={context}>
        Higher than <em>{lo === hi ? `${lo}%` : `${lo}–${hi}%`}</em> of the gene records, depending
        on the sample.
      </span>
    </>
  );
}
