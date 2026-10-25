# Track B Scientific View Recovery

Date: 2026-10-26 (Asia/Taipei)  
Baseline: `b4a16a79df1cb1d396aa8ec13d0fb71bd34d67d9`  
Status: implementation, production deployment and automated production QA complete; human acceptance pending.

## Scope and evidence labels

- **Fact:** the accepted baseline already publishes a metadata-driven 114-product registry and a separate 68-product temporal registry. They were not edited.
- **Observation:** the gallery, object/source/product filters, sequence viewer, nearby-star 3D view, registered downloads and source-specific provenance were working before this change.
- **Definition:** a compatible overlay requires one declared object/region, coordinate frame, epoch/time semantics, units and projection. Related subject matter is not compatibility.
- **Limitation:** this release does not claim that every registered product can be overlaid with every other product.

## Stall root causes

| Classification | Evidence-backed finding |
|---|---|
| Working and accepted | 114 frozen products, 68 temporal products, object-aware filtering, pre-rendered sequences, exports, provenance, and nearby-star 3D remain available. |
| Working but incomplete | Individual products were viewable, but the public page had no independent in-page visibility/opacity controls for a bounded compatible multi-layer product. |
| Source gap | No new source was required for the selected Halley workflow. Stream-orbit geometry remains unavailable and is not inferred from the parent comet orbit. |
| Renderer gap | The selected static SVG existed, but its declared layers were not independently controllable in the public Scientific View. |
| Backend/integration gap | Track A links did not preserve object ID + frame + epoch + source or restore the prior Track A state. Paper Analysis generated figures do not expose a common astronomical object/frame/epoch/unit interface. |
| Not implemented | General chart collection/composition across Paper Analysis and Cartography remains unimplemented. API/Worker/D1 is not required for this deterministic static product; absence of those services is not classified as breakage. |

Source freshness remains snapshot-specific. Several upstream-review dates/cadences are `UNKNOWN / NOT DOCUMENTED` in `SOURCE_FRESHNESS_INVENTORY.md`; this release does not relabel local snapshots as current upstream data.

## Recovered end-to-end workflow

Selected supported product: **1P/Halley + Orionids + Eta Aquariids**.

1. **Source:** NASA/JPL Horizons and SBDB for Halley/Earth state and orbit data; IMO 2026 for shower radiant/peak context.
2. **Ingest:** existing Phase 1 source records and orbital registries.
3. **Normalized data:** canonical object `sbdb:1000036`; `HELIOCENTRIC_ECLIPTIC_J2000`; epoch `2026-09-07T00:00:00.000Z`; AU.
4. **Projection:** declared XY engineering-chart projection; canonical coordinates are not rewritten by the UI.
5. **Visible layers:** orbit geometry, shower relationship marks, object markers and labels.
6. **Provenance:** object, frame, epoch, unit, projection, source list, fidelity and limitation are displayed beside the view.
7. **Export:** PDF, SVG, PNG, JSON, orbit CSV and radiant CSV are linked to the existing immutable artifacts.

The overlay controls presentation only. Each layer has independent visibility and opacity. Missing stream geometry is disclosed; the displayed relationship bands are not described as a measured full stream orbit.

## Paper Analysis boundary

Status: **NOT CONNECTED**.

The repository contains Paper Analysis scientific-figure generation and export code, but the generated charts do not declare the shared astronomical contract required here: canonical object/region ID, coordinate frame, epoch/time alignment and compatible units. Therefore collect → overlay → compare → compose is not activated. This is an integration-contract gap, not evidence that Paper Analysis itself is broken.

## Preservation checks

- Frozen product registry: 114 entries; expected SHA-256 `eb57f556796a841772a3074b7ba5b986556c2a65776a39c7e5dba1c7948167e7`.
- Frozen temporal registry: 68 entries; expected SHA-256 `ec716a5ea68fd4cf9fb3c2ef19a0d40caee2a75957780d942b8302bee5c13b24`.
- Existing HMSFR, nearby-star, object-aware gallery and temporal tests are retained.
- Known pre-existing reproducibility gap: rebuilding the HMSFR Phase 5 product reads a later source-contract file and does not reproduce the accepted output hash. This release neither rewrites that accepted product nor treats the drift as a new scientific result.

Formal freeze: **NO**.
