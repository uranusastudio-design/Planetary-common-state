# Track A — Magellanic System Phase 3B

## Scope and evidence labels

- **Fact / observation:** Gaia EDR3 resolves the angular structure and stellar kinematics of the Magellanic Clouds; Gaia release products do not justify assigning one physical distance to every member star.
- **Observation:** the deployed McConnachie/VizieR catalog provides representative J2000 center directions for LMC and SMC.
- **Observation:** published late-type eclipsing-binary measurements give representative center distances of 49.59 ± 0.09 (stat.) ± 0.54 (sys.) kpc for LMC and 62.44 ± 0.47 (stat.) ± 0.81 (sys.) kpc for SMC.
- **Definition:** PCS uses these only as `REPRESENTATIVE NAVIGATION ANCHORS`.
- **Limitation:** no individual-star depth, cloud geometry, bridge geometry, motion, or future trajectory is inferred.

## Verified sources

| Source | Persistent identifier | Release / epoch | Use | Redistribution / citation boundary |
|---|---|---|---|---|
| Gaia EDR3 Magellanic Clouds paper | DOI `10.1051/0004-6361/202039588` | EDR3; Gaia reference epoch J2016.0 | scientific context for resolved angular structure and kinematics | citation only; no Gaia row bundle redistributed in this phase |
| Gaia DR3 documentation | ESA Gaia Archive documentation release 1.3 | DR3 | frame, epoch, release and citation documentation | archive terms apply; no new bulk product redistributed |
| McConnachie Local Group catalog | VizieR DOI `10.26093/cds/vizier.51440004` | J2000 representative directions | LMC/SMC center directions and aliases | existing deployed VizieR snapshot retained |
| LMC eclipsing binaries | DOI `10.1038/s41586-019-0999-4` | version of record 2019-03-13 | representative LMC center distance | numeric result cited; article imagery not redistributed |
| SMC eclipsing binaries | DOI `10.3847/1538-4357/abbb2b` | version of record 2020 | representative SMC center distance and depth warning | numeric result cited; article imagery not redistributed |

Retrieval date for the Phase 3B contract is 2026-10-23. The runtime artifact is `assets/deep-space/magellanic-system/source-contract.json`.

## Released behavior

- Two source-backed representative anchors: LMC and SMC.
- Separate angular-position and distance provenance.
- Search and physical focus are supported only for the representative anchors.
- Existing explicitly associated ATNF/SIMBAD compact objects retain their own physical/angular admission rules.
- Stable Milky Way `magellanic` camera uses the same Cesium viewer and LOD system.

## Remaining gaps

- `SOURCE_GAP`: no redistribution-cleared, astrometrically registered imagery was admitted.
- `NOT APPLIED`: representative center distances are not propagated to individual stars or compact objects.
- `UNKNOWN`: line-of-sight position of an object without its own distance remains unknown.
- No galaxy shape, Magellanic Bridge volume, internal velocity field, or evolution animation is claimed.

## Acceptance criteria

The two anchors must load, search, focus and return without camera instability; provenance and representative semantics must be visible; compact-object Phase 3A behavior and frozen registry hashes must remain unchanged.
