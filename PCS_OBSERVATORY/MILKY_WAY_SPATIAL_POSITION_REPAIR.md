# Milky Way Compact Object Spatial Position Repair

Status: **LOCAL REPAIR COMPLETE / HUMAN VISUAL + SCIENTIFIC ACCEPTANCE REQUIRED / NOT FROZEN**
Baseline: `212887abeba73b91f2f71e36247145c0b023d94f`
Scope: Observation Registry → normalized compact records → position classification → display representation → Observatory UI. No `S(t)`–`L(t)` logic is involved.

## Root cause removed

The former compact renderer converted ICRS RA/Dec directly to longitude/latitude on a fixed 30 kpc sphere. `shellRadius()` and `directionalPosition()` are no longer exported or used. Unknown distance has no physical fallback.

## New contract

`compact-object-spatial.js` classifies every record as `POSITION_3D_OBSERVED`, `POSITION_3D_OBSERVATION_DERIVED`, `POSITION_3D_MODEL_DERIVED`, `POSITION_ANGULAR_ONLY`, `POSITION_LOCALIZATION_REGION`, or `POSITION_UNKNOWN`.

Physical mode is the default and applies:

`ICRS RA/Dec + supported distance → IAU ICRS-to-Galactic rotation → heliocentric Galactic Cartesian → PCS Galactocentric Cartesian → immutable display transform`.

Angular mode is opt-in and applies:

`ICRS RA/Dec → IAU ICRS-to-Galactic unit direction → Sun display position + angularSkyDisplayRadius × direction`.

The angular radius is a rendering device, is never stored as distance, and is not exposed as a physical radius.

## Acceptance counts

| Scene | Runtime result |
|---|---:|
| Milky Way DM 3D pulsars | 4,226 |
| Milky Way angular/unresolved pulsars | 96 |
| Milky Way XRB physical | 0 |
| Milky Way XRB angular | 301 |
| Milky Way SIMBAD SN physical | 0 |
| Magellanic compact physical | 44 |
| Galactic Center compact physical | 0 |

Viewer=1, Canvas=1, ten mode toggles did not grow primitives, runtime exceptions=0, required network failures=0. Report: `~/.openclaw/workspace/artifacts/milky-way-compact-spatial-repair/report.json`.

## Three-scale acceptance

Compact filters now default off, so entering Milky Way, Galactic Center, or Magellanic System starts with structure rather than an automatically injected catalog population. WHAT and HOW controls are gated by the current WHERE and position mode; zero-match controls remain auditable but disabled.

The local black-box acceptance verified canonical Search and Object Card routing for Sgr A*, M13, LMC, SMC, SN 1987A, PSR J0040-7337, PSR J1036-8317, and 1H 1253-761. Magellanic identities remain in the Magellanic view after selection/focus; the canonical focus path no longer reuses a stale Milky Way galaxy selection.

Current three-scale evidence: `PCS_OBSERVATORY/test-results/nearby-galaxy-scales/report.json`. Viewer=1, Canvas=1, horizontal overflow=false, runtime exceptions=0, network failures=0.

## Final regression

- Compact spatial/routing/card tests: 37/37 PASS.
- Full Observatory suite: 1,209/1,212 PASS; the three failures are unchanged non-Deep-Space baselines (event-source evidence, Population/Daily Brief CSS, MATRIX indices).
- Sgr A*, Sun, Gaia, HMSFR, LMC, and SMC pairwise geometry drift: 0 at camera 0°/90°/180°/270°/360° and after 20 horizontal, 20 vertical, and 20 zoom operations.

## Protected pipelines

Gaia/GCNS and Reid HMSFR transforms were not modified. Kepler coordinate math was not modified; transformed Kepler records now explicitly carry `POSITION_3D_MODEL_DERIVED`.
