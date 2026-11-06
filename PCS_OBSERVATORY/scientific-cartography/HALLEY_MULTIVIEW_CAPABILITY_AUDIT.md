# Halley Multi-view Capability Audit

Status: local candidate; human scientific and visual review pending. No deployment or freeze is implied.

## Data inventory

| Field | PCS record |
|---|---|
| Canonical object ID | `sbdb:1000036` |
| Canonical name | `1P/Halley` |
| Identifiers | `1P`, `Halley`, SPK-ID `1000036`, plus 62 historical designations retained by the normalized SBDB record |
| Element epoch | `2439875.5 JDTDB` |
| Product/state epoch | `2026-09-07T00:00:00.000Z` |
| Reference frame | ICRF; heliocentric; Earth mean ecliptic at J2000.0; AU / AU day⁻¹ |
| Semi-major axis | 17.92863504856923 AU |
| Eccentricity | 0.9679359956953211 |
| Inclination | 162.1905300439129° |
| Ascending node | 59.09894720612437° |
| Argument of perihelion | 112.2414314637764° |
| Mean anomaly | 274.3823371366792° |
| Perihelion epoch | 2446469.9736161465 JDTDB |
| Period | 27728.04608790421 days |
| Perihelion / aphelion | 0.5748638313743413 / 35.28240626576412 AU |
| Current position | −19.3689273189386, 27.46547235699829, −9.857126164840478 AU |
| Current velocity | 0.0005444529202776253, 0.00012437667825844614, 0.0001299856167722414 AU/day |
| Full orbit samples | 1,081 closed 3D Cartesian samples, deterministically derived from the deployed osculating elements |
| State-vector samples | Cached JPL Horizons position/velocity vectors, 2025-01-01 through 2028-01-01, 3-day cadence; cubic-Hermite state interpolation |
| Element uncertainty | Present for e, a, q, i, Ω, ω, M, perihelion epoch and period |
| State covariance | Not supplied by the deployed Horizons query |
| Non-gravitational parameters | SBDB A1 and A2 retained with formal sigmas; S0 offset also retained |
| Source/version | NASA/JPL SBDB orbit solution 75, solution date 2025-11-21; Horizons catalog ephemeris JPL#75; normalized snapshot 2026-08-09 |

## Geometry trace

```text
NASA/JPL SBDB source record + Horizons cached vectors
→ normalized comet registry (`comets-sbdb.js`)
→ Phase 1 orbital registry
→ SBDB elements converted to 3D Cartesian orbit samples
→ canonical Phase 1 scientific JSON (`halley-orbit-analysis-full.json`)
→ Halley multi-view specification
→ fixed orthographic camera bases
→ SVG / PNG / PDF / JSON / CSV
```

Current geometry classification: **B — deterministic conversion from validated orbital elements**. The accepted Phase 1 renderer previously selected an XY projection, but its canonical path retains non-zero Z coordinates. The current-position marker is separately **observation-derived** from cached Horizons vectors. The full closed orbit must not be described as directly observed or as a numerical long-horizon ephemeris.

`TRUE 3D AVAILABLE: YES`

## Multi-view capability gate

The 8, 16, 32 and 64 products reuse the same deterministic view-direction and rigid-camera basis functions as the accepted Laniakea multi-view engine. An object adapter supplies Halley's canonical paths, object context, units and fidelity. Across every view, orbital coordinates, orbital elements, epoch, frame, Sun, planetary reference context, target, bounds and scale remain identical. Only the camera basis changes.

No second object identity database and no second view-direction engine were created.

## Future-time readiness

| Horizon from product epoch | Classification | Evidence / requirement |
|---|---|---|
| +10 years | `MODEL REQUIRED` | Outside the deployed 2025–2028 Horizons cache. Existing long-horizon N-body runtime contains the Sun and eight planets only; it does not integrate Halley. |
| +20 years | `MODEL REQUIRED` | Same limitation; osculating two-body extrapolation alone is not a validated comet ephemeris. |
| +50 years | `MODEL REQUIRED` | Same limitation, with greater sensitivity to planetary perturbations and non-gravitational acceleration. |

A validated future implementation would need a comet-inclusive numerical dynamics model, planetary perturbations, the retained A1/A2 non-gravitational terms (or a justified replacement), covariance/uncertainty propagation, updated observations/orbit solutions, and comparison against authoritative Horizons states. No propagation was implemented in this task.

## Scientific invariants

- Scientific values changed: **NO**
- Coordinate mutation: **NO**
- Per-view normalization/refit: **NO**
- Synthetic geometry: **0**
- Laniakea scientific geometry changed: **NO**
