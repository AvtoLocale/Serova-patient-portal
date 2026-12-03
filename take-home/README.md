## 📂 Files
The exercise is in `take-home.pdf`. The datasets are in `data/`:

| File | Contents |
| --- | --- |
| `data/case.json` | Clinical record, vaccine targets, monitoring results and scan-report request |
| `data/genomics.json` | Gene-expression measurements across seven RNA libraries |
| `data/atlas.json` | Coordinates and cell-type labels for 28,490 cells across four libraries |
| `data/samples/` | Reports for trying file selection and replacement |
| `brand/` | Colors, fonts and logo assets |

## 📘 Primer

### The vaccine
A personalized cancer vaccine trains the immune system to recognize selected tumor features, called targets. This case includes the chosen targets, doses, monitoring results and scans.

### Blood and immune monitoring
The blood test measures tumor-derived DNA in parts per million. Lower values mean less detected DNA, but do not establish whether treatment is working. Below detection is different from measured zero.

The immune assay measures how many T cells respond to each vaccine target, per million blood cells. A larger value means a stronger measured response to that target, not proof of cancer clearance. A missing measurement differs from a measured zero.

### Gene expression and RNA sequencing
Genes contain instructions that cells can copy into RNA. RNA sequencing, or RNA-seq, measures these RNA copies to show which genes are being used and how much. It gives a view of gene activity in a sample.

`data/genomics.json` has 74,628 gene records across seven sequencing libraries, or prepared samples. Multiple libraries can come from the same tissue or timepoint. Values use `log2(TPM+1)`, a scale that compresses large differences. Higher values mean more of that gene's RNA was measured.

Tissue composition and preparation affect the measurements. Gene activity alone does not establish mutation status or treatment effects.

### Single-cell data
Single-cell RNA sequencing measures gene activity in individual cells rather than averaging it across a tissue sample. `data/atlas.json` contains a two-dimensional map of cells grouped by similar RNA profiles, called UMAP, with labels for their cell types. Nearby points have similar profiles; the map is not a picture of their physical positions in tissue.

The file includes coordinates and labels, rather than each cell's gene-expression measurements. One library is an enriched fraction, meaning cells were selected before measurement. Cell counts describe the supplied libraries, not the proportions of the whole tumor.

### The clinical record and request
Use `as_of` as the current date. The record distinguishes completed events from provisional plans and includes a clinical update. The latest scan report has been requested, so its findings are not yet available.

An uploaded report awaits clinical review; a request for help awaits Serova's response. `case.json` defines the request rules. The sample PDFs are upload fixtures, with no content interpretation needed.

## 🧬 File structure

### Clinical record
`case.json` contains the patient, vaccine, doses, milestones, clinical update, blood monitoring, immune responses, scans, care team and request rules. Immune-response values correspond by position to the supplied timepoints. `null` means not measured; zero is a measurement. Each target includes a stable Ensembl gene identifier.

### Gene-expression measurements
`genomics.json` uses parallel arrays. Index `i` in each gene-annotation array refers to the same gene record as index `i` in every sample's expression array.

- `genes.ensembl_id` contains unique versioned Ensembl identifiers. The stable identifier is the part before the period.
- `genes.gene` contains gene symbols, which can repeat across distinct identifiers.
- `genes.location` contains cellular-location annotations. A membrane annotation can include an intracellular membrane and does not establish cell-surface protein.
- `samples` describes the `RNA-A` through `RNA-G` libraries, their timepoints, specimen groups and preparation. T0 is the initial resection; T1 and T2 are later biopsies. Inferred preparation details are marked in their notes.
- `expression` maps each library ID to its numeric array. The values are already transformed into `log2(TPM+1)`. Zero is a recorded value. A difference on this scale is not an exact expression fold change.

### Cell atlas
Each row in `atlas.json` has four entries, in the order listed by `cell_fields`: UMAP coordinate 1, UMAP coordinate 2, cell-type index and sample index. The indices refer to `celltypes` and `samples`.

`celltypes` contains 20 supplied annotations. `samples` describes libraries `CELL-A` through `CELL-D`; `enriched_fraction` marks the CD45-negative enriched library. RNA and CELL identifiers use separate namespaces: matching letters do not establish paired specimens. UMAP distances and island sizes are not calibrated biological quantities.

## 🎨 Brand assets
TASA Orbiter is the text font and Martian Mono is used for labels and IDs; both are available on Google Fonts. `brand/colors.css` contains the palette. `brand/logo/` contains light/dark logo variants, a mark and a favicon.

