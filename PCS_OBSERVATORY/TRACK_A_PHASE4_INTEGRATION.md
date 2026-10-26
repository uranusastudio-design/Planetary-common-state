# Track A Phase 4 Integration

Date: 2026-10-26 (Asia/Taipei)  
Selected object: **C/1995 O1 Hale–Bopp (`sbdb:1000132`)**

## Source-backed admission

- **Fact:** Track A already contains the same SBDB canonical identity and source-derived Object Card/orbit state.
- **Fact:** Track B already publishes Hale–Bopp orbit-only and Solar System context products sourced from NASA/JPL SBDB + Horizons.
- Frame: `HELIOCENTRIC_ECLIPTIC_J2000`.
- Product reference epoch: `2026-09-07T00:00:00.000Z`; Track A passes its active display epoch explicitly.
- Units: AU in the selected Track B product family.

## Implemented bridge

The Hale–Bopp Object Card now emits canonical object, frame, epoch, source, context and product. Cartography admits only the declared identity/frame/source combination. Return navigation restores the canonical small-body selection, exact epoch, paused state and Object Card through the existing bounded return path.

Unsupported frames or sources return `CONTEXT_MISMATCH`; unknown objects return `NO_COMPATIBLE_LAYER`. No substitute chart is selected.

## Preservation

The existing 18 reportable scale routes and accepted Virgo, Laniakea, Local Cosmic Web, HMSFR, Galactic Center, Magellanic and Halley behaviors are unchanged. No distance, depth, geometry, event or unsupported scale is invented.

Human acceptance: **PENDING**. Formal freeze: **NO**.
