# Track B — Paper Analysis Integration

Date: 2026-10-26 (Asia/Taipei)  
Status: **IMPLEMENTED / HUMAN ACCEPTANCE PENDING / NOT FROZEN**

## Actual interface

Paper Analysis already exposes `tableRecord`: columns, rows, units, footnotes, document identity, page/order and method. It is the smallest safe numerical interface. The ordinary pasted-passage UI remains text/formula analysis and is **not** automatically promoted to a chart.

## Real end-to-end example

Source-backed example: Reid et al. 2019 HMSFR Table 1 / VizieR `J/ApJ/885/131/table1`, using the existing normalized 199-row snapshot and stable source row IDs.

```
PAPER ANALYSIS TABLE
→ COLLECT
→ VALIDATE pcs-scientific-chart-contract-v1
→ OVERLAY two independently controllable representations
→ COMPOSE with per-chart attribution
→ EXPORT SVG / PNG / JSON / CSV + original table JSON
```

- **Fact:** 199/199 rows are retained in source order; repeated names are not merged.
- **Observation:** both layers use the same canonical target, PCS Galactocentric frame, source-row epoch semantics, kpc units and rigid X/Y projection.
- **Representation:** orange outline is the Paper Analysis table record; cyan fill is the Cartography representation. Opacity affects presentation only.
- **Limitation:** the two layers share the same source rows. This proves contract-safe workflow behavior, not independent empirical confirmation.
- **Limitation:** PDF is `NOT_APPLICABLE` in this bounded adapter because no deterministic PDF renderer is part of it. No PDF PASS is claimed.

## Incompatible compare

The Halley chart is relevant to the same Observatory but is rejected for overlay with HMSFR because target, frame, temporal reference, spatial units and physical meaning differ. It remains side-by-side with explicit reasons.

## Provenance and preservation

Structured JSON preserves the original table, source SHA-256, DOI/citation, transformations, uncertainty statement and missing-data policy. CSV preserves the numerical rows. The adapter neither reads values from chart pixels nor fills unknowns with zero.

Formal freeze: **NO**.
