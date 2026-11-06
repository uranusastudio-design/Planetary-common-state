# Step 1 — where the metadata dies

Not a guess. Read out of the live artifact in the Observatory's own store, the
Millennium_V3.0_EN upload that produced the failing report.

## What the artifact record holds

    title    "Millennium_V3.0_EN"      <- the filename, not the paper's title
    authors  null
    year     null
    doi      null
    arxivId  null
    source   "PDF UPLOAD"

## What the same artifact's text holds

    text length                179,673 characters
    first 300 characters       "THE COMPLETE CONQUEST OF THE SEVEN MILLENNIUM
                                PROBLEMS VERSION 3.0 Mathematical and Geometric
                                Derivation 千禧年七大難題的完整攻克 …"
    10.5281/zenodo.22769958    present
    10.5281/zenodo.22748615    present
    0009-0006-8999-8293        present
    "September 2026"           present
    "Version 3.0"              present

The formal title is the first line of the extracted text. The DOI, the previous
DOI, the ORCID and the date are all in it.

## Per field

| field | PRESENT | EXTRACTED | NORMALIZED | PRESERVED | DELIVERED |
|---|---|---|---|---|---|
| TITLE | yes, first line | yes, as body text | **no** — overwritten by the filename | filename only | filename only |
| AUTHORS | yes | yes, as body text | **no** — no layer reads it | — | — |
| DOI | yes ×2 | yes, as body text | **no** | — | — |
| ORCID | yes | yes, as body text | **no** — no field for it exists | — | — |
| VERSION | yes | yes, as body text | **no** — no field for it exists | — | — |
| DATE / YEAR | yes | yes, as body text | **no** | — | — |

## Which of GPT's two cases it is

Neither "extraction never happened" nor "a reconstruction dropped it". A third:

    SOURCE PRESENT
      -> extracted, as body text, in full
      -> never promoted to metadata, because no layer was ever asked to

`research-workspace-runtime.js:401` — the local PDF path calls
`Core.normalizePdfPages({ name, title: file.name.replace(/\.pdf$/i, ""), pages,
layoutTokens, source, provenance })`. It passes no authors, no doi, no year:
there is nothing to pass, because nothing looked.

`research-workspace.js:965` — `normalizeTextArtifact` fills those fields from
`input.*` alone: `authors: input.authors || null`, `doi: input.doi || null`.
The text it is handed at the same moment is never searched.

So the fields are not lost in transit. They were never in that channel.

Two further findings from the same trace:

**1. The PDF's own embedded metadata is never read at all.** `parsePdfBytes`
takes `getPage(...).getTextContent()` and never calls `pdf.getMetadata()`.
That layer is not degraded — it is absent. It is also the layer that would
settle GPT's case D, since an embedded DOI and a source-text DOI can disagree
only if both are read.

**2. The arXiv path does resolve metadata** (`research-workspace-runtime.js:455`
passes title, authors, year, doi from a resolver). So the model can carry these
fields; a local upload is simply never given them. `Millennium_V3.0_EN`'s
`arXiv: Unavailable` was the one honest line on that page, and it was honest by
accident — the same silence that produced the five wrong ones.

## One disclosure

Earlier today, before this trace, a DOI/arXiv scan of the source text was added
to the report writer itself and is already live (`detectArtifactIdentity`), with
each line labelled "supplied with the upload" / "read from the document" /
"Not supplied, and none found in the document".

That patch is in the wrong layer. It makes one report truthful and leaves the
artifact model, the page, the JSON export and every other reader as they were —
presentation continuity bought without information continuity, which is the
distinction this trace exists to keep. It should be superseded by the contract,
not built on.
