// Turns the supplied datasets in take-home/data into what the browser needs.
//
//   src/data/targets.json      the 8 vaccine-target genes across 7 libraries (bundled)
//   src/data/atlas-meta.json   cell types, libraries, counts and bounds (bundled)
//   public/data/atlas.bin      cell coordinates and labels as typed arrays (fetched by the map)
//
// take-home/ is never modified.

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const source = join(root, 'take-home', 'data');
const bundled = join(root, 'src', 'data');
const fetched = join(root, 'public', 'data');

const readJson = async (name) => JSON.parse(await readFile(join(source, name), 'utf8'));

const [caseFile, genomics, atlas] = await Promise.all([
  readJson('case.json'),
  readJson('genomics.json'),
  readJson('atlas.json'),
]);

await Promise.all([mkdir(bundled, { recursive: true }), mkdir(fetched, { recursive: true })]);

// ---------------------------------------------------------------- gene expression

const geneCount = genomics.genes.ensembl_id.length;
const libraries = genomics.samples;

for (const library of libraries) {
  const values = genomics.expression[library.id];
  if (!values || values.length !== geneCount) {
    throw new Error(`Expression array for ${library.id} does not match the gene annotations.`);
  }
}

/** How many values in a sorted array are below `value`. */
const lowerBound = (sorted, value) => {
  let lo = 0;
  let hi = sorted.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (sorted[mid] < value) lo = mid + 1;
    else hi = mid;
  }
  return lo;
};

// Zero is a recorded value (take-home README), so percentiles count every
// record in a library, zeros included.
const sortedByLibrary = libraries.map((library) => Float64Array.from(genomics.expression[library.id]).sort());

/** Share of a library's gene records with a lower value, 0 to 100, floored to one decimal. */
const percentile = (l, value) => {
  const sorted = sortedByLibrary[l];
  return Math.floor((lowerBound(sorted, value) / sorted.length) * 1000) / 10;
};

const samples = libraries.map((library, l) => {
  const sorted = sortedByLibrary[l];
  return { ...library, records: sorted.length, zeros: lowerBound(sorted, Number.MIN_VALUE) };
});

// Targets are keyed on the stable Ensembl ID (the part before the period),
// because gene symbols repeat across distinct records.
const rowByStableId = new Map(
  genomics.genes.ensembl_id.map((id, row) => [id.split('.')[0], row]),
);

const targets = caseFile.immune_response.targets.map((target) => {
  const row = rowByStableId.get(target.ensembl_id);
  if (row === undefined) throw new Error(`No gene record for ${target.ensembl_id}.`);
  const raw = libraries.map((library) => genomics.expression[library.id][row]);
  return {
    targetId: target.id,
    label: target.label,
    ensemblId: genomics.genes.ensembl_id[row],
    symbol: genomics.genes.gene[row],
    location: genomics.genes.location[row],
    values: raw.map((value) => Math.round(value * 1000) / 1000),
    percentiles: raw.map((value, l) => percentile(l, value)),
  };
});

// ---------------------------------------------------------------- cell atlas

const cellCount = atlas.cells.length;

// Cells arrive grouped by library. Drawing them in that order would always put
// the last library on top, so the order is shuffled with a fixed seed.
const order = Array.from({ length: cellCount }, (_, i) => i);
let seed = 1042;
const random = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 2 ** 32;
};
for (let i = cellCount - 1; i > 0; i -= 1) {
  const j = Math.floor(random() * (i + 1));
  [order[i], order[j]] = [order[j], order[i]];
}

const atlasBuffer = new ArrayBuffer(cellCount * 8 + cellCount * 2);
const coordinates = new Float32Array(atlasBuffer, 0, cellCount * 2);
const labels = new Uint8Array(atlasBuffer, cellCount * 8, cellCount * 2);
const counts = atlas.samples.map(() => atlas.celltypes.map(() => 0));
const bounds = { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity };

order.forEach((sourceIndex, i) => {
  const [x, y, type, sample] = atlas.cells[sourceIndex];
  coordinates[i * 2] = x;
  coordinates[i * 2 + 1] = y;
  labels[i] = type;
  labels[cellCount + i] = sample;
  counts[sample][type] += 1;
  bounds.minX = Math.min(bounds.minX, x);
  bounds.maxX = Math.max(bounds.maxX, x);
  bounds.minY = Math.min(bounds.minY, y);
  bounds.maxY = Math.max(bounds.maxY, y);
});

// ---------------------------------------------------------------- write

const write = (dir, name, data) =>
  writeFile(join(dir, name), typeof data === 'string' ? data : Buffer.from(data.buffer ?? data));

await Promise.all([
  write(
    bundled,
    'targets.json',
    JSON.stringify({
      unit: genomics.expression_unit,
      libraries: samples,
      targets,
    }),
  ),
  write(
    bundled,
    'atlas-meta.json',
    JSON.stringify({
      cellCount,
      cellTypes: atlas.celltypes,
      samples: atlas.samples,
      counts,
      bounds,
      notes: atlas.notes,
    }),
  ),
  write(fetched, 'atlas.bin', new Uint8Array(atlasBuffer)),
]);

console.log(
  `Prepared ${geneCount} gene records across ${libraries.length} libraries and ${cellCount} cells.`,
);
