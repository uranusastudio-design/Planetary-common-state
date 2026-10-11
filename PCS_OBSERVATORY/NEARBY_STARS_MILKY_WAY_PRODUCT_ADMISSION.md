# Nearby Stars / Milky Way Scientific Product Admission

Status: **SCIENTIFIC ADMISSION AUDIT COMPLETE / NO PRODUCT IMPLEMENTATION**

Baseline: `efb684e68954378b016586d38d8fae41aed3ce79`

Audit date: 2026-10-10 (Asia/Taipei)

Backbone scope: Observation Registry / canonical astronomical data → scientific-product specification → PCS Observatory Track B

Publication note: the audit was completed locally without implementation, push, or deployment. Alvin separately authorized documentation publication on 2026-10-10; release success must be established by the corresponding Git and Cloudflare deployment records, not inferred from this report.

## 1. Audit question and decision rule

This audit asks which Nearby Stars and Milky Way Scientific Cartography products can be generated from the canonical data committed at the stated baseline without inventing measurements, positions, velocities, trajectories, populations, or geometry.

Admission vocabulary:

- **ADMITTED** — the committed canonical payload is sufficient for the stated static product if the specified metadata, fidelity labels, null semantics, and tests are preserved.
- **CONDITIONAL** — a bounded subset or non-observational representation is supportable, but only after the stated prerequisite and limitation are enforced.
- **REFUSED** — the requested scientific meaning is not supported by the committed evidence and must not be generated from the present payload.
- **UNKNOWN** — the baseline does not contain enough admitted canonical data to decide or build the product; absence from this checkout is not a claim that the data do not exist externally.

Evidence-level discipline used here:

- Gaia/GCNS and Reid catalog rows are **觀察 / Observation** with documented coordinate transformations.
- Source-constrained spiral-arm geometry is **observation-derived reconstruction**; it is not a complete observed stellar distribution.
- Disk, bar, bulge, halo, and arm-density particles are **representative visualization**; they have no individual stellar identity.
- A derived coordinate or velocity calculation is a **計算結果 / Calculation Result**, not a new observation.
- Missing radial velocity remains missing. It is never set to zero.
- `OBJECT_STATE ≠ TRAJECTORY ≠ FIELD`; discrete catalog velocities do not establish a continuous 4D field.

## 2. Frozen boundaries and audit integrity

The following were inspected but not modified:

- Track A Phase 1/2;
- the frozen 114-product Track B gallery;
- the separate frozen 68 temporal products;
- Semantic Adapter and field contracts;
- source files and canonical coordinates;
- accepted Cosmic Web, Laniakea, and Planck semantics.

Baseline checks:

- Commit `efb684e6` is the requested audit baseline and has parent `705fffed374feaf2a24b5334b4e151de9cf31e82`.
- Frozen Track B registry remains described as 114 products / 19 objects with SHA-256 `eb57f556796a841772a3074b7ba5b986556c2a65776a39c7e5dba1c7948167e7` in the baseline coverage matrix.
- This report does not admit products into that registry. It specifies candidates for a later separately authorized implementation.

## 3. Sources audited

### 3.1 Nearby Stars canonical payload

Primary source and identity:

- Gaia Catalogue of Nearby Stars (GCNS), Gaia EDR3 / GCNS v1.
- ESA Gaia Archive table: `external.gaiaedr3_gcns_main_1`.
- Gaia Collaboration, Smart et al. (2021), A&A 649, A6; DOI `10.1051/0004-6361/202039498`.
- Snapshot query date: `2026-08-01T12:05:41+00:00`.
- Reference epoch: `J2016.0`.
- Input frame: ICRS; deployed output: GCNS heliocentric Galactic Cartesian.
- Distance: GCNS posterior median `dist_50`; `dist_16` and `dist_84` are retained.
- Query definition: `PCS_OBSERVATORY/scripts/nearby-stars-gcns.adql`.

Deployed canonical tiers:

