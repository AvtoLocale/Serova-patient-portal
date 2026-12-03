// The single-cell map: bundled metadata, plus coordinates and labels fetched
// as typed arrays the canvases draw from directly.

import meta from '@/data/atlas-meta.json';

export type CellGroup = 'tumor' | 'immune' | 'other';

export interface CellType {
  index: number;
  /** The supplied annotation, shown as written. */
  name: string;
  group: CellGroup;
  color: string;
  /** Cells of this type in each library, in library order. */
  counts: number[];
  total: number;
}

export const groupNames: Record<CellGroup, string> = {
  tumor: 'Labelled as tumor',
  immune: 'Immune cells',
  other: 'Other cells',
};

// One hue family per group, so the map reads as three populations first and
// twenty types second. Colors name a type; none of them means good or bad.
const palette: Record<string, { group: CellGroup; color: string }> = {
  'Tumor / Cancer-associated Fibroblasts': { group: 'tumor', color: '#d98a2b' },
  'Tumor / Mesenchymal-myeloid transitional cells': { group: 'tumor', color: '#8f5a3c' },
  'Tumor / Osteoblast progenitors': { group: 'tumor', color: '#e3b23c' },
  'Tumor / Osteoblastic': { group: 'tumor', color: '#b9552a' },
  'Tumor / Proliferating mesenchymal': { group: 'tumor', color: '#d27f8f' },

  'Antigen-presenting Macrophages': { group: 'immune', color: '#1f8a8a' },
  'CD4+ Helper T cells': { group: 'immune', color: '#4f8fd9' },
  'CD8+ Cytotoxic T cells': { group: 'immune', color: '#2a5caa' },
  'Classical Monocytes / Inflammatory Macrophages': { group: 'immune', color: '#5bb3b0' },
  'Exhausted/Dysfunctional T cells': { group: 'immune', color: '#6c5cc4' },
  'M2-like Macrophages (TAMs)': { group: 'immune', color: '#2f7d5b' },
  'NK / Gamma-delta T cells': { group: 'immune', color: '#9a8be0' },
  Neutrophils: { group: 'immune', color: '#86b86b' },
  'Plasma cells': { group: 'immune', color: '#a05fb3' },
  'Proliferating cells (immune)': { group: 'immune', color: '#7fa6c9' },
  'Regulatory T cells (Tregs)': { group: 'immune', color: '#3b4c9b' },

  'Endothelial cells': { group: 'other', color: '#8a9098' },
  'Myofibroblastic CAFs': { group: 'other', color: '#a8a27f' },
  Osteoclasts: { group: 'other', color: '#5f6d58' },
  'Proliferating cells (mixed)': { group: 'other', color: '#b8a59c' },
};

export const samples = meta.samples;
export const cellCount: number = meta.cellCount;
export const bounds = meta.bounds;

export const cellTypes: CellType[] = meta.cellTypes.map((name, index) => {
  const counts = meta.counts.map((bySample) => bySample[index] ?? 0);
  const style = palette[name] ?? { group: 'other' as const, color: '#8a9098' };
  return { index, name, ...style, counts, total: counts.reduce((sum, n) => sum + n, 0) };
});

export const sampleTotals: number[] = meta.counts.map((bySample) =>
  bySample.reduce((sum, n) => sum + n, 0),
);

export const groupedCellTypes = (['tumor', 'immune', 'other'] as const).map((group) => ({
  group,
  name: groupNames[group],
  types: cellTypes.filter((type) => type.group === group).sort((a, b) => b.total - a.total),
}));

export interface AtlasCells {
  /** x, y pairs in UMAP units. */
  coordinates: Float32Array;
  type: Uint8Array;
  sample: Uint8Array;
}

let pending: Promise<AtlasCells> | null = null;

export function loadAtlas(): Promise<AtlasCells> {
  pending ??= fetch('/data/atlas.bin')
    .then((response) => {
      if (!response.ok) throw new Error('Cell data could not be loaded.');
      return response.arrayBuffer();
    })
    .then((buffer) => {
      if (buffer.byteLength !== cellCount * 10) throw new Error('Cell data is incomplete.');
      return {
        coordinates: new Float32Array(buffer, 0, cellCount * 2),
        type: new Uint8Array(buffer, cellCount * 8, cellCount),
        sample: new Uint8Array(buffer, cellCount * 9, cellCount),
      };
    })
    .catch((error: unknown) => {
      pending = null;
      throw error;
    });
  return pending;
}
