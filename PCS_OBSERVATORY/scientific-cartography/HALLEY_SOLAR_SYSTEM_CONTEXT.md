# HALLEY + SOLAR SYSTEM CONTEXT — LOCAL CANDIDATE

## Capability decision

**SUPPORTED.** PCS already contains one normalized Solar System registry at epoch `2026-09-07T00:00:00.000Z`. Sun, eight planets, Ceres, Pluto, Haumea, Makemake and Eris all use `HELIOCENTRIC_ECLIPTIC_J2000`, origin Sun, units AU. Each has a finite cached epoch state and source-supported osculating elements suitable for a deterministic reference orbit.

The Moon remains excluded. Its deployed state is `EARTH_CENTERED_ECLIPTIC_J2000`; this iteration does not silently add it to heliocentric coordinates.

## Product semantics

| Element | Meaning | Fidelity |
|---|---|---|
| Halley closed orbit | Deterministic conversion of deployed SBDB osculating elements | MODEL-DERIVED reference orbit |
| Planet / dwarf-planet paths | Deterministic conversion of deployed orbital elements | MODEL-DERIVED reference orbit |
| Current markers | Cached JPL Horizons state at the declared epoch | OBSERVATION-DERIVED epoch state |
| Sun | Heliocentric origin | REFERENCE CONTEXT |

`PLANET EPOCH STATE ≠ PLANET ORBIT PATH`. `HALLEY OSCULATING ORBIT ≠ HALLEY HORIZONS CURRENT STATE`.

## Invariants

- Canonical selected object: `sbdb:1000036` / `1P/Halley`.
- Context: Sun + 8 planets + 5 dwarf planets; 15 rendered markers including Halley.
- Reference paths: 14 (8 planets + 5 dwarf planets + Halley).
- Halley orbit samples: 1,081; every other reference orbit: 361 closed samples.
- Frame: `HELIOCENTRIC_ECLIPTIC_J2000`.
- Units: AU.
- Scale: `PHYSICAL_LINEAR`.
- Same geometry, target `[0,0,0]`, bounds, scale and epoch in 8/16/32/64.
- Sampling: NONE. Smoothing: NONE. Synthetic geometry: 0. Per-view refit: false.

## Known limitations

1. Reference orbits are not N-body propagated trajectories.
2. The physical extent includes Eris, so inner-planet separation is visually compact. This is not corrected by nonlinear or per-object scaling.
3. Moon needs an explicit, validated geocentric-to-heliocentric transformation before inclusion.
4. +10/+20/+50 year high-precision Halley propagation remains `MODEL REQUIRED`.

## Outputs

`output/halley-solar-system-context-v1/{8,16,32,64}/` contains PNG, SVG, multi-page PDF, scientific JSON, scientific CSV, view manifest, provenance, checksums and contact sheet.

Status: **LOCAL CANDIDATE / HUMAN CARTOGRAPHY ACCEPTANCE PENDING / NOT FROZEN**.
