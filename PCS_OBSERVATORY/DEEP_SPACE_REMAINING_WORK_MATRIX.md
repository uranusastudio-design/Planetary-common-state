# Deep Space Remaining Work Matrix

Audit mode: **READ-ONLY / FORENSIC / NO IMPLEMENTATION**
Baseline: `705fffed374feaf2a24b5334b4e151de9cf31e82`
Audit date: 2026-10-08 (Asia/Taipei)
Backbone location: Observation Registry → normalized scientific state / reconstruction → Deep Space runtime → Scientific Cartography. This audit does not alter `S(t)`, `R(t)`, `Λ(t)`, `vec{L}(t)`, source data, or canonical coordinates.

Frozen-boundary verification at audit end: HEAD remained `705fffed374feaf2a24b5334b4e151de9cf31e82`; tracked diff count was zero; only the four requested untracked reports existed. The 114-product registry SHA-256 remained `eb57f556796a841772a3074b7ba5b986556c2a65776a39c7e5dba1c7948167e7`. All 68 temporal product identities and individual scientific hashes passed their committed verification test. The accepted aggregate scientific payload hash remains the baseline value `9a38865cf0c0160a86336d7f048de9421f0f6badc9256e0e7a62c5c7b147d37b`; this audit did not regenerate or modify it.

## Status vocabulary

Only these labels are used: `FROZEN`, `IMPLEMENTED / VERIFIED`, `IMPLEMENTED / NOT VERIFIED`, `PARTIAL`, `BLOCKED — SOURCE`, `BLOCKED — SCIENTIFIC SEMANTICS`, `NOT IMPLEMENTED`, `UNKNOWN`.

`FROZEN` is used only where explicit acceptance/freeze evidence exists. `PARTIAL` means useful implementation exists but at least one required scientific, coverage, renderer, or human-acceptance element is incomplete. Missing evidence is not converted into a negative claim.

## Actual hierarchy found in runtime

The runtime has 16 numbered levels. `Galactic Center` and `Magellanic System` are distinct physical-scale routes but share the Level 8 Milky Way renderer/context.

| Runtime level | Exact ID / route | Display scope |
|---|---|---|
| 0 | `earth` | Earth System |
| 1 | selected planet + parent focus | Planetary System |
| 2 | `solar` | Solar System; small bodies, comets and meteor showers remain Level 2 products |
| 3 | `neptune` / outer context | Outer Solar System Context |
| 4 | `nearby:10pc` | Solar Neighborhood 10 pc |
| 5 | `nearby:25pc` | Solar Neighborhood 25 pc |
| 6 | `nearby:50pc` | Solar Neighborhood 50 pc |
| 7 | `nearby:100pc` | Solar Neighborhood 100 pc |
| 8 | `MILKY_WAY` / `milky-way` | Milky Way |
| 8 subroute | `GALACTIC_CENTER` / `milky-way:galactic-center` | Galactic Center |
| 8 subroute | `MAGELLANIC_SYSTEM` / `milky-way:magellanic` | Magellanic System |
| 9 | `LOCAL_GROUP` / `local-group` | Local Group |
| 10 | `NEARBY_GALAXY_GROUPS` / `galaxy-groups` | Nearby Galaxy Groups |
| 11 | `VIRGO_CLUSTER` / `virgo` | Virgo Cluster |
| 12 | `LANIAKEA` / `laniakea` | Laniakea |
| 13 | `LOCAL_COSMIC_WEB` / `local-cosmic-web` | Local Cosmic Web |
| 14 | `COSMIC_WEB` / `cosmic-web` | Cosmic Web |
| 15 | `OBSERVABLE_UNIVERSE` / `observable-universe` | Observable Universe |

Planck and Roman are observation sources, not physical scales. The ten authoritative extragalactic routing IDs are frozen in `deep-space-routing.js` and passed the routing test.

## Per-level forensic matrix

