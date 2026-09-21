# COSMIC WEB COORDINATE AUDIT

## Actual chains

- Galaxies: source RA/Dec + CMB-frame redshift/source comoving distance → ICRS unit direction × comoving Mpc/h → normalized observer-centered ICRS Cartesian.
- Groups: source RA/Dec + group comoving distance → normalized observer-centered ICRS Cartesian.
- Filaments: published SDSS survey Cartesian → fixed basis `pcs-sdss-survey-to-icrs-v1` → normalized observer-centered ICRS Cartesian.
- Voids: source RA/Dec/redshift → Simpson-integrated comoving distance under flat Ωm=0.3 → normalized observer-centered ICRS Cartesian.

Origin is the survey observer, not the Local Group, Galactic Center, Supergalactic origin, or an aesthetic scene center.

## Fixed-shell test

No Cosmic Web path uses `fixedRadius`, `shellRadius`, direction-only placement, arbitrary celestial sphere placement, or RA/Dec as display longitude/latitude. Void rings are fixed **screen-size reference markers** at the real catalog centers; they are not physical spherical boundaries.

## Nonlinear-compression finding and repair

Before this audit, canonical coordinates were correct but exhibition rendering used `1.05e8 × log10(1+r)`. The far/near effective scale ratios were galaxies 0.08991, groups 0.10526, density 0.09132, filaments 0.10961, and voids 0.41658. Direction was preserved, but radial ratios and morphology were not.

The minimum local repair adds Cosmic Web to the existing absolute linear large-scale display mapping: `display_xyz = scientific_xyz × 1,000,000`. It changes no source/normalized/canonical coordinates and is recomputed from immutable coordinates, never from previously transformed coordinates.

## Hard geometry test

Deterministic 50-record samples were checked independently for galaxies, groups, density cells, filament vertices, and void centers (250 total). Maximum direction error was `3.3306690738754696e-16`; maximum linear coordinate error was `0`. No camera state participates in scientific world-position calculation.
