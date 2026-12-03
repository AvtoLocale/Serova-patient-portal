'use client';

import { useEffect, useRef, useState } from 'react';
import { More } from '@/components/More';
import { DataTable, Td, Th } from '@/components/ui/DataTable';
import { Notes } from '@/components/ui/Notes';
import { describeSpecimen, libraries, stableId, targetRows, timepointMeaning, unit } from '@/lib/genes';
import { TargetGeneGrid } from './TargetGeneGrid';

/**
 * "How active were my target genes?"
 *
 * The grid of every target gene in every sample, with how each sample was
 * prepared one click in.
 */
export function GeneActivity() {
  const [linked, setLinked] = useState<string | null>(null);
  const grid = useRef<HTMLElement>(null);

  // Arriving from a target on Results (?gene=ENSG...) marks that gene's row.
  useEffect(() => {
    const gene = new URLSearchParams(window.location.search).get('gene');
    if (!gene) return;
    const row = targetRows.find((target) => stableId(target.ensemblId) === stableId(gene));
    if (!row) return;
    setLinked(row.ensemblId);
    grid.current?.scrollIntoView({ block: 'start' });
  }, []);

  return (
    <TargetGeneGrid rows={targetRows} linked={linked} cardRef={grid}>
      <More show="See how each sample was prepared" hide="Hide sample details">
        <DataTable caption="The seven RNA samples">
          <thead>
            <tr>
              <Th scope="col">Sample</Th>
              <Th scope="col">Taken</Th>
              <Th scope="col">Specimen</Th>
              <Th scope="col">Preparation</Th>
              <Th scope="col" numeric>
                Records at zero
              </Th>
            </tr>
          </thead>
          <tbody>
            {libraries.map((library) => (
              <tr key={library.id}>
                <Th scope="row">{library.label}</Th>
                <Td>
                  {library.timepoint}, {timepointMeaning[library.timepoint] ?? ''}
                </Td>
                <Td>{describeSpecimen(library.specimen_group)}</Td>
                <Td>{library.method_note}</Td>
                <Td numeric>
                  {library.zeros.toLocaleString('en-GB')} of {library.records.toLocaleString('en-GB')}
                </Td>
              </tr>
            ))}
          </tbody>
        </DataTable>
        <Notes>
          <li>
            Each percentage counts every gene record in that sample. Zero is a recorded value, so
            records at zero count too.
          </li>
          <li>
            Activity is measured in {unit}: how much of a gene&rsquo;s RNA was found, per million,
            on a log scale that compresses large differences.
          </li>
          <li>
            Tissue, preparation and how much tumor a sample contains all change the numbers. A
            difference between two samples may come from the sample, not from the gene.
          </li>
          <li>
            Gene activity alone doesn&rsquo;t show whether a gene is mutated, or whether treatment is
            having an effect.
          </li>
          <li>
            Gene symbols can repeat, so every gene is identified by its Ensembl ID. Where a
            preparation detail was inferred, the note says so.
          </li>
          <li>
            The RNA samples and the cell samples are lettered separately. Matching letters
            don&rsquo;t mean the same specimen.
          </li>
        </Notes>
      </More>
    </TargetGeneGrid>
  );
}