| Tier | Rows | Rows with radial velocity | Position/proper motion status | Selection boundary |
|---|---:|---:|---|---|
| 10 pc | 303 | 79 | positions and proper motions present | probability and magnitude bounded |
| 25 pc | 4,901 | 1,376 | positions and proper motions present | bounded; contains 10 pc tier |
| 50 pc | 8,000 | 3,852 | positions and proper motions present | capped; 9,762 candidates excluded at build time |
| 100 pc | 10,000 | 4,723 | positions and proper motions present | capped; 13,982 candidates excluded at build time |

The four tiers contain 23,204 rows in total because inner tiers are repeated in outer tiers; they represent 10,000 unique deployed sources. The landmark supplement contains 22 records (Sun plus 21 stellar landmarks), combining Gaia DR3 and Hipparcos where documented. Component orbits and separations are not invented.

Canonical file identities at the audit baseline:

| Payload | SHA-256 |
|---|---|
| `catalog-metadata.json` | `37a615f0527ae1eca57ec80e3ff699d2ae22ab9c59466db04c578b493b2f7d9c` |
| `nearby-stars-10pc.json` | `8f1196928224bea4d119ac2bfb8a2a9c99e3edd826fce5341295087a2b8f3f4e` |
| `nearby-stars-25pc.json` | `4f2d4709c91cc99d313515ebbd8364b7e7e5a4802ffcede24c9a16e804cb683d` |
| `nearby-stars-50pc.json` | `c498eb8a89ea11edafe36204c27ca2505280ff535fa7f718f5c91eef91ff03ce` |
| `nearby-stars-100pc.json` | `fbe818c5f3f8682dd7a88816ebd950f6c2c209e6fa572f0c0afa08bdb9fcd179` |
| `landmark-systems.json` | `0a35080f595f5e69b2fe8f1b175f1c57d4a2cba1fe970438272a5c0095e9c58a` |

### 3.2 Milky Way canonical payload

Audited source families:

- **Reid et al. 2019 HMSFR:** 199 preserved VizieR `J/ApJ/885/131/table1` measurement rows; ICRS/J2000, VLBI parallax, proper motion, and `V_LSR`, transformed into the fixed PCS Galactocentric frame. Multiple published rows are retained rather than silently deduplicated.
- **Gaia/GCNS bridge:** canonical Nearby Stars records translated into `pcs-galactocentric-gravity2019-v2`; the source heliocentric state is retained. The runtime Milky Way bridge is LOD bounded and does not turn representative particles into Gaia stars.
- **Galactic reference frame:** adopted Galactic-center distance `R0 = 8.178 kpc` with documented uncertainty; Sun height `0.0208 kpc`; immutable transform chain from source coordinates to the PCS Galactocentric frame.
- **Spiral-arm reconstruction:** six Reid 2019 Table 2 source-bounded arm segments. Fits are restricted to their published beta ranges and are not extended for visual symmetry.
- **Structural models:** thin/thick disk, bar, bulge, and stellar halo constraints are encoded as deterministic representative density visualizations. They are not individual stars and not sharp physical boundaries.
- **Dynamics contract:** Eilers 2019 axisymmetric circular reconstruction only for `5 <= R <= 25 kpc`; barred inner region excluded. Nearby-star rectilinear propagation requires complete 6D input and is capped at ±1 Myr. HMSFR `V_LSR` is not silently promoted to a complete Galactocentric 3D velocity.

Canonical file identities:

| Payload | SHA-256 |
|---|---|
| `phase-3/milky-way-hmsfr.json` | `b70628f9785553a9953b73e8f330811d4978de71a36153168a983db6b09920ed` |
| `milky-way-scientific-scale/source-contract.json` | `87664ede29a8adc191cde9c2bb0cc37052d029caa2fbd7d0d3443ed8ce8d4afa` |
| `milky-way-scientific-scale/dynamics-contract.json` | `df476d84986e87eb0d74c14972512704c109a6e0328e4831f6bfdc3f00e812bf` |

## 4. Product admission decisions

### NS-01 — Stellar catalog position map — **ADMITTED**

