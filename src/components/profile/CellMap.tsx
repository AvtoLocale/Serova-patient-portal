'use client';

import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import { useWidth } from '@/components/charts/useWidth';
import { More } from '@/components/More';
import { cn } from '@/components/ui/cn';
import { DataTable, Td, Th } from '@/components/ui/DataTable';
import { Notes } from '@/components/ui/Notes';
import { card, textLink } from '@/components/ui/recipes';
import {
  bounds,
  cellCount,
  cellTypes,
  groupedCellTypes,
  loadAtlas,
  samples,
  sampleTotals,
  type AtlasCells,
} from '@/lib/atlas';

const number = (n: number) => n.toLocaleString('en-GB');

const swatch = 'size-2 flex-none rounded-full';

/** The seven largest types get a button; the rest are colored and in the table. */
const FEATURED = 7;
const largest = new Set(
  [...cellTypes]
    .sort((a, b) => b.total - a.total)
    .slice(0, FEATURED)
    .map((type) => type.index),
);
const featured = groupedCellTypes.flatMap((group) => group.types.filter((type) => largest.has(type.index)));

const ASPECT = 8 / 5;
const PAD = 10;
const DOT = 1.8;
const BACKGROUND_DOT = 1.4;
const FULL_WIDTH = 560;
const PICK_RADIUS = 8;
const BUCKET = 0.5;

/** Each sample's cells, in the file's shuffled order, and a coarse grid for finding the nearest one. */
interface SampleCells {
  cells: number[];
  buckets: Map<number, number[]>;
}

const bucketKey = (bx: number, by: number) => bx * 4096 + by;
const bucketOf = (v: number, min: number) => Math.floor((v - min) / BUCKET);

function indexBySample(atlas: AtlasCells): SampleCells[] {
  const bySample: SampleCells[] = samples.map(() => ({ cells: [], buckets: new Map() }));
  for (let i = 0; i < cellCount; i += 1) {
    const entry = bySample[atlas.sample[i]!]!;
    entry.cells.push(i);
    const key = bucketKey(
      bucketOf(atlas.coordinates[i * 2]!, bounds.minX),
      bucketOf(atlas.coordinates[i * 2 + 1]!, bounds.minY),
    );
    const bucket = entry.buckets.get(key);
    if (bucket) bucket.push(i);
    else entry.buckets.set(key, [i]);
  }
  return bySample;
}

type Load = { status: 'loading' } | { status: 'error' } | { status: 'ready'; atlas: AtlasCells; bySample: SampleCells[] };

/**
 * "What kinds of cells were in my samples?"
 *
 * One map per sample, all in the same layout: every cell is drawn faintly in
 * each, and that sample's own cells are colored by type, so you can see what
 * each sample adds. The seven largest types can be picked out. The full counts
 * are a table one layer down for anyone who can't or doesn't want to read a
 * scatter of dots.
 */
