# COSMIC WEB CARTOGRAPHY AUDIT

Cartography consumes `assets/deep-space/phase-4d/cosmic-web.json` plus immutable query `pcs:query:cosmic-web:audited-v1`. It does not create another scientific database.

Local candidate products are generated only for supported semantics: CATALOG, STRUCTURE/FILAMENT, DENSITY, VOID CENTER CONTEXT, and COMPOSITE. Wall products are blocked. Void products do not draw spheres or boundaries.

Scientific Plates locally support SVG, PNG, PDF, JSON, and scientific CSV. The structure product additionally has deterministic 32- and 64-view sequences. Both sequences share the same geometry hash, source subset, bounds, orthographic scale, coordinate frame, fidelity, and target. Only camera direction changes. Diagnostic axes use ICRS Cartesian labels, not Supergalactic labels.

Every JSON records the query, source releases, source-specific cosmologies, frame, units, selection, survey footprint, per-layer fidelity, bounds, known limitations, PCS SHA, and checksums. CSV contains source IDs/classes and scientific Cartesian Mpc/h values or published filament vertices—never screen coordinates.

The local products are **HUMAN CARTOGRAPHY ACCEPTANCE PENDING** and are not production-published.

The complete 64-view vector product is delivered as two deterministic 32-page PDF volumes when a single merged file would exceed the Pages limit. Both volumes preserve all 64 views and are listed with page ranges and checksums in the product and view manifests; no data, view, vector geometry, or scientific fidelity is removed. Each volume remains below a 24 MiB safety threshold.
