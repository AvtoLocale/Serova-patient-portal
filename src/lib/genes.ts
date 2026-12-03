// Gene-expression data: the eight target genes across the seven RNA libraries,
// bundled with the profile page by scripts/prepare-data.mjs.

import targetData from '@/data/targets.json';

export interface Library {
  id: string;
  label: string;
  timepoint: string;
  specimen_group: string;
  method_note: string;
  /** Gene records in this library. */
  records: number;
  /** Records with a recorded value of zero. */
  zeros: number;
}

export interface GeneRow {
  /** Versioned Ensembl ID. Rows are keyed on this because symbols repeat. */
  ensemblId: string;
  symbol: string;
  location: string;
  /** log2(TPM+1), one per library, in library order. */
  values: number[];
  /** Share of each library's gene records with a lower value, zeros included, 0 to 100. */
  percentiles: number[];
  /** The vaccine target this gene carries, e.g. "Target 1". */
  targetLabel: string;
}

export const unit: string = targetData.unit;
export const libraries: Library[] = targetData.libraries;

export const targetRows: GeneRow[] = targetData.targets.map((target) => ({
  ensemblId: target.ensemblId,
  symbol: target.symbol,
  location: target.location,
  values: target.values,
  percentiles: target.percentiles,
  targetLabel: target.label,
}));

/** "Higher than 92%": floored, so a gene is never rounded up past what was measured. */
export const pct = (p: number): string => `${Math.floor(p)}%`;

/** "RNA-B" becomes "B". */
export const libraryLetter = (library: Library): string => library.id.replace('RNA-', '');

export const timepointMeaning: Record<string, string> = {
  T0: 'initial resection',
  T1: 'later biopsy',
  T2: 'later biopsy',
};

/** The stable part of an Ensembl ID, before the version suffix. */
export const stableId = (ensemblId: string): string => ensemblId.split('.')[0] ?? ensemblId;

/** "resection_block_1" becomes "Resection block 1". */
export function describeSpecimen(group: string): string {
  const words = group.replaceAll('_', ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** Libraries grouped by timepoint, in order, for column headings. */
export const timepointGroups = libraries.reduce<{ timepoint: string; libraries: Library[] }[]>(
  (groups, library) => {
    const current = groups[groups.length - 1];
    if (current && current.timepoint === library.timepoint) current.libraries.push(library);
    else groups.push({ timepoint: library.timepoint, libraries: [library] });
    return groups;
  },
  [],
);