| Item | Canonical source / authority and fidelity | Geometry, runtime, camera, responsive evidence | Coverage / UNKNOWN boundary | Temporal / velocity / field | Track B coverage | Acceptance / remaining work | Status |
|---|---|---|---|---|---|---|---|
| Level 0 Earth System | Same JPL/Horizons DE441 state-vector pipeline used by Track A temporal evaluator; source/canonical state immutable | Existing single Cesium Viewer; Earth return/restoration is part of Phase 1 contract | Promoted temporal domain is 2025-01-01 through 2028-01-01; outside domain refuses | `OBSERVED`, `SYNCHRONIZED`, `EVOLVED`; full `r,v`; not a Field | Four temporal products for Earth | Track A Phase 1/2 and A↔B parity frozen; no remaining scientific parity defect found | **FROZEN** |
| Level 1 Planetary System | Major-body/satellite registry, Horizons cache, documented satellite mean-orbit catalog semantics | Parent-system focus and satellite visibility implemented in shared Viewer | Eleven representative satellites, not a complete satellite inventory; Titania texture defect remains outside accepted scientific state | Major supported bodies have state/trajectory/velocity; satellite support is not universally promoted; not a Field | Four temporal products for supported promoted objects; no generic per-satellite cartography claim | Phase 1 frozen; remaining work is explicitly bounded catalog/imagery expansion, not contract repair | **FROZEN** |
| Level 2 Solar System | JPL/Horizons DE441 promoted vectors; JPL approximate elements; SBDB model states; explicit model labels | Search, focus, orbit rendering, time scrubber, responsive controls and shared lifecycle implemented | Small-body eligibility matrix is 5,383 rows; unsupported `1I` epoch fails closed; coverage is provider/product specific | Major bodies and eligible small bodies can be `EPHEMERIS_PROPAGATED` or `MODEL_EVOLVED`; velocity only where source state supports it; no Field | 68 frozen temporal products across 17 objects plus registered orbit/context products | Track A temporal contract, Track B temporal family, and parity frozen; extending object support requires source-specific admission | **FROZEN** |
| Level 3 Outer Solar System Context | Same Solar System contracts; Neptune route supplies numbered outer-context level | Implemented as a camera/context route in the same renderer | It is context, not a claim of complete Kuiper/interstellar coverage | Same source-specific temporal classes; no synthetic outer-system motion | Covered only for registered objects/products, not as a standalone full-sky product | Phase 1/2 accepted boundary applies; completeness remains intentionally bounded | **FROZEN** |
| Level 4 10 pc | Gaia EDR3 GCNS v1, ESA/Gaia/DPAC; 303 deployed records; catalog astrometry | Point/label/guide/motion primitives; single Viewer; desktop/mobile acceptance recorded | GCNS probability and magnitude filters; not all nearby systems; missing radial velocity stays null | Main field is catalog-epoch position; landmark-only bounded linear proper-motion comparison; temporal class `POSITION_ONLY` / insufficient for general evolution; not Field | No dedicated Track B scale product | Phase 2 frozen; future work only if a new Gaia snapshot is admitted without silent ID joins | **FROZEN** |
| Level 5 25 pc | Same GCNS contract; 4,901 deployed records | Deterministic bounded tier and lifecycle verified | Capped selection; nested carry-forward; unnamed search coverage limited | Same as Level 4 | No dedicated Track B scale product | Same frozen Phase 2 boundary | **FROZEN** |
| Level 6 50 pc | Same GCNS contract; 8,000 deployed records | LOD-capped point renderer; selected/landmark labels | Not full GCNS; cap excludes 9,762 candidates at build time | Same as Level 4 | No dedicated Track B scale product | Same frozen Phase 2 boundary | **FROZEN** |
| Level 7 100 pc | Same GCNS contract; 10,000 deployed records | Desktop/mobile caps, reduced mode, lifecycle and responsive behavior documented | Not full 100 pc GCNS; cap excludes 13,982 candidates at build time | Same as Level 4 | No dedicated Track B scale product | Same frozen Phase 2 boundary | **FROZEN** |
| Level 8 Milky Way | Reid 2019 HMSFR, GRAVITY 2019 `R0`, Gaia/GCNS, Eilers 2019 rotation; catalog data separated from deterministic representative tracers | Dedicated Milky Way layers, orientations, camera history, mobile LOD, stress and production evidence | HMSFR/Gaia/Kepler deployment is bounded; bar/bulge/halo and guide structures are reconstruction/representative, not complete observation | Accepted bounded differential-rotation reconstruction; 847 complete Gaia velocities, 353 static for incomplete velocity; no full N-body evolution; not a Field | No dedicated Milky Way scale product in 114-product gallery or 68 temporal family | Human accepted, production verified and frozen 2026-08-13; known limits retained | **FROZEN** |
| Galactic Center subroute | GRAVITY distance anchor + Sgr A* literature position; adopted structural origin | Shares Milky Way renderer; focus/camera route exists | Two canonical anchors; no dedicated member-object catalog; compact-object routing snapshot has no explicit GC members | Static reference origin; no independent dynamics or promoted velocity product | No dedicated Track B Galactic Center product | Explicit evidence says it was not accepted as an independent scale; requires independent data/visual acceptance | **PARTIAL** |
| Magellanic System subroute | McConnachie 2012 LMC/SMC anchors; limited ATNF/SIMBAD angular matches | Shares Milky Way renderer and camera route | Dedicated catalog is only the LMC/SMC anchors; compact matches are sparse | LMC/SMC static by Milky Way policy; no independent Magellanic evolution model or field | No dedicated Track B Magellanic product | Explicitly not accepted as independent scale; source-supported membership/dynamics prerequisite | **PARTIAL** |
| Level 9 Local Group | McConnachie 2012, 102 catalog rows + PCS Milky Way anchor; heliocentric Galactic Cartesian | Point/uncertainty renderer, search, Object Card, reduced landmarks; runtime tests exist | Published 2012 compilation, not live/complete; no asserted precise barycenter; canonical cross-catalog model incomplete | Partial/null velocities; `POSITION_ONLY` / insufficient general temporal data; no Field | 5 registered products: catalog, distance, radial velocity, subgroup, composite | Implemented and machine-tested, but no current independent human freeze evidence | **PARTIAL** |
| Level 10 Nearby Galaxy Groups | Kourkchi & Tully 2017; 77 groups + 456 deployed galaxies; measured-distance semantics | Groups + selected members, search/card and camera implemented | Deployment restricted to multi-member groups at 2–12 Mpc; missing member distances remain null; no unified deduplication | Partial radial velocity only; `POSITION_ONLY`; no trajectory/field | 6 registered products | Renderer/data verified by tests; human scientific/visual acceptance not evidenced | **PARTIAL** |
| Level 11 Virgo Cluster | EVCC 1,589 rows; M/P membership and published radial velocity; 16.5 Mpc common shell is representative | Point LOD, search/card, camera and removable listener implemented | EVCC 725 deg² footprint; no individual member distances; common shell must not be read as 3D member distance | Radial velocity exists, but member state is angular/redshift (`ANGULAR_ONLY`); no temporal trajectory/field | 5 registered products | Machine-verified; human freeze evidence absent | **PARTIAL** |
| Level 12 Laniakea | CF2 measured group context + CF4 Laniakea watershed voxels; reconstruction semantics explicit | Catalog, 600 radial vectors, 4,079-voxel basin, deterministic samples, camera/lifecycle/mobile evidence | CF2 80 Mpc is a sampling window; vectors are radial only; reconstruction and catalog remain separate | `STATIC_REFERENCE`; discrete/radial vectors are not a 4D field and not evolution | 3 CF2 context products + 8 CF4 watershed products | Automated/rendered acceptance exists; human scientific/visual acceptance explicitly pending | **PARTIAL** |
| Level 13 Local Cosmic Web | CF4 galaxies/groups, 2MRS, six CF4 watershed reconstructions, 512 deployed velocity samples | Deterministic point/vector/surface samples, LOD, filters, shared manager; responsive/lifecycle evidence | Survey anisotropy/extinction/selection retained; walls/filaments/voids without machine-readable boundaries remain reference-only | `STATIC_REFERENCE`; 512 `DISCRETE_VECTOR_SAMPLES`; **FIELD ADMISSION: NO** | 15 registered products | Machine verification passes; human scientific acceptance pending; no fabricated missing geometry allowed | **PARTIAL** |
| Level 14 Cosmic Web | SDSS DR8 groups/galaxies/filaments + BOSS DR12 ZOBOV centres; comoving Mpc/h and source cosmologies retained | Batched LOD points/filament spines/void-centre markers; one Viewer; linear coordinate checks pass | Survey masks and redshift limits remain; 1/12 galaxy LOD; long-filament subset; walls absent; void rings not boundaries | `PAST_LIGHT_CONE_ONLY` / time not applicable; no propagation velocity and no Field | 12 registered products | Same-data and renderer tests pass; both Viewer and Cartography human acceptance pending; explicitly NOT FROZEN | **PARTIAL** |
| Level 15 Observable Universe | Planck18/Astropy model scales, 2 JADES landmarks, Planck PR3 numerical sky products, inner SDSS/BOSS context | Observer-centered shells/markers, Planck HEALPix layers, sparse survey context, responsive runtime implementation | Two high-z landmarks are not all-sky coverage; homogeneous model shells are not observed matter; coverage gaps explicit | `PAST_LIGHT_CONE_ONLY`; spectra/maps have no object velocity; no cosmic-expansion animation and no Field | 19 registered products | Scientific products exist and tests pass; no current full human scale freeze evidence | **PARTIAL** |