- **Source evidence:** four GCNS tiers with stable `source_id`, ICRS coordinates, posterior distance, Cartesian position, epoch, uncertainty, quality flags, and null-preserving radial velocity.
- **Recommended product:** one static catalog-position plate per 10/25/50/100 pc tier, plus a machine-readable table and provenance manifest.
- **Scientific payload:** source ID, catalog/release, reference epoch, RA/Dec, distance and interval, heliocentric Galactic Cartesian position, selection tier, quality flags.
- **Projection:** explicitly named ICRS sky projection or heliocentric Galactic projection; projection parameters recorded in the manifest.
- **Limitations:** bounded snapshots are not the complete local stellar population; outer tiers are capped and selection effects remain.
- **Acceptance criteria:** row count and unique IDs match the frozen payload; coordinates round-trip within declared numerical tolerance; inner-tier IDs remain subsets of outer tiers; no null field is imputed; product hash is deterministic.

### NS-02 — Sky distribution map — **ADMITTED**

- **Source evidence:** valid RA/Dec for all 10,000 unique deployed GCNS sources and source-native epoch metadata.
- **Recommended product:** all-sky density/point plate, optionally split by distance tier or catalog quality.
- **Scientific payload:** angular positions and explicit selection mask; distance may be encoded only as a sourced scalar, not as inferred sky density completeness.
- **Projection:** Mollweide, Hammer–Aitoff, or another named all-sky projection with coordinate frame and longitude convention fixed in metadata.
- **Limitations:** sky density reflects GCNS selection, extinction, magnitude limits, probability filtering, and tier caps; it is not an unbiased Milky Way density map.
- **Acceptance criteria:** each point maps from its canonical RA/Dec without positional mutation; seam and pole behavior are tested; record/filter counts are printed; no random fill or smoothing is represented as observation.

### NS-03 — Distance-supported 3D distribution — **ADMITTED**

- **Source evidence:** GCNS `dist_50`, retained `dist_16`/`dist_84`, and heliocentric Galactic Cartesian coordinates for every deployed tier row.
- **Recommended product:** static 3D distribution bundle with fixed diagnostic views and an uncertainty-aware distance plate.
- **Scientific payload:** canonical Cartesian coordinates plus distance interval and quality state.
- **Projection:** rigid orthographic/perspective views from the same immutable 3D coordinates; per-view normalization or coordinate refit is prohibited.
- **Limitations:** this is a catalog-epoch sampled distribution, not a continuous density field and not a complete sphere census.
- **Acceptance criteria:** 3D distances agree with canonical `distancePc`; camera changes do not alter pairwise scientific geometry; uncertainty is retained; representative points are zero.

### NS-04 — Proper-motion vector map — **ADMITTED**

- **Source evidence:** `pmra` and `pmdec` are present for all deployed tier rows; their errors and astrometric quality fields are retained.
- **Recommended product:** static angular proper-motion vector plate in the tangent plane, with optional distance-tier panels.
- **Scientific payload:** `pmra`, `pmdec`, their uncertainties, reference epoch, and vector scale legend.
- **Projection:** sky tangent vectors transformed consistently into the selected all-sky projection; vector glyphs remain discrete samples.
- **Limitations:** angular proper motion is not full space velocity. Perspective/radial terms are absent when radial velocity is null. A vector glyph is not a trajectory or field.
- **Acceptance criteria:** glyph direction and scale are numerically tested against source values; null radial velocity does not affect the angular product; no interpolation between stars; selection counts disclosed.

### NS-05 — Full 3D stellar velocity subset — **CONDITIONAL**

- **Source evidence:** radial velocity exists for only 79/303, 1,376/4,901, 3,852/8,000, and 4,723/10,000 records by tier. Existing dynamics code requires RA, Dec, distance, both proper-motion components, and measured radial velocity.
- **Missing prerequisite:** define and freeze an eligibility mask, velocity frame, solar-motion convention if used, covariance/uncertainty propagation, and a non-misleading denominator.
- **Recommended product:** catalog-velocity subset plate/table, not a full-tier velocity map.
- **Scientific limitations:** radial-velocity availability is selection-biased; the eligible subset cannot represent a complete local velocity distribution without additional validation.
- **Acceptance criteria:** every included row has complete measured inputs; excluded/null counts are displayed; velocity conversion is independently recomputed; missing radial velocity is never zero-filled; no field interpolation.