export function CellMap() {
  const [load, setLoad] = useState<Load>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const [chosen, setChosen] = useState<number | null>(null);
  const [preview, setPreview] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadAtlas()
      .then((atlas) => !cancelled && setLoad({ status: 'ready', atlas, bySample: indexBySample(atlas) }))
      .catch(() => !cancelled && setLoad({ status: 'error' }));
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const active = preview ?? chosen;
  const activeType = active === null ? null : cellTypes[active]!;

  // The map card: what's showing, the type buttons, one map per sample, then
  // the counts behind a hairline.
  return (
    <div className={card({ bleed: true }, 'flex flex-col gap-6 *:min-w-0')}>
      <p className="leading-[calc(24/18)] text-pretty" role="status">
        {activeType ? (
          <>
            <span className="text-lede">
              {number(activeType.total)} {activeType.name}
            </span>{' '}
            <span className="text-ink-muted">
              of {number(cellCount)} cells across {samples.length} samples.
            </span>
          </>
        ) : (
          <>
            <span className="text-lede">{number(cellCount)} cells</span>{' '}
            <span className="text-ink-muted">
              from {samples.length} samples.{' '}
              <span className="[@media(hover:none)]:hidden">Hover</span>
              <span className="hidden [@media(hover:none)]:inline">Tap</span> a cell to see its type.
            </span>
          </>
        )}
      </p>

      {/* Outlined pills. A pressed one sinks into the card, like the view
          switch's track. On phones they sit in a single row that scrolls
          sideways to the card's edge. */}
      <div
        className="flex flex-wrap gap-2 max-md:-mx-card-x max-md:-my-1.5 max-md:scrollbar-none max-md:flex-nowrap max-md:overflow-x-auto max-md:px-card-x max-md:py-1.5"
        role="group"
        aria-label="Pick out a cell type"
        onMouseLeave={() => setPreview(null)}
      >
        {featured.map((type) => (
          <button
            key={type.index}
            type="button"
            className="inline-flex h-9 flex-none items-center gap-2 rounded-full border border-rule-strong pr-4 pl-3.5 text-control leading-none whitespace-nowrap text-ink-quiet transition-[border-color,background,color] hover:border-ink hover:text-ink aria-pressed:border-rule aria-pressed:bg-sunken aria-pressed:text-ink"
            aria-pressed={chosen === type.index}
            onClick={() => setChosen((current) => (current === type.index ? null : type.index))}
            onMouseEnter={() => setPreview(type.index)}
          >
            <span className={swatch} style={{ background: type.color }} />
            {type.name}
          </button>
        ))}
      </div>

      {load.status === 'error' ? (
        <p className="py-8 text-ink-muted" role="alert">
          The cell map didn&rsquo;t load.{' '}
          <button
            type="button"
            className={textLink()}
            onClick={() => {
              setLoad({ status: 'loading' });
              setAttempt((n) => n + 1);
            }}
          >
            Try again
          </button>
        </p>
      ) : (
        // One map per row on phones.
        <div className="grid grid-cols-2 gap-6 max-md:grid-cols-1">
          {samples.map((sample, s) => (
            <SampleMap
              key={sample.id}
              sample={s}
              active={active}
              atlas={load.status === 'ready' ? load.atlas : null}
              own={load.status === 'ready' ? load.bySample[s]! : null}
            />
          ))}
        </div>
      )}

      <p className="max-w-[72ch] text-small text-pretty text-ink-muted">
        Gray dots are the cells from the other samples, so every map has the same layout. D is an
        enriched sample: cells were selected for being CD45-negative before measuring, so its mix
        can&rsquo;t be compared with the other three. Counts are cells in these samples, not shares of
        your tumor.
      </p>

      <div className="border-t border-rule pt-4">
        <More show="See the counts for each sample" hide="Hide the counts">
          <DataTable caption="Cells of each type in each sample">
            <thead>
              <tr>
                <Th scope="col">Cell type</Th>
                {samples.map((sample) => (
                  <Th key={sample.id} scope="col" numeric>
                    {sample.label.replace('Cell Sample ', '')}
                  </Th>
                ))}
                <Th scope="col" numeric>
                  All
                </Th>
              </tr>
            </thead>
            {groupedCellTypes.map((group) => (
              <tbody key={group.group}>
                <tr>
                  <Th colSpan={samples.length + 2} scope="rowgroup" className="text-ink-muted">
                    {group.name}
                  </Th>
                </tr>
                {group.types.map((type) => (
                  <tr key={type.index}>
                    <Th scope="row">
                      <span className="inline-flex items-center gap-2">
                        <span className={swatch} style={{ background: type.color }} />
                        {type.name}
                      </span>
                    </Th>
                    {type.counts.map((count, s) => (
                      <Td key={samples[s]?.id} numeric>
                        {number(count)}
                      </Td>
                    ))}
                    <Td numeric>{number(type.total)}</Td>
                  </tr>
                ))}
              </tbody>
            ))}
            <tfoot>
              <tr>
                <Th scope="row">All cells</Th>
                {sampleTotals.map((total, s) => (
                  <Td key={samples[s]?.id} numeric>
                    {number(total)}
                  </Td>
                ))}
                <Td numeric>{number(cellCount)}</Td>
              </tr>
            </tfoot>
          </DataTable>
          <More show="See what this map can and can't tell you" hide="Hide the fine print">
            <Notes>
              <li>
                Cells with similar RNA sit near each other. The map isn&rsquo;t a picture of where cells
                were in your body, and the distance between two groups or the size of a group
                isn&rsquo;t a measurement.
              </li>
              <li>
                Sample D is an enriched fraction: cells were selected before measuring (CD45-negative
                cells), so its mix can&rsquo;t be compared with the other three.
              </li>
              <li>The counts describe these four samples. They aren&rsquo;t the proportions of the whole tumor.</li>
              <li>Cell-type names are the annotations supplied with the data. They haven&rsquo;t been independently checked.</li>
              <li>The file holds each cell&rsquo;s position and label, not its gene measurements.</li>
              <li>
                Cell samples and RNA samples are lettered separately. Cell Sample A and RNA Sample A
                aren&rsquo;t known to be the same specimen.
              </li>
            </Notes>
          </More>
        </More>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- one sample

interface Tip {
  type: number;
  x: number;
  y: number;
}

function SampleMap({
  sample,
  active,
  atlas,
  own,
}: {
  sample: number;
  /** The type picked out, or null for all of them. */
  active: number | null;
  atlas: AtlasCells | null;
  own: SampleCells | null;
}) {
  const [frame, width] = useWidth<HTMLDivElement>();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [tip, setTip] = useState<Tip | null>(null);
  const height = width / ASPECT;
  const info = samples[sample]!;
  const letter = info.label.replace('Cell Sample ', '').replace(/ \(.*\)$/, '');
  const total = sampleTotals[sample]!;
  const activeName = active === null ? null : cellTypes[active]!.name;
  const activeCount = active === null ? null : cellTypes[active]!.counts[sample]!;

  // UMAP units to CSS pixels, keeping the map's proportions. Up stays up.
  const scale = useMemo(() => {
    const rangeX = bounds.maxX - bounds.minX;
    const rangeY = bounds.maxY - bounds.minY;
    const k = Math.min((width - 2 * PAD) / rangeX, (height - 2 * PAD) / rangeY);
    const ox = (width - rangeX * k) / 2;
    const oy = (height - rangeY * k) / 2;
    return {
      k,
      x: (v: number) => ox + (v - bounds.minX) * k,
      y: (v: number) => oy + (bounds.maxY - v) * k,
      ux: (px: number) => bounds.minX + (px - ox) / k,
      uy: (py: number) => bounds.maxY - (py - oy) / k,
    };
  }, [width, height]);

  useEffect(() => {
    const el = canvas.current;
    if (!el || !atlas || !own || width === 0) return;
    const dpr = window.devicePixelRatio || 1;
    el.width = Math.round(width * dpr);
    el.height = Math.round(height * dpr);
    const ctx = el.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    // The same cells on a smaller map sit closer together, so dots shrink and
    // the gray fades or a phone-sized map turns solid.
    const fit = Math.min(1, Math.max(0.6, width / FULL_WIDTH));
    const backgroundDot = BACKGROUND_DOT * fit;
    const dot = DOT * fit;

    const { coordinates, type } = atlas;
    ctx.fillStyle = `rgba(1, 1, 1, ${0.07 * fit * fit})`;
    for (let i = 0; i < cellCount; i += 1) {
      ctx.fillRect(
        scale.x(coordinates[i * 2]!) - backgroundDot / 2,
        scale.y(coordinates[i * 2 + 1]!) - backgroundDot / 2,
        backgroundDot,
        backgroundDot,
      );
    }

    ctx.globalAlpha = 0.85;
    for (const i of own.cells) {
      const t = type[i]!;
      if (active !== null && t !== active) continue;
      ctx.fillStyle = cellTypes[t]!.color;
      ctx.fillRect(
        scale.x(coordinates[i * 2]!) - dot / 2,
        scale.y(coordinates[i * 2 + 1]!) - dot / 2,
        dot,
        dot,
      );
    }
    ctx.globalAlpha = 1;
  }, [atlas, own, active, width, height, scale]);

  // The nearest colored cell of this sample within reach of the pointer.
  const pick = (event: PointerEvent<HTMLCanvasElement>) => {
    if (!atlas || !own) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const px = event.clientX - rect.left;
    const py = event.clientY - rect.top;
    const ux = scale.ux(px);
    const uy = scale.uy(py);
    const reach = PICK_RADIUS / scale.k;
    const bx = bucketOf(ux, bounds.minX);
    const by = bucketOf(uy, bounds.minY);
    const span = Math.ceil(reach / BUCKET);
    let best = -1;
    let bestDistance = reach * reach;
    for (let dx = -span; dx <= span; dx += 1) {
      for (let dy = -span; dy <= span; dy += 1) {
        for (const i of own.buckets.get(bucketKey(bx + dx, by + dy)) ?? []) {
          if (active !== null && atlas.type[i] !== active) continue;
          const ex = atlas.coordinates[i * 2]! - ux;
          const ey = atlas.coordinates[i * 2 + 1]! - uy;
          const d = ex * ex + ey * ey;
          if (d < bestDistance) {
            bestDistance = d;
            best = i;
          }
        }
      }
    }
    setTip(best < 0 ? null : { type: atlas.type[best]!, x: px, y: py });
  };

  const tipType = tip && cellTypes[tip.type];

  return (
    <figure className="flex min-w-0 flex-col gap-2">
      <figcaption className="flex items-baseline justify-between gap-3">
        <span>{info.enriched_fraction ? `${letter}, enriched` : letter}</span>
        <span className="text-small text-ink-muted">
          {activeCount === null ? `${number(total)} cells` : `${number(activeCount)} of ${number(total)} cells`}
          {info.enriched_fraction && ' · CD45-negative selected'}
        </span>
      </figcaption>
      <div
        ref={frame}
        className={cn(
          'relative aspect-8/5 w-full overflow-hidden rounded-sm border border-rule',
          !atlas && 'bg-cell-future',
        )}
        role="img"
        aria-label={`${info.label}: ${number(total)} cells${
          activeName ? `, ${number(activeCount ?? 0)} of them ${activeName}` : ''
        }. The counts table below holds the same information.`}
      >
        {/* Vertical swipes still scroll the page on touch. */}
        <canvas
          ref={canvas}
          className="absolute inset-0 animate-fade-in touch-pan-y"
          style={{ width, height }}
          onPointerMove={pick}
          onPointerDown={pick}
          onPointerLeave={() => setTip(null)}
        />
        {tip && tipType && (
          <div
            className={cn(
              'pointer-events-none absolute z-2 flex max-w-[18rem] translate-y-3.5 items-baseline gap-2 rounded-sm border border-rule bg-raised px-3 py-2 text-small leading-[1.35] whitespace-nowrap shadow-card',
              tip.x > width * 0.55 ? 'translate-x-[calc(-100%_-_14px)]' : 'translate-x-3.5',
            )}
            style={{ left: tip.x, top: tip.y }}
          >
            <span className={swatch} style={{ background: tipType.color }} />
            <span>{tipType.name}</span>
          </div>
        )}
      </div>
    </figure>
  );
}