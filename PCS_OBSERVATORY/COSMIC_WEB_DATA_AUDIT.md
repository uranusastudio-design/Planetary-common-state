# COSMIC WEB DATA AUDIT

Status: local forensic audit, 2026-09-20. Scope is Cosmic Web only. No source or canonical scientific value was changed.

## Source → normalized → canonical → rendered

| Layer | Authoritative source | Source rows | Accepted / selection | PCS canonical rows | Runtime primitives | Frame / unit | Fidelity |
|---|---|---:|---|---:|---:|---|---|
| Galaxies | Tempel et al. 2014, VizieR J/MNRAS/438/3465 | 576,493 | deterministic `catalogNumber % 12 = 0` | 48,041 | 48,041 | observer-centered ICRS Cartesian / comoving Mpc/h | OBSERVED / CATALOG |
| Groups / clusters | Tempel et al. 2012, VizieR J/A+A/540/A106 | 77,858 | richness ≥ 10 | 2,686 | 2,686 | same | OBSERVATION-DERIVED FoF associations |
| Density cells | PCS deterministic aggregation of all 576,493 source galaxies | 576,493 inputs | 20 Mpc/h Cartesian count cells | 18,054 | 18,054 | same | OBSERVATION-DERIVED |
| Filaments | Tempel et al. 2014 Bisous catalog | 15,421 spines / 275,599 source vertices | length ≥ 15 Mpc/h | 2,306 spines / 102,417 vertices | 2,306 polylines | published survey Cartesian transformed to ICRS / comoving Mpc/h | RECONSTRUCTED |
| Voids | Mao et al. 2017, VizieR J/ApJ/835/161 | 1,228 | all published rows | 1,228 | 1,228 center markers | observer-centered ICRS Cartesian / comoving Mpc/h | RECONSTRUCTED; marker is REFERENCE CONTEXT |
| Walls | none | 0 | unavailable | 0 | 0 | — | UNKNOWN / UNOBSERVED |

The deployed canonical context contains 72,316 records including the survey-context record. Search exposes 54,262 records. Density cells are derived measurements but are not searchable astronomical objects. Runtime draws 72,315 primitives plus 102,417 filament vertices.

## Coverage and selection

SDSS DR8 is a flux-limited contiguous Legacy spectroscopic footprint with `0.009 ≤ z ≤ 0.155`. BOSS DR12 LOWZ/CMASS North/South uses `0.2 ≤ z ≤ 0.7` and retains its masks and selection functions. Neither is all-sky. Blank directions are survey coverage/selection unknowns, not physical empty space or voids.

## Cosmology and radial semantics

- Tempel layers retain source comoving distances under Ωm=0.27, ΩΛ=0.73, H0=100h km/s/Mpc.
- BOSS void redshifts are converted to comoving Mpc/h under a flat Ωm=0.3 source contract.
- These source cosmologies are not a joint fit.
- Redshift is measured/catalog data; the Cartesian radius is cosmology-derived comoving distance, not directly observed distance.

Checksums for all eight raw source/readme files match `source-contract.json`. Known incompleteness remains explicit; PCS does not fill it.