### NS-06 — Bounded two-epoch motion comparison — **CONDITIONAL**

- **Source evidence:** the runtime contains bounded linear astrometric propagation, while the frozen completion matrix classifies the Nearby Stars family as catalog-epoch `POSITION_ONLY` and refuses general temporal promotion.
- **Missing prerequisite:** select a scientifically defensible short time interval, state whether the comparison is 5D tangent-plane or complete-6D rectilinear, and keep it outside the frozen 68-product temporal family unless separately authorized.
- **Recommended product:** two static comparison panels for an explicitly eligible landmark or complete-input subset; label as a calculated linear comparison.
- **Scientific limitations:** not an orbit integration, not validated long-horizon evolution, and not a generic trajectory family.
- **Acceptance criteria:** source epoch and target epoch printed; clamp behavior tested; complete-6D and tangent-only cases visibly separated; source state unchanged; no trajectory wording for a two-epoch comparison.

### NS-07 — Generic multi-epoch / stellar trajectory family — **REFUSED**

- **Reason:** the baseline A/B matrix explicitly states that temporal trajectory/state-vector products are not supported for the Nearby Stars family. Most records lack radial velocity, and the available linear comparison is not a Galactic orbit model.
- **Missing prerequisite:** an admitted, validated dynamics model; complete state/covariance requirements; authoritative domain; independent scientific validation; separate authorization to alter temporal product coverage.
- **Prohibited output:** orbit tubes, future path claims, interpolated velocity fields, or a visual animation promoted as observation.
- **Acceptance criterion:** unsupported requests must fail closed with an explicit reason rather than generating geometry.

### MW-01 — HMSFR catalog position map — **ADMITTED**

- **Source evidence:** 199 Reid 2019 measurement rows with stable row identity, ICRS position, VLBI parallax-derived distance, proper motion, `V_LSR`, arm code, uncertainty, and both heliocentric and Galactocentric Cartesian coordinates.
- **Recommended product:** source-observation point plate and uncertainty table, optionally colored by published arm code.
- **Scientific payload:** preserve each measurement row; do not silently merge repeated source names.
- **Projection:** `pcs-galactocentric-gravity2019-v2` face-on/edge-on diagnostic views plus a source-sky plate.
- **Limitations:** HMSFRs trace massive young star-forming regions and do not specify the full stellar mass distribution; southern/selection coverage remains incomplete.
- **Acceptance criteria:** 199/199 rows retained; no coordinate mutation; uncertainty and source row identity present; arm code is catalog metadata, not independently inferred membership.

### MW-02 — Source-bounded spiral-arm reconstruction — **ADMITTED**

- **Source evidence:** six Reid 2019 Table 2 kinked-logarithmic arm segments with published beta ranges, radii, pitches, widths, and uncertainties.
- **Recommended product:** reconstruction-only arm reference plate with the 199 HMSFR observations optionally overlaid as a separately keyed layer.
- **Scientific payload:** fit parameters, valid beta interval, native `R0 = 8.15 kpc` assumption, PCS display-frame transform, and uncertainty.
- **Projection:** fixed Galactocentric face-on plate; any oblique view must reuse the same coordinates.
- **Limitations:** reconstructed segments are constrained only over published ranges; they are not complete arms, material stellar orbits, or direct images.
- **Acceptance criteria:** zero extension beyond source ranges; six segment identities and parameters match the contract; observations and reconstruction have distinct legends; deterministic rebuild.

### MW-03 — Observed versus reconstructed distribution — **ADMITTED**

- **Source evidence:** the source contract already distinguishes catalog-derived Gaia/HMSFR records, observation-derived reconstruction, and representative visualization.
- **Recommended product:** a source-separated three-panel or toggle-equivalent plate: (A) catalog observations, (B) source-bounded reconstruction, (C) representative density context; plus a composite whose legend preserves all three classes.
- **Scientific payload:** each mark retains `sourceId`, fidelity class, coordinate frame, transformation, and limitation.
- **Limitations:** a visual overlay does not validate the reconstruction or make the representative layer observational.
- **Acceptance criteria:** layer counts and identities are independently testable; no representative point is selectable as a star; composite removal of any class leaves no stale marks; legend and export metadata preserve classification.

