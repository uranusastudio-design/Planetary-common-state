# Dual-Track Scientific Integration Phase 4 Release Report

Date: 2026-10-26 (Asia/Taipei)

## Release identity

- Product commit and production source: `39b847da`.
- Explicit Cloudflare production deployment: `110e2b32-b567-4525-89b1-036d5f894b09`.
- Human acceptance: **PENDING**.
- Formal freeze: **NO**.

## Scientific chart contract

`pcs-scientific-chart-contract-v1` is implemented with required source, classification, space, time, variable, dimension, units, uncertainty, missing-data, provenance, citation, original-reference and compatibility fields. `UNKNOWN` is distinct from `NOT_APPLICABLE`. Missing metadata is rejected rather than inferred.

Deterministic decisions are `OVERLAY`, `COMPARE`, and `REJECT`. V1 overlays exact compatible contracts only; it does not silently transform frames, epochs or units.

## Track B result

The real end-to-end case uses the existing structured Paper Analysis `TABLE` interface and the preserved Reid et al. 2019 / VizieR HMSFR snapshot:

`PAPER ANALYSIS → COLLECT → VALIDATE CONTRACT → OVERLAY → COMPOSE → EXPORT`.

All 199 source rows, stable row IDs, source order, units, uncertainty statement, missing-data policy, citation, source hash and original table record remain available. Independent layer visibility and opacity are implemented. SVG, PNG, JSON, CSV, original-table JSON and manifest are deployed. PDF is explicitly `NOT_APPLICABLE` for this bounded adapter; no PDF PASS is claimed.

Halley versus HMSFR is the incompatible witness: target, frame, time, units and physical meaning differ, so the product remains side-by-side and is rejected for overlay.

## Track A result

Selected object: C/1995 O1 Hale–Bopp (`sbdb:1000132`). Existing Track A and Track B identities, JPL/SBDB sources, frame and product family are reused. Object Card navigation now passes canonical object, frame, epoch, source, context and product. Unit/contract tests verify compatible admission and fail-closed frame rejection.

The existing return function is generic for supported `sbdb:*` objects and restores the selected small body, exact epoch, paused state and Object Card. However, the local and production headless CDP return test could not initialize the main-site Cesium manager for either the accepted Halley baseline or Hale–Bopp. This is recorded as **BROWSER RETURN QA NOT COMPLETED in this environment**, not as a feature PASS. Cartography-side return URLs are verified.

## HMSFR Phase 5 reproducibility

The prior 7/8 result was reproduced. Root cause was whole-file hash coupling to a later shared source-contract metadata change, not data, normalization, ordering or serialization drift. A versioned historical pin records accepted contract SHA `87664ede…afa`, source commit and consumed coordinate-frame SHA. The current contract and accepted artifacts remain untouched. Rebuild now passes 8/8 with original output hashes.

## QA evidence

- Scientific Cartography suite: **171/171 PASS**.
- Focused Phase 4/HMSFR/bridge/integration suite: **27/27 PASS**.
- Paper Analysis suites, executed from their required directory: **48/48 PASS**.
- Frozen registries unchanged: 114 SHA `eb57f556…7e7`; 68 SHA `ec716a5e…b24`.
- Local Chrome Cartography: desktop 1440×900, tablet 768×1024, mobile 390×844 PASS; chart load, layer toggle, opacity, exports, incompatible rejection, no overflow; console/network failures 0/0.
- Production Chrome Cartography for Hale–Bopp: three viewports PASS; compatible bridge context, exact 2 registered Hale–Bopp products, Paper chart 199/199, layer toggle, exports, unsupported-object rejection and Laniakea isolation; console/network failures 0/0.
- Visual review: no BLOCKER or MAJOR on the three Cartography viewports.
- One broader Deep Space source heuristic remains independently stale: it rejects any occurrence of display-width-like digits anywhere in the large source file; this is unrelated to Phase 4 behavior and is not counted as PASS.

## Deployment and parity

The first direct Wrangler upload was rejected before deployment because Wrangler 4.152 did not apply the existing `.assetsignore` to a 64 MiB offline source ZIP. A temporary staging directory then applied the existing runtime-safe exclusions; no repository or accepted artifact was removed.

Deployment hostname, Pages alias and custom domain × six core assets are byte-identical: **18/18 SHA-256 PASS**.

## Scientific limitations

- This is software representation and provenance integration, not a new empirical scientific result.
- The HMSFR overlay layers share one source table and are not independent confirmation.
- Paper Analysis does not gain PDF extraction or screenshot digitization.
- V1 does not perform implicit frame, epoch or unit conversion.
- Source snapshots retain their recorded freshness; no upstream recency is inferred.
- Production Track A return-state automation remains unverified in the current headless Cesium environment.

Human acceptance: **PENDING**. Formal freeze: **NO**.
