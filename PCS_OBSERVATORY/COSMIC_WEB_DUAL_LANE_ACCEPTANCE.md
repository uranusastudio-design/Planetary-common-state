# COSMIC WEB DUAL-LANE ACCEPTANCE

## Shared immutable scientific query

`pcs:query:cosmic-web:audited-v1` fixes WHERE=Cosmic Web, per-layer WHAT/HOW/fidelity, deployed selection rules, exact record counts, observer-centered ICRS Cartesian frame, comoving Mpc/h units, and known coverage limitations. Viewer and Cartography both consume that snapshot and the same canonical `cosmic-web.json`.

## Geometry comparison

Front, side, top, and isometric comparisons use identical canonical coordinates, extents, orientation, and linear mapping. Styling differs: Cesium uses interactive batched primitives and LOD opacity; Cartography uses deterministic orthographic SVG/PNG/PDF. Geometry hashes and hard-coordinate tests prevent renderer feedback into canonical data.

## Lane status

### A. PCS canonical scientific data — PASS

Source counts and deployed selections reconcile; source checksums pass; frames/units/cosmologies are explicit. Provenance gap: wall geometry remains unavailable, and void boundaries are not deployed.

### B. Deep Space Viewer

- DATA SEMANTICS: PASS
- RENDERER: PASS for automated coordinate/runtime checks after linear-display repair
- HUMAN VISUAL ACCEPTANCE: PENDING

### C. Deep Space Scientific Cartography

- SAME-DATA INTEGRATION: PASS locally
- Scientific Plate: LOCAL CANDIDATE PASS
- 32-view: LOCAL CANDIDATE PASS
- 64-view: LOCAL CANDIDATE PASS
- PDF/SVG/PNG/JSON/CSV: LOCAL CANDIDATE PASS where scientifically applicable
- HUMAN CARTOGRAPHY ACCEPTANCE: PENDING for all new Cosmic Web products

### D. Overall Cosmic Web

NOT FROZEN. No Observable Universe work was started.
