# Kakeya / Rain — Phenomenon-Geometry Library acceptance

Generated 2026-09-06T08:38:48.869Z from the modules themselves. Every number is measured at run time.

## Overall: PARTIAL — READY except where noted

| area | status | note |
|---|---|---|
| Phenomenon-Geometry Library | READY | Eight reviewed records, all UNVALIDATED and none asserting an equation. |
| Mathematical sketch renderer | READY | Deterministic, and reports any object it cannot build. |
| Structural matching | READY | No Kakeya sketch matches a rain phenomenon; every rain sketch matches its own record. |
| Provenance and evidence panel | READY | Every entity typed; no theorem claim exists anywhere in the layer. |
| Kakeya-to-rain analogy | READY | All six mappings analogical, each carrying its differences and limitation. |
| Native Kakeya mathematics | NOT_READY | SOURCE A was never supplied. Blocked, not approximated. |
| Residual as a measured quantity | NOT_READY | Only L_B is computable; four components have no source. |

## Measurements

| measure | value |
|---|---|
| tests passing | 32 / 32 |
| library records | 8 (CLOUD, WIND, RAIN) |
| views rendered | 12 |
| views with an object the builder could not make | 0 |
| provenance coverage | 28/28 |
| theorem claims made | 0 |
| unsupported mappings | 0 |
| Kakeya sketches matching a rain phenomenon | 0 |
| rain sketches matching their own record | 7 / 7 |
| comparison panes | 2 |

## Implemented

- Provenance classification: which source may license which kind of claim.
- Deterministic geometry primitives, with every composite built from primitives.
- Scene specification separated from the geometry a builder makes from it.
- Phenomenon-Geometry Library: six rain records plus minimum cloud and wind.
- Structural matching with required / forbidden / banded signatures.
- Kakeya-to-rain correspondence, six mappings, all analogical.
- Views 01-15 including comparison, directional occupancy and provenance.
- Residual display with five components and no total.
- Visual-level enforcement: one level per pane, comparison as two panes.

## Supported by SOURCE_B

- Collection efficiency C_B = W_B / W_in, and L_B = 1 - C_B, under a strictly positive budget.
- Directional occupancy C_D on finitely many bins, and L_D = 1 - C_D.
- The five-component residual vector, kept as a vector.
- The mapping's own type declaration and its statement that it is not a proof transfer.

## Not known

- SOURCE_A is absent. Not supplied. Native Kakeya definitions, theorems and figures cannot be extracted, and no claim in this module rests on it.
- Residual components with no source: L_D, L_F, L_S, L_I.
- Governing equations: NOT_EXTRACTED for every record; none was supplied.
- View 14 computes L_D for a sketch. That is a property of the drawing, not an observed field, and is not carried into the residual.
- Kakeya directional support: BLOCKED_MISSING_SOURCE.

## Not implemented

- Native Kakeya definitions, theorems and figures. SOURCE A is absent, so extraction was not attempted rather than approximated.
- Any scalar aggregation of the residual. The source establishes no universal weights.
- Observation or simulation panes. No measured field data is wired into this layer.

## Failed

None. Work that could not be sourced was blocked rather than attempted.
