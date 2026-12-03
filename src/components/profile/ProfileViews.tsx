'use client';

import { useEffect, useState } from 'react';
import { CellMap } from '@/components/profile/CellMap';
import { GeneActivity } from '@/components/profile/GeneActivity';
import { PageFrame } from '@/components/shell/PageFrame';
import { Panel } from '@/components/shell/Panel';
import { segment, segmented } from '@/components/ui/recipes';
import { cellCount, samples } from '@/lib/atlas';
import { libraries, targetRows } from '@/lib/genes';

type View = 'genes' | 'cells';

const views: { id: View; label: string }[] = [
  { id: 'genes', label: 'Gene activity' },
  { id: 'cells', label: 'Cell map' },
];

// Explanatory copy open on the page ground, then the data in a white card.
const stack = 'flex flex-col gap-8';
const copy = 'max-w-[60ch] leading-[calc(22/15)] text-pretty text-ink-body';

/**
 * The two views of the tumor samples. Each is built around one question a
 * patient would ask, and only one is on screen at a time, so the cell map's
 * data loads only when it's asked for.
 *
 * The view is kept in the address (?view=cells) so it survives a refresh and
 * can be linked to.
 */
export function ProfileViews() {
  const [view, setView] = useState<View>('genes');

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('view') === 'cells') setView('cells');
  }, []);

  const choose = (next: View) => {
    setView(next);
    const url = new URL(window.location.href);
    if (next === 'cells') url.searchParams.set('view', 'cells');
    else url.searchParams.delete('view');
    window.history.replaceState(null, '', url);
  };

  return (
    <PageFrame
      title="Your molecular profile"
      intro={{
        lead: 'What the lab measured in the samples taken from your tumor.',
        rest: "They describe the samples. They don't show how your treatment is going.",
      }}
      action={
        <div className={segmented()} role="group" aria-label="Choose a view">
          {views.map((item) => (
            <button
              key={item.id}
              type="button"
              className={segment(view === item.id)}
              aria-pressed={view === item.id}
              onClick={() => choose(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
      }
    >
      {view === 'genes' ? (
        <Panel id="genes" title="How active were your target genes?">
          <div className={stack}>
            <p className={copy}>
              These are the {targetRows.length} genes your vaccine&rsquo;s targets sit in, across{' '}
              {libraries.length} RNA samples. Each number says how this gene ranked against every
              gene record in that sample: 90 means it was higher than 90% of them.
              Activity alone doesn&rsquo;t show whether a gene is mutated.
            </p>
            <GeneActivity />
          </div>
        </Panel>
      ) : (
        <Panel id="cells" title="What kinds of cells were in your samples?">
          <div className={stack}>
            <p className={copy}>
              Every dot is one cell, colored by its type, with one map for each of the{' '}
              {samples.length} samples. Cells with similar RNA sit close together.
              {' '}{cellCount.toLocaleString('en-GB')} cells in all.
              This isn&rsquo;t a picture of where the cells were in your body.
            </p>
            <CellMap />
          </div>
        </Panel>
      )}
    </PageFrame>
  );
}