### MW-04 — Representative disk/bar/bulge/stellar-halo reference maps — **CONDITIONAL**

- **Source evidence:** committed structural parameters and a deterministic seed (`4172019`) produce representative density tracers; existing tests verify repeatability and non-catalog identity.
- **Missing prerequisite:** each product title, manifest, and legend must include `REPRESENTATIVE VISUALIZATION`; sharp-edge and individual-star interpretations must be explicitly refused.
- **Recommended product:** separate structural context plates for thin/thick disk, bar/bulge, and stellar halo, never a catalog product.
- **Scientific limitations:** displayed extents are model display boundaries, not sharp physical edges; halo is stellar, not a dark-matter-halo geometry; dust and selection effects are not a solved 3D extinction model.
- **Acceptance criteria:** deterministic point hashes; representative identity count equals zero catalog identities; model parameter provenance included; no source-boundary overclaim; no change to canonical observations.

### MW-05 — HMSFR velocity / proper-motion product — **CONDITIONAL**

- **Source evidence:** proper-motion components and `V_LSR` are present in the Reid measurement rows, but `V_LSR` is not a complete Galactocentric 3D velocity.
- **Missing prerequisite:** define a source-faithful observable-space product or add a separately validated conversion with frame, solar-motion assumptions, and propagated uncertainties.
- **Recommended product:** proper-motion and `V_LSR` diagnostic panels, not a 3D velocity field.
- **Scientific limitations:** the observables are heterogeneous velocity components; arm assignment and distance uncertainty affect interpretation.
- **Acceptance criteria:** source quantities remain in their native units and frame unless an audited transform is supplied; no vector is presented as complete 3D motion without all required components; no interpolation.

### MW-06 — Differential-rotation inspection map — **CONDITIONAL**

- **Source evidence:** Eilers 2019 axisymmetric circular model is implemented only for `5 <= R <= 25 kpc`; the inner bar, bulge, stellar halo, spiral guide, and Magellanic anchors are static under the contract.
- **Missing prerequisite:** product identity must say `MODEL-INTEGRATED INSPECTION`, carry the exact model version/domain, and remain separate from catalog observation products and the frozen temporal registry.
- **Recommended product:** static displacement/azimuth comparison plate at an explicitly stated model offset, not a future observation.
- **Scientific limitations:** omits eccentricity, radial migration, vertical oscillation, spiral transients, interactions, and bar pattern speed. It is not an exact future prediction.
- **Acceptance criteria:** unsupported radii fail closed; radius/height invariants pass where required; static components remain static; model time and observation epochs are not conflated; no `FIELD` classification.

### MW-07 — Complete Milky Way stellar distribution — **REFUSED**

- **Reason:** the baseline contains bounded local GCNS stars, 199 HMSFR measurements, selected Kepler targets, and representative structures—not a complete Galactic star catalog.
- **Missing prerequisite:** an admitted full-Galaxy selection function and distance-bearing catalog or a separately validated inference product.
- **Prohibited output:** filling unobserved sectors with catalog-like stars, treating representative particles as observed stars, or claiming census completeness.
- **Acceptance criterion:** any request for a complete observed Milky Way distribution must refuse or be relabeled as a bounded/representative model with explicit coverage.

### MW-08 — Full Milky Way trajectory or continuous velocity field — **REFUSED**

- **Reason:** catalog samples, discrete velocities, bounded circular reconstruction, and representative particles do not constitute a source-defined 4D field or full N-body evolution.
- **Missing prerequisite:** field definition, authoritative spatiotemporal source or admitted reconstruction, boundary/domain conditions, uncertainty, validation, and frozen field-contract admission.
- **Prohibited output:** interpolation presented as measurement, full-Galaxy future orbit animation, rigidly rotating bar/halo/spiral geometry, or `V_LSR` promoted to complete velocity.
- **Acceptance criterion:** the field admission gate remains closed; unsupported requests emit a typed refusal.

### MW-09 — Open-cluster map — **UNKNOWN**