## Temporal capability audit

| Capability | Evidence-backed result | Classification |
|---|---|---|
| Epoch synchronization | `OBSERVED` past-light-cone state and `SYNCHRONIZED` common-reference state are implemented and frozen; epochs are not silently collapsed | **FROZEN** |
| Trajectory | Source-evaluated Track A trajectories and Track B scientific payloads are parity-verified for supported objects; unsupported families refuse | **FROZEN** |
| Velocity | Full `r,v` for supported promoted Solar System objects; partial or nullable catalog velocity elsewhere; CF2/CF4 vectors remain reconstruction samples | **PARTIAL** across all scales |
| Field | Semantic admission contract is frozen; no admitted 4D field product. `OBJECT_STATE ≠ FIELD`, `TRAJECTORY ≠ FIELD`, `DISCRETE_VECTOR_SAMPLES ≠ FIELD` | **NOT IMPLEMENTED** |
| Evolution | Solar System eligible products and bounded Milky Way reconstruction implemented; large-scale families remain static or past-light-cone only | **PARTIAL** across all scales |

## Known blockers and non-defects

- **BLOCKED — SOURCE:** complete machine-readable wall geometry, Local Cosmic Web wall/void boundaries, complete Milky Way cluster catalogs in PCS, general unified Messier/NGC/IC/SIMBAD/NED index, general neutron-star/TDE sources, and any source-defined 4D field satisfying admission requirements.
- **BLOCKED — SCIENTIFIC SEMANTICS:** promotion of CF2 radial vectors or CF4 512 samples to a continuous 4D field; universal galaxy evolution; per-member Virgo 3D trajectories; synthetic expansion/motion for the Cosmic Web or Observable Universe.
- **Not defects:** catalog caps/LOD, representative marker size, camera projection differences, sparse survey masks, and explicit UNKNOWN/null values where contracts say data is absent.

## Count summary

Counting the 18 hierarchy/subroute items above exactly once: **FROZEN 9; IMPLEMENTED / VERIFIED 0; IMPLEMENTED / NOT VERIFIED 0; PARTIAL 9; BLOCKED 0; NOT IMPLEMENTED 0; UNKNOWN 0.** Blocked and not-implemented subcapabilities are listed separately and are not double-counted as scale-item status.
