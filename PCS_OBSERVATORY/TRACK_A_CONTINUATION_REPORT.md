# Track A Continuation Report

Date: 2026-10-26 (Asia/Taipei)  
Baseline: `b4a16a79df1cb1d396aa8ec13d0fb71bd34d67d9`  
Selected target: **1P/Halley Object Card → Scientific Cartography navigation**.

## 18-scale reconciliation

The established hierarchy remains 16 numbered levels plus two distinct Level-8 subroutes, for 18 reportable items:

1. Earth System
2. Planetary System
3. Solar System
4. Outer Solar System Context
5. Solar Neighborhood 10 pc
6. Solar Neighborhood 25 pc
7. Solar Neighborhood 50 pc
8. Solar Neighborhood 100 pc
9. Milky Way
10. Galactic Center subroute
11. Magellanic System subroute
12. Local Group
13. Nearby Galaxy Groups
14. Virgo Cluster
15. Laniakea
16. Local Cosmic Web
17. Cosmic Web
18. Observable Universe

All 18 remain reachable. The accepted Virgo, Laniakea, Local Cosmic Web, Galactic Center, Magellanic and neutron-star/compact-object routing behavior was not redefined. Cosmic Web and Observable Universe remain intentional scope holds, not broken controls.

## Source-backed development gap

**Fact:** Halley already has canonical identity `sbdb:1000036`, source-backed osculating/state data and a compatible Track B product.  
**Observation:** the Object Card link previously supplied only object/product identity; it did not carry the active physical frame, selected epoch or source, and Cartography could not return to the same Track A selection.  
**Implemented:** the link now carries object ID, frame, epoch, source, context and product. Returning from Cartography reopens Track A, restores the Halley selection, restores the exact epoch, pauses evolution and removes the one-shot return query.

This is a bounded navigation/state improvement. It introduces no new distance, depth, orbit, geometry or animation.

## Scientific status retained

- Halley position/orbit remains source-derived from the existing JPL/SBDB contracts.
- Representative, observed, inferred and model-derived semantics remain separate.
- Unsupported objects do not receive a fabricated Cartography link.
- The existing Track A camera, focus, LOD, catalog and accepted physical-scale behavior remain owned by the existing renderer.

## Verification boundary

Local real-browser return-path evidence verifies object `sbdb:1000036`, `HELIOCENTRIC_ECLIPTIC_J2000`, epoch `2026-09-07T00:00:00.000Z`, paused state, restored Object Card and clean URL. Full production evidence is recorded only after deployment.

Human acceptance: **PENDING**. Formal freeze: **NO**.