- **Available evidence:** the completeness audit identifies an external HEASARC MWSC source with 3,208 confirmed clusters.
- **Missing prerequisite:** no validated cluster catalog is ingested into the Milky Way canonical release; source licensing, identity, coordinates, distances, uncertainties, selection, and transform have not passed this audit.
- **Recommended next step:** separate source-ingestion admission audit. Do not generate the product from representative points.
- **Acceptance criterion:** remain unavailable until a versioned canonical payload and validator exist.

### MW-10 — Globular-cluster map — **UNKNOWN**

- **Available evidence:** the completeness audit identifies an external Harris/HEASARC GLOBCLUST source with 157 entries.
- **Missing prerequisite:** no validated cluster catalog is packaged in the Milky Way release; canonical distances, provenance, version, and transform are not admitted here.
- **Recommended next step:** separate source-ingestion admission audit.
- **Acceptance criterion:** remain unavailable until the source snapshot and canonical transform are validated.

### MW-11 — Molecular-cloud / complete nebular 3D map — **UNKNOWN**

- **Available evidence:** no validated 3D molecular-cloud or additional distance-bearing nebular catalog is packaged in this baseline.
- **Missing prerequisite:** source-defined 3D geometry or distance-bearing catalog, uncertainties, coverage, and selection model.
- **Recommended next step:** source discovery and legal/provenance audit, not visualization construction.
- **Acceptance criterion:** no arbitrary cloud volumes, decorative nebulae, or inferred distances.

## 5. Track A / Track B contract for any admitted implementation

This section is a specification only. Track A remains unchanged.

### 5.1 Reusable canonical identifiers

- Nearby Stars: Gaia/GCNS `source_id`; landmark `id` plus official Gaia/Hipparcos source identity.
- Milky Way HMSFR: stable Reid row identifier `reid2019:<row>:<source-name>`; repeated measurement rows preserved.
- Structures: versioned structure IDs from `source-contract.json`; representative tracers do not receive astronomical object IDs.
- Coordinate-frame identifier: `pcs-galactocentric-gravity2019-v2` for admitted Galactocentric products.

### 5.2 Required product payload

Every product must carry:

1. product ID and classification (`OBSERVED`, `OBSERVATION_DERIVED_RECONSTRUCTION`, `REPRESENTATIVE`, or a typed refusal);
2. source catalog, release/snapshot, citation/DOI, retrieval/query date, and source identifiers;
3. native frame, displayed frame, transform chain, units, and reference epoch;
4. included/excluded/null counts and the exact eligibility/filter rule;
5. uncertainty fields and missing-data policy;
6. projection/camera parameters with no per-view coordinate mutation;
7. limitations and coverage/selection effects adjacent to the product;
8. source payload hash, product payload hash, and deterministic build metadata.

### 5.3 Expected parity tests

- Track B source IDs and scientific coordinates equal canonical Track A/canonical-data records for the same admitted object set.
- Source counts, null counts, tier nesting, and selection masks are exact.
- Coordinate transformations round-trip within an explicitly frozen numerical tolerance.
- Camera/projection changes preserve pairwise scientific geometry.
- Observed, reconstructed, and representative layers cannot leak identities or fidelity labels into one another.
- Missing radial velocity remains null; zero is never substituted.
- Proper-motion vectors remain discrete observables; full-velocity subsets require complete measured inputs.
- Unsupported trajectory/field requests fail closed.
- Repeated builds from the same baseline are byte-for-byte deterministic where the existing architecture promises determinism.
- Frozen 114-product and 68-product registries remain byte-identical unless a later task explicitly authorizes their revision.

## 6. Verification executed for this audit

The relevant files were exported directly from Git object `efb684e6` into an isolated temporary snapshot; the dirty primary checkout was not reset, cleaned, switched, or used as scientific evidence.

Results:

- Nearby Stars validator: **PASS** — 23,204 tier rows, 10,000 unique deployed sources, 22 landmarks.
- Nearby Stars data/runtime tests: **12/12 PASS**.
- Milky Way dynamics tests: **5/5 PASS**.
- Milky Way layer/scientific-model/reference-frame tests: **18/18 PASS**.
- Total relevant automated assertions: **35/35 PASS**.

During the first minimal-snapshot run, three test files could not start because the temporary snapshot omitted `index.html`, `phase3-coordinates.js`, `deep-space.js`, and the astronomical source registry. These were audit-fixture omissions, not product failures. After adding the exact baseline dependencies, all three suites passed. No Chromium or human visual acceptance was claimed or required for this read-only scientific admission decision.

## 7. Scientific blockers

1. Partial radial-velocity coverage prevents full-tier 6D velocity claims.
2. GCNS tier caps and selection effects prevent complete local-population claims.
3. HMSFR `V_LSR` is not a complete Galactocentric 3D velocity.
4. Representative Milky Way particles have no stellar identity and cannot become observations.
5. Spiral-arm fits are valid only over published source ranges.
6. The adopted circular model is bounded to 5–25 kpc and omits major non-axisymmetric and orbital physics.
7. No admitted source-defined continuous Milky Way 4D field exists.
8. Open clusters, globular clusters, and molecular clouds lack a validated canonical Milky Way payload in this release.
9. The frozen 114-product registry and 68 temporal products cannot be changed by this audit.

## 8. Recommended first implementation

**Nearby Stars GCNS catalog-position plate family** is the recommended first implementation, beginning with the 10 pc tier and then applying the same frozen specification to 25/50/100 pc.

Rationale:

- it uses only canonical catalog-epoch coordinates already validated in all four tiers;
- it does not require radial velocity, temporal propagation, interpolation, or representative geometry;
- its source identity, epoch, distance intervals, null semantics, and selection limits are explicit;
- parity with Track A and deterministic export are directly testable;
- it adds the missing Track B scientific plate without reopening the temporal or field contracts.

The first release candidate should contain a sky-position plate, a heliocentric Galactic 3D diagnostic bundle, a machine-readable source table, provenance, manifest, limitations, and checksums. Motion products should remain a separate later admission lane.

## 9. Return

- **CURRENT HEAD:** local checkout `705fffed374feaf2a24b5334b4e151de9cf31e82`; `origin/main` and the audited Git object are `efb684e68954378b016586d38d8fae41aed3ce79`. The checkout was not advanced because it contains unrelated local state.
- **SOURCES AUDITED:** Gaia EDR3/GCNS v1 tiers and landmark supplement; Reid et al. 2019 HMSFR and Table 2 arm fits; GRAVITY 2019 Galactic-center anchor; Bennett & Bovy 2019 Sun-height anchor; Eilers 2019 bounded circular-rotation contract; committed PCS source/coordinate/dynamics contracts and A/B completion audits.
- **ADMITTED PRODUCTS (7):** NS catalog position; NS sky distribution; NS distance-supported 3D distribution; NS proper-motion vectors; MW HMSFR positions; MW source-bounded spiral reconstruction; MW observed/reconstructed/representative separated comparison.
- **CONDITIONAL PRODUCTS (5):** NS complete-input 3D velocity subset; NS bounded two-epoch comparison; MW representative structural reference maps; MW HMSFR observable-velocity diagnostics; MW bounded differential-rotation inspection.
- **REFUSED PRODUCTS (3):** generic Nearby Stars trajectory family; complete observed Milky Way stellar distribution; full Milky Way trajectory / continuous velocity or 4D field.
- **UNKNOWN PRODUCTS (3):** open-cluster map; globular-cluster map; molecular-cloud/complete nebular 3D map.
- **SCIENTIFIC BLOCKERS:** partial/null kinematics, selection/cap bias, source-bounded reconstructions, representative-not-observed geometry, bounded dynamics, absent field source, and missing admitted cluster/cloud payloads.
- **RECOMMENDED FIRST IMPLEMENTATION:** Nearby Stars 10 pc GCNS catalog-position plate, followed by the same frozen 25/50/100 pc specification.
- **FROZEN CONTRACTS CHANGED:** NO.
- **PUSH:** DOCUMENTATION PUBLICATION AUTHORIZED AFTER AUDIT; result tracked by Git remote state.
- **DEPLOY:** DOCUMENTATION PUBLICATION AUTHORIZED AFTER AUDIT; result tracked by Cloudflare deployment state and production fingerprint.
