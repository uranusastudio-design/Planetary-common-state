# PCS Semantic Authority Cutover — Phase 3B Report

**Phase:** 3B — Representation Authority Cutover
**Mode:** IMPLEMENT / TEST / MIGRATE / DOCUMENT
**Branch:** `claude/laughing-feynman-14214u`
**Date:** 2026-09-26
**Status:** **FROZEN** by human decision on 2026-09-26 (see the Freeze Record below). The freeze covers the scope listed there only; the excluded scope is not validated. The earlier status, READY_FOR_HUMAN_ACCEPTANCE, is superseded.

> **Still PROPOSED, not frozen:**
> - Semantic Binding is not marked FROZEN, and neither is Phase 3B.
> - No primitive is newly validated.
> - Every Semantic Registry entry is still `PROPOSED`, and so is every admission rule this phase adds.
> - Automated success, with 24 skips, is not full validation.

**Commits:**

| Commit | Content |
|---|---|
| `26ff589` | Fixtures for the final human decisions A–E, written before any code change. SC-42 is corrected, with its history kept. |
| `79f714b` | The cutover. |
| `dde22cd` | This report and its generator (`PCS_OBSERVATORY/semantic-core/report-3b.mjs`). |
| `2591db4` | Final acceptance fix, fixtures first: SURFACE ≠ SOLID (7 cases corrected with history, 7 `-SURFACE` companions, 9 `W-3BF-*` witnesses, AW-01 corrected). |
| `716f280` | Final acceptance fix: the SURFACE ≠ SOLID invariant, the canonical-sphere buildability fix, and the declared lane interface. |

**Where the tables come from.** The generated tables are computed from the production pipeline:
- **Checkpoint 0** reproduces the pre-cutover pipeline. A test checks that it equals the census recorded from the real v4 pipeline on all 154 inputs, with 0 differences.
- **Checkpoint 7** is production.

The independent evidence is the fixtures and the tests.

## FREEZE RECORD — Human decision, 2026-09-26

**PCS Semantic Binding / Representation Authority — Phase 3B: FROZEN** (human acceptance complete).

**Canonical invariant:** `NO ADMISSION → NO DRAW`

**Frozen boundaries:**
- TERM ≠ SEMANTIC_IDENTITY ≠ PRIMITIVE
- IDENTITY_BIND ≠ REPRESENTATION_BIND
- SEMANTIC_IDENTITY ≠ BUILDABILITY
- SOURCE_TEXT ≠ DECLARED_DATA ≠ PCS_INTERNAL
- SURFACE ≠ SOLID
- RESOLVED_REFERENT_SEMANTICS > LOCAL_BARE_TERM_MATCH
- UNKNOWN remains UNKNOWN
- Renderer dimensionality is not evidence of object dimensionality.
- Renderers may decide HOW to render an admitted representation. They may not independently decide WHETHER it is semantically authorized.
- An admission denial is terminal for that identity candidate.
- Primitive construction requires both admission and buildability.

**Freeze scope — INCLUDED:** the PCS Observatory Workspace mathematical / scientific Semantic Binding and Representation Authority pipeline.

**Freeze scope — EXCLUDED** (not validated by this freeze, and not to be read as validated):
- the Earth runtime renderer;
- the Deep Space runtime renderer;
- the 24 skipped / UNVERIFIED tests;
- future Semantic Registry entries and future representation rules.

**Registry.** Registry entries and admission rules remain individually **PROPOSED** unless separately reviewed and frozen.

**Future work** may extend semantic senses, registry entries, representation rules and declared-data contracts. It must preserve the frozen authority contract. This architecture is not reopened to accommodate a new mathematical term: new terms integrate through the established Semantic Binding / Representation Admission boundary.

---

## Acceptance scope

**INCLUDED in Phase 3B acceptance.** The **Workspace mathematical / scientific representation pipeline**: P01–P17 (source primitives, declared-data primitives, the canonical profile, S5 structural and data figures, sketches, the research graph, phenomena, behaviours, the integrated model, the signature, find-in-PCS, observation matching, capability labels, the math inspector, formula candidates). For these, NO ADMISSION → NO DRAW holds and is tested.

**EXCLUDED from Phase 3B acceptance:**
- the **Earth runtime renderer** (P24);
- the **Deep Space runtime renderer** (P25).

Their declared-data provenance path (3A.2) is observed, but their runtimes are not gated by admission tokens, and their code, data and calculations are unchanged.

The PCS-internal emblem (P23) and the built-in demos (P18) are labelled `PCS_INTERNAL` and involve no source identity.

**OBSERVED ≠ ADMITTED is preserved.** An observed record is not an admitted representation. The 41 module-level Earth/Deep Space records, and the 3 declarations that lack a representation or provenance, are observed but **not** admitted. Nothing was promoted to reach coverage.

## Final acceptance fix (after first review)

1. **SURFACE ≠ SOLID** is now one invariant (J):
   - sphere surface / 球面 ≠ solid sphere / ball / 球體;
   - ellipsoid surface / 橢球面 ≠ solid ellipsoid / 橢球體.

   01 Sphere and 02 Ellipsoid are surfaces by their own frozen declarations (intrinsic 2). The solids have no primitive, so they are `NOT_IMPLEMENTED`, and no surface primitive is used as their identity. No primitive was modified.
2. **The lane guard passes.** The semantic-core → admitted representation → figures/render boundary is now an explicit, declared cross-lane interface (Q). The guard was not disabled or bypassed.
3. **Scope is stated** above.
4. **A defect found by the new witnesses is fixed.** An identity-bound sphere that was *not buildable* (conflicting radii) could still authorize the canonical profile sphere. `admitMathProfile` now requires an admitted **and buildable** referent, and a test covers it.

---

## A. Cutover Summary

**`NO ADMISSION → NO DRAW` now holds for every covered representation candidate in the Workspace.** This covers:
- identity primitives;
- the canonical profile fallback;
- sketches;
- S5 structural and data figures;
- phenomena and behaviours;
- what S6 to S9 compose from them.

**One canonical boundary.** `semantic-core/pcs-representation-admission.js` decides admission inside the production pipeline (`pcs-production-unification.js`, now pipeline v5), before the graph is finished.
- The authoritative record is `graph.representationAdmission`, with `canonical: true`.
- Renderers receive admitted objects carrying an admission token. They draw how; they no longer decide whether.

**The three source classes stay distinct.** `SOURCE_TEXT` (PATH A), `DECLARED_DATA` (PATH B) and `PCS_INTERNAL` (PATH C) converge only at admission.

**The Phase 2 failure is closed.** Before, the binder refused S³ and the canonical-sphere renderer drew 01 Sphere anyway. Now S³ reaches no renderer as a sphere, and an admission denial is terminal for that identity.

**Positive controls still render:**
- sphere 1 m;
- sphere 1 m + sphere 1 km, as two objects;
- right circular cone;
- the +x cone, which is now admitted and drawn rotated where the old binder had rejected it.

**What the cutover suppressed** (over 154 inputs, pre-cutover → production):

| Producer | What was suppressed | Count |
|---|---|---|
| P01 | Identity primitives the source never established | 85 → 65 drawn, after 9 representations were re-admitted |
| P03 | Canonical profile objects | 10 → 0 |
| P06 | Sketches with no registered rule, or contradicted by the source | 10 → 3 |
| P08 | Phenomena that are mathematical uses of a word | 159 → 156 |
| P10 / P11 / P12 | Derived records, suppressed by inheritance | as listed in C |

Each item is listed in D. S5, declared data and formula candidates were unchanged.

**Nothing out of scope was touched:** no frozen primitive mathematics, no Deep Space or Earth calculation or data, no PCS residual mathematics (see Q).

## B. Final Admission Contract

`graph.representationAdmission` (schema `pcs-representation-admission-v1`) contains:
- `schema_version`, `canonical: true`, `authority`, `cutover_checkpoint: 7`
- `gate_version`, `registry_version`, `registry_review_status: PROPOSED`, `admission_rules_review_status: PROPOSED`
- `source_classes`
- `decisions`: one per referent from the semantic gate
- `entries`: one per candidate of every covered producer
- `sketches`: an admission token per sketch term
- `counts`

**Each entry identifies:**
- `producer_id`, `cutover`, `candidate_id`
- `source_class` and `path`
- `object`: referent / terms / label
- `semantic`: status, sense and referent; `null` for PATH B and C, which are never given a source-text claim
- `binding`: `IDENTITY` · `REPRESENTATION` · `DECLARATION` · `PCS_REPRESENTATION` · `INHERITED` · `NONE`
- `buildability`
- `admission`: `ADMITTED` · `DENIED` · `NOT_A_CANDIDATE`
- `representation_type`, `provenance`, `reason` / `reasons`, `rule`, `disclosure`

Two statuses need a note:
- `NOT_A_CANDIDATE` marks the pipeline's own "nothing detected" records (`PHENOMENON_UNAVAILABLE` and the UNKNOWN/UNAVAILABLE behaviour). They are passed through and never drawn.
- `disclosure` lists the losses and what is not asserted, for representations.

**The token** is `{ status, entry_id, source_class, binding, rule }`. Every drawable object carries one:
- primitive figures, profile objects, S5 figures and phenomena carry it directly;
- sketches carry it through `representationAdmission.sketches`.

**The renderer contract:**
- **Renderers may:** construct geometry through the frozen constructors, which run only for admitted and buildable candidates; place (including the rotation for `ROTATION_REQUIRED`); project, clip, style; and show factual status text.
- **Renderers may not:** reinterpret nouns, infer identity, override UNKNOWN or DIMENSION_MISMATCH, or create a primitive another producer refused. There is no FIELD fallback any more.

**Admission rules added for the non-identity producers.** They formalise support checks those producers already made; they are not semantic senses and do not extend the Registry. All are PROPOSED.

- `ADM.S5.SOURCE_STRUCTURE` (P04-S5-STRUCTURAL, PROPOSED): a matrix/operator structure whose support_status is EXPLICIT or DERIVED (G2); any other structural figure must cite source evidence
- `ADM.S5.DECLARED_TABLE` (P05-S5-DATA, PROPOSED): a SOURCE_DEFINED numeric dataset with provenance
- `ADM.DECLARED.COORDINATE_TABLE` (P02-DECLARED-DATA-PRIMITIVE, PROPOSED): declared coordinate columns and a source (CSV upload or in-text table)
- `ADM.PHENOMENON.CONCEPTUAL_SCHEMATIC` (P08-PHENOMENON-SCHEMATIC, PROPOSED): source evidence for the phenomenon family; not a mathematical use of the word (MATH.* sense); a licensed schematic renderer for its requirement
- `ADM.DOCUMENT_STRUCTURE` (P07-RESEARCH-GRAPH, PROPOSED): nodes and edges of the document's own structure (no semantic identity)

## C. Cutover Sequence Results

The cutovers were applied in the prescribed order. A test-only switch, `cutoverCheckpoint`, lets each checkpoint be built and compared. Production never passes it, and a test checks that the runtime does not.

After each cutover the census compares what every host would draw on the 154 fixed inputs:
- every corpus case;
- the test paper;
- the 3A.1 mixed papers;
- the phenomenon texts;
- the +x cone and the unit sphere.

| Cutover | Target producers | Producers whose visible candidates changed | Unrelated changes | Visible totals before → after (changed producers) |
|---|---|---|---|---|
| CUTOVER-1 | P01 | P01, P03 | none | P01 85 → 56; P03 10 → 19 |
| CUTOVER-2 | P03 | P03, P11 | none | P03 19 → 2; P11 70 → 48 |
| CUTOVER-3 | P01, P06 | P01, P03, P06 | none | P01 56 → 65; P03 2 → 0; P06 10 → 3 |
| CUTOVER-4 | P04 | none | none | no change |
| CUTOVER-5 | P08, P10, P11, P12 | P08, P10, P11, P12 | none | P08 159 → 156; P10 154 → 152; P11 48 → 43; P12 12 → 9 |
| CUTOVER-6 | — (no visible candidates) | none | none | no change |
| CUTOVER-7 | P02, P05, P13 | none | none | no change |

Totals over 154 inputs, pre-cutover → production: P01 85 → 65 · P02 1 → 1 · P03 10 → 0 · P04 23 → 23 · P05 1 → 1 · P06 10 → 3 · P08 159 → 156 · P10 154 → 152 · P11 70 → 43 · P12 12 → 9 · P13 0 → 0

Totals over 154 inputs, pre-cutover → production: P01 85 → 65 · P02 1 → 1 · P03 10 → 0 · P04 23 → 23 · P05 1 → 1 · P06 10 → 3 · P08 159 → 156 · P10 154 → 152 · P11 70 → 43 · P12 12 → 9 · P13 0 → 0

**Checkpoint findings:**
- **CUTOVER-1 alone reproduces the Phase 2 fallthrough.** Once P01 refuses a false identity, the host's branch cascade (the profile renderer is reached only when no primitive takes the stage) let 9 more inputs reach the canonical profile renderer (P03 10 → 19). This is why CUTOVER-2 exists. P03 is declared a cascade dependent of P01, so this change is expected, not unrelated.
- **CUTOVER-2 closes the fallthrough**, for good by checkpoint 3.
- **CUTOVER-4 changed nothing.** Every S5 structural figure in the set already met its support rule, after fixing the one real regression I introduced (O).
- **CUTOVER-6 and CUTOVER-7 changed no visible candidate.** Formula candidates have no visible path, and every declared-data figure has its declaration and provenance.
- **No cutover changed an unrelated producer.** A test enforces this.

## D. Suppressed Old Figures

This lists every input-and-producer pair whose visible candidates shrank at each cutover, generated from the checkpoints. The first 60 pairs per cutover are shown; the full list is regenerable.

**CUTOVER-1** — suppressed 39 input-producer pairs, newly admitted 18.

- Suppressed: SC-02: P01: CONE · SC-03: P01: CONE · SC-06: P01: CUBOID · SC-07: P01: CYLINDER · SC-08: P01: SPHERE · SC-09: P01: SPHERE · SC-10: P01: SPHERE · SC-22: P01: CONE · SC-23: P01: CONE · SC-27: P01: SPHERE · SC-28: P01: CUBOID · SC-31: P01: SPHERE · SC-32: P01: SPHERE · SC-33: P01: SPHERE · SC-42: P01: SPHERE · SC-44: P01: SPHERE · W-B1: P01: CONE · W-P2: P01: CONE · W-P3: P01: CONE · W-U1: P01: SPHERE · W-M2: P01: CONE · W-UNIT-MIX: P01: CYLINDER · W-REF-02: P01: SPHERE · W-D1-01: P01: SPHERE · W-D1-05: P01: CONE · W-D1-07: P01: SPHERE · W-D1-09: P01: SPHERE · W-3A2-IB-03: P01: CYLINDER · W-3A2-SYM-01: P01: SPHERE · W-3A2-SYM-02: P01: ELLIPSOID · W-3A2-SYM-03: P01: CUBOID · W-3A2-SYM-08: P01: SPHERE · W-3B-NEG-01: P01: CYLINDER · W-3B-DIM-02: P01: SPHERE · W-3B-ZH-01: P01: SPHERE · W-3B-ZH-03: P01: SPHERE · W-3B-UNK-01: P01: CONE · TEST-PAPER: P01: SPHERE, SPHERE · UNIT-SPHERE: P01: SPHERE
- Newly admitted: SC-18: P01: SPHERE · SC-24: P01: CONE · SC-45: P01: SPHERE · W-O2: P01: CONE · W-UN1: P01: SPHERE · W-UN2: P01: SPHERE · W-3A2-SYM-04: P01: SPHERE · W-3A2-SYM-05: P01: SPHERE · W-3A2-SYM-06: P01: CONE · W-3B-SYM-03: P01: ELLIPSOID · PLUS-X-CONE: P01: CONE · SC-10: P03: SPHERE, BALL · SC-32: P03: SPHERE · SC-33: P03: SPHERE · W-U1: P03: SPHERE · W-D1-09: P03: SPHERE, BALL · W-3B-DIM-02: P03: SPHERE · UNIT-SPHERE: P03: SPHERE

**CUTOVER-2** — suppressed 34 input-producer pairs, newly admitted 0.

- Suppressed: SC-10: P03: SPHERE, BALL · SC-12: P03: SPHERE · SC-13: P03: SPHERE · SC-32: P03: SPHERE · SC-33: P03: SPHERE · W-U1: P03: SPHERE · W-D1-08: P03: SPHERE · W-D1-09: P03: SPHERE, BALL · W-3A2-DIM-02: P03: SPHERE · W-3A2-DIM-03: P03: SPHERE · W-3A2-DIM-12: P03: 3D_COORDINATE_SPACE · W-3A2-DIM-13: P03: 3D_COORDINATE_SPACE · W-3B-DIM-01: P03: 3D_COORDINATE_SPACE · W-3B-DIM-02: P03: SPHERE · UNIT-SPHERE: P03: SPHERE · SC-10: P11: MATHEMATICAL_OBJECT, MATHEMATICAL_OBJECT · SC-12: P11: MATHEMATICAL_OBJECT · SC-13: P11: MATHEMATICAL_OBJECT · SC-32: P11: MATHEMATICAL_OBJECT · SC-33: P11: MATHEMATICAL_OBJECT · W-U1: P11: MATHEMATICAL_OBJECT · W-U2: P11: MATHEMATICAL_OBJECT · W-C3: P11: MATHEMATICAL_OBJECT · W-D1-08: P11: MATHEMATICAL_OBJECT · W-D1-09: P11: MATHEMATICAL_OBJECT, MATHEMATICAL_OBJECT · W-3A2-DIM-02: P11: MATHEMATICAL_OBJECT · W-3A2-DIM-03: P11: MATHEMATICAL_OBJECT · W-3A2-DIM-12: P11: MATHEMATICAL_OBJECT · W-3A2-DIM-13: P11: MATHEMATICAL_OBJECT · W-3B-DIM-01: P11: MATHEMATICAL_OBJECT · W-3B-DIM-02: P11: MATHEMATICAL_OBJECT · TEST-PAPER: P11: MATHEMATICAL_OBJECT · RICH-2: P11: MATHEMATICAL_OBJECT, MATHEMATICAL_OBJECT · UNIT-SPHERE: P11: MATHEMATICAL_OBJECT

**CUTOVER-3** — suppressed 9 input-producer pairs, newly admitted 9.

- Suppressed: SC-11: P03: SPHERE · W-3A2-DIM-01: P03: SPHERE · SC-33: P06: MANIFOLD · SC-46: P06: MANIFOLD · SC-47: P06: ORBIT · W-R3: P06: MANIFOLD · RICH-1: P06: VECTOR_FIELD · RICH-2: P06: TRAJECTORY · RICH-5: P06: MANIFOLD
- Newly admitted: SC-08: P01: SPHERE(REP) · SC-09: P01: SPHERE(REP) · SC-11: P01: SPHERE(REP) · SC-30: P01: SPHERE(REP) · W-D1-07: P01: SPHERE(REP) · W-3A2-DIM-01: P01: SPHERE(REP) · W-3A2-DIM-04: P01: SPHERE(REP) · W-3A2-DIM-07: P01: SPHERE(REP) · W-3A2-DIM-13: P01: SPHERE(REP)

**CUTOVER-4** — suppressed 0 input-producer pairs, newly admitted 0.

**CUTOVER-5** — suppressed 8 input-producer pairs, newly admitted 0.

- Suppressed: SC-48: P08: ROTATION · RICH-1: P08: ROTATION, INSTABILITY · SC-48: P10: ROTATION · RICH-1: P10: ROTATION · SC-48: P11: PHENOMENON_CONCEPT, BEHAVIOR_PROCESS · RICH-1: P11: PHENOMENON_CONCEPT, PHENOMENON_CONCEPT, BEHAVIOR_PROCESS · SC-48: P12: ROTATION · RICH-1: P12: ROTATION, INSTABILITY

**CUTOVER-6** — suppressed 0 input-producer pairs, newly admitted 0.

**CUTOVER-7** — suppressed 0 input-producer pairs, newly admitted 0.

## E. Newly Admitted Figures

This lists every visible candidate that appears at a cutover and was not there before.
- **At CUTOVER-1, P01:** identities the gate establishes that the legacy binder refused or merged away:
  - SC-18, SC-24, SC-45, W-O2, W-UN1, W-UN2: separate objects under D2, and stated identities the binder had merged by value or refused;
  - W-3A2-SYM-04/05/06: referent-anchored symbols;
  - W-3B-SYM-03: an ellipsoid parameterised by the tuple (a, b, c);
  - PLUS-X-CONE: the +x cone.
- **At CUTOVER-1, P03:** the transient fallthrough (SC-10, SC-32, SC-33, W-U1, W-D1-09), which CUTOVER-2 removes.
- **At CUTOVER-3:** 9 representation-bound spheres: SC-08, SC-09, SC-11, SC-30, W-D1-07, W-3A2-DIM-01/04/07/13 (S², the two-sphere, and the Riemann, celestial and Bloch spheres). Each is now drawn as an explicit `REPRESENTATION` card that names its rule and losses. Before, it was either a 01 Sphere identity or the canonical fallback.

The per-cutover lists are in D, under "Newly admitted".

## F. Identity vs Representation Results

These are the production witnesses. Each is built twice through the real pipeline: pre-cutover (checkpoint 0) and production.

| Witness | Text | Pre-cutover visible | Production visible | Canonical admission (P01 / P03) |
|---|---|---|---|---|
| nilpotent cone | The nilpotent cone has dimension 2 and r = 3 and h = 4. | CONE BOUND_LOCAL_FRAME | nothing | P01 DENIED NONE (SEMANTIC_TYPE_MISMATCH) |
| light cone | Consider the light cone at the event, with h = 1 and radius 2. | CONE BOUND_LOCAL_FRAME | nothing | P01 DENIED NONE (SEMANTIC_TYPE_MISMATCH) |
| Hilbert cube | The Hilbert cube has side 1. | CUBOID BOUND_LOCAL_FRAME | nothing | P01 DENIED NONE (DIMENSION_MISMATCH) |
| cylinder set | A cylinder set in the path space with radius 2 and height 3. | CYLINDER BOUND_LOCAL_FRAME | nothing | P01 DENIED NONE (SEMANTIC_TYPE_MISMATCH) |
| S^3 | The manifold is homeomorphic to the three-sphere S^3. | canonical 01 SPHERE (profile renderer) | nothing | P03 DENIED NONE (DIMENSION_MISMATCH); P01 DENIED NONE (DIMENSION_MISMATCH) |
| unit sphere, no context | The theorem explicitly concerns a unit sphere and its surface topology. | SPHERE BOUND_LOCAL_FRAME | nothing | P03 DENIED NONE (INSUFFICIENT_EVIDENCE); P01 DENIED NONE (INSUFFICIENT_EVIDENCE) |
| 球體 | 一個球體，半徑 1。 | SPHERE BOUND_LOCAL_FRAME | nothing | P01 DENIED NONE (REPRESENTATION_NOT_IMPLEMENTED) |
| UNKNOWN phrase | A toroidal cone of radius 2 and height 3. | CONE BOUND_LOCAL_FRAME | nothing | P01 DENIED NONE (UNKNOWN) |
| sphere 1 m | A sphere of radius 1 m. | SPHERE BOUND_LOCAL_FRAME | SPHERE IDENTITY · BOUND_LOCAL_FRAME | P01 ADMITTED IDENTITY |
| sphere 1 m + 1 km | A sphere of radius 1 m. A sphere of radius 1 km. | SPHERE BOUND_LOCAL_FRAME | SPHERE IDENTITY · BOUND_LOCAL_FRAME; SPHERE IDENTITY · BOUND_LOCAL_FRAME | P01 ADMITTED IDENTITY; P01 ADMITTED IDENTITY |
| right circular cone | A right circular cone has radius 3 cm and height 4 cm. | CONE BOUND_LOCAL_FRAME | CONE IDENTITY · BOUND_LOCAL_FRAME | P01 ADMITTED IDENTITY |
| +x cone | A cone of radius 1 and height 2 with base centered at (0, 0, 0) and apex at (2, 0, 0). | nothing | CONE IDENTITY · ROTATED · BOUND | P01 ADMITTED IDENTITY |
| S^2 (representation) | Let X be homeomorphic to S^2. | canonical 01 SPHERE (profile renderer) | SPHERE REPRESENTATION · BOUND_LOCAL_FRAME | P01 ADMITTED REPRESENTATION |
| Riemann sphere (representation) | The Riemann sphere of radius 1 centered at (0, 0, 0). | SPHERE BOUND | SPHERE REPRESENTATION · BOUND | P01 ADMITTED REPRESENTATION |
| 球面 radius 1 | 一個球面，半徑 1。 | SPHERE BOUND_LOCAL_FRAME | SPHERE IDENTITY · BOUND_LOCAL_FRAME | P01 ADMITTED IDENTITY |
| cylinder radius −1 | A cylinder of radius -1 and height 2. | nothing | nothing | P01 DENIED IDENTITY (INVALID_PARAMETERS) |
| cylinder not a valid solid | A cylinder of radius 1 and height 2 is not a valid solid. | CYLINDER BOUND_LOCAL_FRAME | nothing | P01 DENIED IDENTITY (VALIDITY_DENIED_BY_SOURCE) |
| cylinder not a solid | A cylinder of radius 1 and height 2 is not a solid. | CYLINDER BOUND_LOCAL_FRAME | nothing | P01 DENIED NONE (SCOPE_NOT_ASSERTED) |
| cone, base only | A right circular cone with base radius 1 and height 2 has its base centered at (0, 0, -3). | CONE BOUND | CONE IDENTITY · BOUND | P01 ADMITTED IDENTITY |
| cone, ambiguous point | A cone of radius 1 and height 3 is centered at (5, 5, 0). | CONE BOUND_LOCAL_FRAME | CONE IDENTITY · BOUND_LOCAL_FRAME | P01 ADMITTED IDENTITY |

## G. Buildability Results

`SEMANTIC IDENTITY ≠ BUILDABILITY` is preserved:
- **The cylinder of radius −1** is identity-bound (`GEOM.CYLINDER`, `IDENTITY`) and **NOT_BUILDABLE** (`INVALID_PARAMETERS`).
  - The reason is the frozen 04 Cylinder constructor's own message: "cylinder radius must be finite and greater than zero".
  - No primitive object is constructed: the card has no `object`, and a test checks this.
- **"… is not a valid solid"** keeps identity; buildability is denied with `VALIDITY_DENIED_BY_SOURCE`.
- **Semantic UNKNOWN is never used for a buildability failure.**
- **No primitive mathematics is copied into semantic-core.** Validation calls the frozen constructors (3A.2 test).

| Witness | Identity | Buildability | Parameter validation | Placement | Pose |
|---|---|---|---|---|---|
| sphere 1 m | DIRECT_BIND 3D.PRIMITIVE.SPHERE | BUILDABLE | VALID | LOCAL_FRAME | — |
| right circular cone | DIRECT_BIND 3D.PRIMITIVE.CONE | BUILDABLE | VALID | LOCAL_FRAME | — |
| +x cone | DIRECT_BIND 3D.PRIMITIVE.CONE | BUILDABLE | VALID | ROTATION_REQUIRED | R·ẑ = (1, 0, 0) |
| 球面 radius 1 | DIRECT_BIND 3D.PRIMITIVE.SPHERE | BUILDABLE | VALID | LOCAL_FRAME | — |
| cylinder radius −1 | DIRECT_BIND 3D.PRIMITIVE.CYLINDER | NOT_BUILDABLE (INVALID_PARAMETERS) | cylinder radius must be finite and greater than zero | NOT_EVALUATED | — |
| cylinder not a valid solid | DIRECT_BIND 3D.PRIMITIVE.CYLINDER | NOT_BUILDABLE (VALIDITY_DENIED_BY_SOURCE) | VALIDITY_DENIED_BY_SOURCE | NOT_EVALUATED | — |
| cone, base only | DIRECT_BIND 3D.PRIMITIVE.CONE | BUILDABLE | VALID | PLACED | — |
| cone, ambiguous point | DIRECT_BIND 3D.PRIMITIVE.CONE | BUILDABLE | VALID | REFERENCE_AMBIGUOUS | — |

## H. Placement Results

Placement happens after admission and buildability. For the +x cone:
- identity is admitted and it is buildable;
- placement is `ROTATION_REQUIRED`;
- the centre is the axis midpoint of the stated base and apex, (1, 0, 0);
- the figure carries `pose.rotation = R`, with R·ẑ = +x (Rodrigues).

**How the scene draws it.** The scene draws the unchanged canonical 05 Cone through a **posed camera**:
- viewing R·X with camera C equals viewing X with camera C′ = (θ′, φ′), followed by a screen roll ψ about the view axis, which perspective leaves unchanged;
- the object is built at Rᵀc, so that the rotation about its own centre is exact.

A test checks this identity on 100 random cameras and axes (error < 1e-9). The earlier check gave 2e-13.

**What did not change.**
- The primitive and its renderer (`pcs-primitive-cone.js`, `pcs-primitive-cone-render.js`) are untouched.
- The identity is not rewritten: the figure is still a `CONE`, and the canonical +z convention no longer rejects it.
- Other placements are as before: base-only is `PLACED` with the +z axis as a disclosed PCS_ASSUMPTION; a bare "centered at" is `REFERENCE_AMBIGUOUS`, drawn in the local frame with the point shown.

## I. S^3 Fallthrough Removal

The fallthrough is removed at two independent points:

1. **Pipeline (CUTOVER-2).** `admitMathProfile` removes every canonical object that no admitted referent authorizes before the profile reaches the renderer. For S³ the canonical `SPHERE` object is `DENIED` (`DIMENSION_MISMATCH`), the canonical axes go with it, and `canRender3D` is false. The same happens to:
   - the canonical `BALL` (`REPRESENTATION_NOT_IMPLEMENTED`);
   - the bare-term `3D_COORDINATE_SPACE` (`NO_REGISTERED_RULE`).
2. **Host.** `pcs-generic-model-space.js` draws the profile only if `rendererProfile.admission.status === "ADMITTED"`. Otherwise it shows `PRODUCTION MATHEMATICAL PROFILE · NOTHING ADMITTED FOR DRAWING · SPHERE: DIMENSION_MISMATCH`.

**Evidence.** In the browser, on the real page:
- the pre-cutover checkout drew the 3D profile renderer for S³;
- the cutover checkout shows the card `TOP.SPHERE_K · NOT ADMITTED · DIMENSION_MISMATCH` and no renderer (P).

**Nothing composes the refused sphere either.** S6 no longer has the canonical-sphere component. The 3A shadow's `CANONICAL_SPHERE_DISAGREEMENT` no longer occurs, and a test checks that.

**A denied identity may still be represented** through an explicit rule. For example, "Let X be homeomorphic to S^2." is drawn as a `REPRESENTATION` card under `REP.TOPOLOGICAL_S2.ROUND_REPRESENTATIVE`, with its losses and "does not assert a radius" disclosed.

## J. SURFACE ≠ SOLID Result

**The canonical invariant** (human decision E, generalised in the final acceptance fix):

| Surface — may take a surface primitive's identity | Solid — never a surface primitive's identity |
|---|---|
| sphere, round sphere, 球面 → `GEOM.SPHERE` → 01 Sphere | solid sphere, ball, 球體, 三維球 → `GEOM.BALL` → `NOT_IMPLEMENTED` |
| ellipsoid, 橢球面 → `GEOM.ELLIPSOID` → 02 Ellipsoid | solid ellipsoid, solid spheroid, 橢球體 → `GEOM.SOLID_ELLIPSOID` → `NOT_IMPLEMENTED` |

**Implementation:**
- **Registry.** "solid" is no longer an establishing modifier of `GEOM.SPHERE` or `GEOM.ELLIPSOID`. Each surface sense names its solid counterpart (`solid_sense`).
- **New sense.** `GEOM.SOLID_ELLIPSOID` is added (primitive `null`, carrier SOLID, PROPOSED). It is the only new sense, and the invariant requires it.
- **Chinese.** 橢球體 moved to `GEOM.SOLID_ELLIPSOID`; 球體 was already `GEOM.BALL`.
- **Gate.** A "solid" modifier on a surface head selects the solid sense.
- **Dimension record.** The carrier now comes from the sense.
- **Ablation.** `SURFACE_SOLID` restores the pre-fix reading (a test shows "solid sphere" then binds 01 Sphere). That proves the guard is the rule.
- **Primitives.** 01 Sphere and 02 Ellipsoid are not modified. No surrogate REPRESENTATION_BIND is registered, so a solid is not drawn at all.
- **Consistency.** A solid cylinder / cone / cuboid keeps its identity: those primitives are themselves solid regions.

**Witness results.** These are fixtures written before the code (`2591db4`), run through the production pipeline (test) and through the real page in Chromium (both checkouts, 0 page errors):

| Source | Sense | Carrier | Identity | Pre-cutover page | Cutover page |
|---|---|---|---|---|---|
| A sphere of radius 1. / A round sphere of radius 1. | GEOM.SPHERE | SURFACE | DIRECT_BIND 01 Sphere | drawn | **drawn** |
| 一個球面，半徑 1。 | GEOM.SPHERE | SURFACE | DIRECT_BIND 01 Sphere | drawn | **drawn** |
| A solid sphere of radius 1. | GEOM.BALL | SOLID | NOT_BOUND · NOT_IMPLEMENTED | drawn as 01 Sphere | **not drawn** · `GEOM.BALL · NOT ADMITTED · REPRESENTATION_NOT_IMPLEMENTED` |
| A ball of radius 1. | GEOM.BALL | SOLID | NOT_BOUND · NOT_IMPLEMENTED | — | not drawn |
| 一個球體，半徑 1。 / test-paper sentence 6 | GEOM.BALL | SOLID | NOT_BOUND · NOT_IMPLEMENTED | drawn as 01 Sphere | **not drawn** |
| An ellipsoid with semi-axes (2, 1, 1) is centered at (0, 0, 0). | GEOM.ELLIPSOID | SURFACE | DIRECT_BIND 02 Ellipsoid | drawn | **drawn** |
| 一個橢球面，半軸為 (3, 2, 1)。 | GEOM.ELLIPSOID | SURFACE | DIRECT_BIND 02 Ellipsoid | — | drawn |
| A solid ellipsoid with semi-axes (2, 1, 1). | GEOM.SOLID_ELLIPSOID | SOLID | NOT_BOUND · NOT_IMPLEMENTED | drawn as 02 Ellipsoid | **not drawn** · `GEOM.SOLID_ELLIPSOID · NOT ADMITTED · REPRESENTATION_NOT_IMPLEMENTED` |
| 一個橢球體，半軸為 (3, 2, 1)。 | GEOM.SOLID_ELLIPSOID | SOLID | NOT_BOUND · NOT_IMPLEMENTED | drawn as 02 Ellipsoid | **not drawn** |
| A solid spheroid with a = b = 2 and c = 1, centered at (0, 0, 0). | GEOM.SOLID_ELLIPSOID | SOLID | NOT_BOUND · NOT_IMPLEMENTED | — | not drawn |
| A solid cylinder of radius 1 and height 2. | GEOM.CYLINDER | — | DIRECT_BIND 04 Cylinder | — | drawn (a counterpart: the primitive is itself solid) |

**Fixture migration**, under `HUMAN_DECISION_3B_FINAL_SURFACE_NE_SOLID`:
- **Corrected, with the old expectation kept in history:** W-C2, W-UN1, W-REF-02, W-REF-03, W-3A2-SYM-04, W-3A2-SYM-07, W-3A2-SYM-08, and admission witness AW-01. These used "solid sphere" as the 01 Sphere positive.
- **Companions keep the rule each case was written to test.** Each correction has a `-SURFACE` companion (for example W-UN1-SURFACE for units, W-REF-02-SURFACE for conflicts, SYM-04-SURFACE for symbol anchors), written with "round sphere".
- **Test inputs updated to "round sphere"**, each with an in-file note, where a test meant a surface sphere: the 3A.2 symbol test, the declared A/B tests, and the shadow counterpart.
- The 3B correction SC-42 (球體) is unchanged.

## K. Producer No-Bypass Result

The Phase 3A.2 no-bypass invariant still holds. Every producer is `SHADOW_OBSERVED`, `NOT_APPLICABLE` or `UNREACHABLE`, and none is `NOT_OBSERVED` (test).

A new 3B test also requires, for every observed visible producer:
- a named admission enforcement, which must be a pipeline admission function for a Workspace producer; or
- a stated gap.

A second test goes through every input and checks that every candidate a host draws has an `ADMITTED` entry. This covers primitive figures, phenomena, S5 figures, data figures, canonical profile objects and sketches.

| Producer | Source class | Shadow status | Cutover | Admission decided in (pipeline) | Renderer-side guard (host) | Gap |
|---|---|---|---|---|---|---|
| P01-SOURCE-PRIMITIVE | SOURCE_TEXT | SHADOW_OBSERVED | CUTOVER-1/3 | admitSourcePrimitives | pcs-primitive-scene.js isAdmitted() | — |
| P02-DECLARED-DATA-PRIMITIVE | DECLARED_DATA | SHADOW_OBSERVED | CUTOVER-7 | admitDeclaredFigures | pcs-primitive-scene.js isAdmitted() | — |
| P03-CANONICAL-PROFILE-3D | SOURCE_TEXT | SHADOW_OBSERVED | CUTOVER-2 | admitMathProfile | pcs-generic-model-space.js profile.admission | — |
| P04-S5-STRUCTURAL | SOURCE_TEXT | SHADOW_OBSERVED | CUTOVER-4 | admitStructuralFigures | pcs-structural-scientific-figures-view.js | — |
| P05-S5-DATA | DECLARED_DATA | SHADOW_OBSERVED | CUTOVER-7 | admitDataFigures | pcs-structural-scientific-figures-view.js | — |
| P06-SKETCH-PIPELINE | SOURCE_TEXT | SHADOW_OBSERVED | CUTOVER-3 | admitSketches | research-workspace-runtime.js renderPipelineFigures | — |
| P07-RESEARCH-GRAPH | SOURCE_TEXT | SHADOW_OBSERVED | CUTOVER-5 | admitComposed (ADM.DOCUMENT_STRUCTURE) | — | document structure; admitted by rule, no per-node token |
| P08-PHENOMENON-SCHEMATIC | SOURCE_TEXT | SHADOW_OBSERVED | CUTOVER-5 | admitPhenomena | research-workspace-runtime.js phenomenonDisplayProfile (no FIELD fallback) | — |
| P09-PHENOMENON-INSPECTOR | SOURCE_TEXT | SHADOW_OBSERVED | CUTOVER-5 | admitPhenomena | reads the admitted graph.phenomena | — |
| P10-BEHAVIOR-MAP | SOURCE_TEXT | SHADOW_OBSERVED | CUTOVER-5 | admitBehaviors (inherited) | reads the admitted graph.behaviors | — |
| P11-INTEGRATED-MODEL | SOURCE_TEXT | SHADOW_OBSERVED | CUTOVER-5 | composed from admitted inputs only | reads the admitted model | — |
| P12-PHENOMENON-SIGNATURE | SOURCE_TEXT | SHADOW_OBSERVED | CUTOVER-5 | composed from admitted phenomena | reads the admitted signature | — |
| P13-FIND-IN-PCS | DECLARED_DATA | SHADOW_OBSERVED | CUTOVER-7 | admitComposed (PATH B) | reads the admitted search | — |
| P14-OBSERVATION-MATCHING | PCS_INTERNAL | SHADOW_OBSERVED | CUTOVER-7 | admitComposed (PATH C) | reads the admitted record | — |
| P15-CAPABILITY-LABELS | PCS_INTERNAL | SHADOW_OBSERVED | CUTOVER-7 | routed from the admitted graph (PATH C) | — | — |
| P16-MATH-INSPECTOR | SOURCE_TEXT | SHADOW_OBSERVED | CUTOVER-5 | admitComposed (TERM_LIST) | pcs-generic-model-space.js ADMISSION row | lists analyser terms (it draws nothing); the admission result is shown beside them |
| P17-FORMULA | SOURCE_TEXT | SHADOW_OBSERVED | CUTOVER-6 | admitComposed (DENIED: NO_ADMISSION_PATH) | — | no visible path exists |
| P18-BUILT-IN-PROFILES | PCS_INTERNAL | SHADOW_OBSERVED | CUTOVER-7 | — | pcs-generic-model-space.js labels PCS_INTERNAL | PATH C: author-built demo, labelled; no source identity is involved |
| P19-PRIMITIVE-PREVIEWS | PCS_INTERNAL | NOT_APPLICABLE | — | — | — | NOT_APPLICABLE |
| P20-LICENSED-FIGURE | SOURCE_TEXT | UNREACHABLE | — | — | — | UNREACHABLE; must get an envelope before being wired |
| P21-KAKEYA-RAIN-VIEWS | PCS_INTERNAL | UNREACHABLE | — | — | — | UNREACHABLE |
| P22-CONTRACT-ADMISSION | DECLARED_DATA | UNREACHABLE | — | — | — | UNREACHABLE |
| P23-ANALYSIS-CORE-SPHERE | PCS_INTERNAL | SHADOW_OBSERVED | CUTOVER-7 | — | index.html data-source-class=PCS_INTERNAL | PATH C: labelled PCS_INTERNAL; drawSphere reads no source |
| P24-EARTH-LAYERS | DECLARED_DATA | SHADOW_OBSERVED | CUTOVER-7 | — | — | declared data observed statically (declared-sources.mjs); the Earth runtime is not gated — unresolved, reported |
| P25-DEEP-SPACE | DECLARED_DATA | SHADOW_OBSERVED | CUTOVER-7 | — | — | declared data observed statically; the Deep Space runtime is not gated (lane not modified) — unresolved, reported |

**Admission entries over the input set:**

| Producer | ADMITTED | DENIED | NOT_A_CANDIDATE | Denial reasons |
|---|---|---|---|---|
| P01-SOURCE-PRIMITIVE | 65 | 102 | 0 | SEMANTIC_TYPE_MISMATCH 18; DIMENSION_MISMATCH 21; INSUFFICIENT_EVIDENCE 27; SCOPE_NOT_ASSERTED 7; CONFLICTING_PARAMETERS 3; REPRESENTATION_NOT_IMPLEMENTED 7; INVALID_PARAMETERS 5; MISSING_PARAMETER 8; UNKNOWN 3; UNIT_INCONSISTENT 1; AMBIGUOUS 1; VALIDITY_DENIED_BY_SOURCE 1 |
| P02-DECLARED-DATA-PRIMITIVE | 1 | 0 | 0 |  |
| P03-CANONICAL-PROFILE-3D | 30 | 22 | 0 | INSUFFICIENT_EVIDENCE 5; REPRESENTATION_NOT_IMPLEMENTED 3; DIMENSION_MISMATCH 8; NO_REGISTERED_RULE 6 |
| P04-S5-STRUCTURAL | 23 | 0 | 0 |  |
| P05-S5-DATA | 1 | 0 | 0 |  |
| P06-SKETCH-PIPELINE | 3 | 7 | 0 | INSUFFICIENT_EVIDENCE 2; REPRESENTATION_CONTRADICTS_SOURCE 2; UNKNOWN 1; NO_REGISTERED_RULE 2 |
| P07-RESEARCH-GRAPH | 154 | 0 | 0 |  |
| P08-PHENOMENON-SCHEMATIC | 9 | 3 | 147 | SEMANTIC_TYPE_MISMATCH 3 |
| P10-BEHAVIOR-MAP | 5 | 2 | 147 | SOURCE_PHENOMENON_SEMANTIC_TYPE_MISMATCH 2 |
| P11-INTEGRATED-MODEL | 43 | 0 | 0 |  |
| P12-PHENOMENON-SIGNATURE | 9 | 0 | 0 |  |
| P14-OBSERVATION-MATCHING | 154 | 0 | 0 |  |
| P15-CAPABILITY-LABELS | 154 | 0 | 0 |  |
| P16-MATH-INSPECTOR | 154 | 0 | 0 |  |
| P17-FORMULA | 0 | 154 | 0 | NO_ADMISSION_PATH (formula alignment is not a semantic authorization; no formula figure may be drawn until one is registered) 154 |

## L. Declared-Data Result

- **Workspace declared data (P02 CSV and in-text coordinate tables, P05 S5 datasets, P13 PCS dataset candidates)** goes through PATH B, with `DECLARATION` binding and no semantic claim.
  - Admission requires declared columns / a dataset, plus provenance.
  - Every declared figure in the input set qualified, so none was suppressed.
  - A CSV upload yields `POINT_CLOUD`, `DECLARED_DATA`, `DECLARATION` (test).
- **Earth and Deep Space** keep their declared-data provenance path from 3A.2. Their calculations, data and runtime code are unchanged (Q).
  - They are **not** reinterpreted with paper-language rules.
  - Their visualisations are **not** suppressed.
  - Records that only prove a script was loaded (the 41 module-level records) are **not** called admitted.
- **Unresolved gap.** The Earth and Deep Space runtimes are not gated by an admission token:
  - gating them would mean modifying `app.js` and `deep-space.js`, which this phase forbids for Deep Space;
  - their visible representations are backed by higher-level declared contracts (dataset manifests with source, frame and epoch; the body registry; the layer configuration), but 44 static PATH B records still lack a declaration adequate for admission (3A.2 N).
  - This is listed in S; I did not work around it.

## M. PCS-Internal Result

PCS-internal visualisations are explicitly identified as `PCS_INTERNAL` / `PCS_REPRESENTATION`:
- **The analysis-core sphere.** The canvas `#pcs-state-sphere` now carries `data-source-class="PCS_INTERNAL"`, `data-representation="PCS_REPRESENTATION"`, a title, and an ARIA label saying no source asserts its geometry. `drawSphere` still reads no engine or observation state (3A.2 test).
- **Built-in profiles.** The mode tag reads `PCS_INTERNAL · AUTHOR-BUILT DEMO · NOT ASSERTED BY ANY SOURCE`.
- **Workspace PCS-internal records.** P14 observation matching and P15 capability labels are PATH C entries with `semantic: null`.

**Export.** A PATH C entry is never exported as source-asserted geometry. The Markdown export's new "Representation Admission" section says: "PCS_INTERNAL entries are PCS's own representations and are not asserted by the source".

## N. Old-Test Migration Table

**Discipline.** Every old test whose result changed was classified before it was edited. Only OBSOLETE_SEMANTICS tests that follow from an explicit human decision had their expected result changed, and each edit carries a comment naming the decision and its old expectation. No snapshot was mass-updated. The full suite has **0 failures**; 24 tests are skipped (R).

| Test | Old expectation | New expectation | Classification | Human decision / reason |
|---|---|---|---|---|
| `pcs-primitive-scene.test.mjs:35` test paper counts | `{bound: 12, unbound: 7}`, 19 routes, 12 available | `{bound: 10, unbound: 12}`, 22 routes, 10 available, with per-sentence assertions (球體, radius −1, unit sphere, light cone, three-sphere) | OBSOLETE_SEMANTICS | D2 mention ≠ object; D7 unit sphere; 3B-E 球體 = B³; 3A.2/3B identity ≠ buildability; the core rule NO ADMISSION → NO DRAW |
| `pcs-production-unification.test.js:71` nD adapter / STATE_PHASE_SPACE figure | the S5 state-space figure exists | unchanged | **TRUE_REGRESSION**, in *my* new admission rule, fixed before commit | `ADM.S5.SOURCE_STRUCTURE` first required a G2 `support_status` from every structural figure. A state-space figure cites source evidence instead. The rule now requires G2 only for structure records. The test was not edited. |
| `pcs-evidence-panel.test.mjs` (5 tests) | panel content | unchanged | STILL_VALID (the input contract moved) | §6 renderer contract: the S5 view draws only admitted figures, so the fixture now carries the admission token. The expectations are untouched. |
| `pcs-production-unification.test.js:79` / `:88` canonical unit sphere reaches the renderer | the adapter labels a canonical sphere; `canRender3D` true | unchanged, and still passing | NEEDS_HUMAN_REVIEW | They test the adapter (`adaptProductionMathematicalRepresentation`), which is unchanged. At production level the sphere is now denied (`INSUFFICIENT_EVIDENCE`, D7). Their titles ("reaches the existing visible renderer") no longer describe production. Not edited. |
| `pcs-primitive-source-binding.test.mjs` (all) | legacy binder behaviour | unchanged, and still passing | STILL_VALID as a library test | The legacy binder is no longer the production authority. It survives for the checkpoint-0 census and the shadow comparison. Its semantics are obsolete for production (3A.1 / 3A.2 tables), but its unit tests still describe the module itself. |
| `mathematical-representation.test.js:34` | analyser lists SPHERE for "unit sphere S^3" | unchanged | STILL_VALID (analyser record) | The analyser term list is not a representation. At production the S³ sphere is denied. |
| `primitive-acceptance-sheet.md` L.8 (a document) | orange CONE card for the light cone | card `PHYS.LIGHT_CONE · NOT ADMITTED · SEMANTIC_TYPE_MISMATCH` | OBSOLETE_SEMANTICS | FULL_PHRASE sense (3A) |
| Shadow-system tests (3A, 3A.1, 3A.2) | shadow-era production state | migrated, each with an in-file note | OBSOLETE_SEMANTICS | core rule / terminal denial (next table) |

**Shadow-system tests migrated.** These are tests of the new system itself.

| Test | Old | New | Decision |
|---|---|---|---|
| `pcs-semantic-shadow.test.mjs` "S^3: the binder refuses, the canonical-sphere path would draw 01 Sphere…" | the fallthrough exists | "S^3: refused … no renderer falls through to 01 Sphere" | terminal denial |
| `pcs-semantic-shadow.test.mjs` "no renderer, producer or page script reads the semantic gate" | nothing reads semantic-core | only the pipeline (canonical admission) and the runtime (diagnostic shadow) read semantic-core, in code | cutover gives the gate authority |
| `pcs-semantic-shadow.test.mjs` "the production pipeline version is unchanged" | v4 | v5 in both, and the superseded version is recorded | stored-output semantics changed |
| `pcs-semantic-producers.test.mjs` "phenomenon: rotation … the shadow says so" | the shadow diagnoses; production still draws | the admission result denies both (`SEMANTIC_TYPE_MISMATCH`); nothing downstream inherits them | core rule |
| `pcs-semantic-3a2.test.mjs` RENDER_DIMENSION | `profile_renders_3d` true | false | terminal denial |
| `pcs-semantic-gate.test.mjs` history test | D1 + 3A.2 corrections | + the 3B correction list; a new test pins SC-42 | decision E |

## O. Export / Version Migration

- **Canonical result, separate from the shadow.** `graph.representationAdmission` is new and canonical (`canonical: true`).
  - `graph.semanticShadow` stays `DIAGNOSTIC / NON_CANONICAL / SHADOW_MODE` (schema `pcs-semantic-shadow-v3`, unchanged flags), and is not renamed.
  - After the cutover the shadow compares against the legacy binder, recomputed (`comparison_basis: LEGACY_BINDER_RECOMPUTED`), so the comparison stays useful.
- **JSON export.** `createExport` has a top-level `representationAdmission`, next to the graph (which still contains the shadow).
- **Markdown export and copy-for-AI.** A "Representation Admission" section lists the P01, P03 and P06 entries, plus every non-source-text entry, each with its source class, binding and reason.
- **Version.** `PRODUCTION_PIPELINE_VERSION` and the runtime's `PRODUCTION_PIPELINE_SCHEMA` are both `pcs-production-s3-s5-v5`, and a test checks they agree.
- **Stored graphs are not silently reinterpreted.** A stored v4 graph is not edited in place: its stored artifact is re-analysed by the current pipeline (the existing mechanism). The new graph records `productionPipeline.superseded_schema_version` and `reanalysed_at`. The superseded graph itself is not kept, which is noted in S.
- **Cache-busting.** The admission module is imported with `?v=authority-cutover-3b`.

## P. Production A/B Results

**Pipeline A/B** (`pcs-authority-cutover-3b.test.mjs`). The production graph is built pre-cutover (checkpoint 0) and as production; the assertions read the host inputs.

| # | Witness | OLD (pre-cutover production) | NEW (production) |
|---|---|---|---|
| A | nilpotent cone | 05 Cone drawn | no 05 Cone identity; card `ALG.NILPOTENT_CONE · NOT ADMITTED · SEMANTIC_TYPE_MISMATCH`; no P03 fallthrough |
| B | S^3 | canonical 01 Sphere through the profile renderer | no 01 Sphere anywhere (P01, P03, S6) |
| C | sphere radius 1 m | figure | figure: 01 Sphere `IDENTITY`, radius 1 m |
| C′ | 1 m + 1 km | (legacy merged by value) | two admitted objects with different entry ids |
| D | right circular cone r/h | figure | figure: 05 Cone `IDENTITY`, r 3, h 4 |
| E | +x cone | rejected (`CONFLICTING_PARAMETERS`) | admitted, buildable, `PLACED` + `ROTATION_REQUIRED`, R·ẑ = +x |
| F | 球體 | 01 Sphere bound | no 01 Sphere identity: `GEOM.BALL`, `REPRESENTATION_NOT_IMPLEMENTED` |

The mandatory negative witnesses all pass at production level, with no identity primitive and no P03 fallthrough: nilpotent cone, light cone, Hilbert cube, cylinder set, S³, unit sphere without context, 球體, and an UNKNOWN phrase ("toroidal cone").

**Browser A/B on the real page** (Chromium, `semantic-core/cutover-browser-acceptance.cjs`). For each witness, the script:
1. uploads a `.txt` paper through `#research-paper-file`;
2. presses the page's own import and ANALYZE buttons;
3. opens the MATHEMATICAL view;
4. reads the cards, the stage, the status line and the sketch panel.

It ran against a checkout of `26ff589` (pre-cutover) and against the cutover.

| Witness | Pre-cutover page (`26ff589`) | Cutover page |
|---|---|---|
| A nilpotent cone | DRAWN · #1 CONE · LOCAL FRAME · status: SOURCE PRIMITIVES · 1 DRAWN FROM SOURCE PARAMETERS · 0 NOT BUILDABLE | NOT DRAWN · #1 ALG.NILPOTENT_CONE · NOT ADMITTED · SEMANTIC_TYPE_MISMATCH · status: S5 · STRUCTURAL_RENDER 1 · DATA_RENDER 0 · SOURCE-SUPPORTED ONLY |
| B S^3 | NOT DRAWN · #1 SPHERE · NOT BUILDABLE · DIMENSION_MISMATCH · **3D profile renderer ACTIVE** · panel: Not drawn: SPHERE (NO_SCENE_OBJECT) · status: PRODUCTION MATHEMATICAL PROFILE · RENDERER ADAPTER ACTIVE | NOT DRAWN · #1 TOP.SPHERE_K · NOT ADMITTED · DIMENSION_MISMATCH · panel: Not drawn: SPHERE (NO_SCENE_OBJECT) · status: PRODUCTION MATHEMATICAL PROFILE · NOTHING ADMITTED FOR DRAWING · SPHERE: DIMENSION_MISMATCH |
| C sphere 1 m | DRAWN · #1 SPHERE · LOCAL FRAME · status: SOURCE PRIMITIVES · 1 DRAWN FROM SOURCE PARAMETERS · 0 NOT BUILDABLE | DRAWN · #1 SPHERE · LOCAL FRAME · status: SOURCE PRIMITIVES · 1 DRAWN FROM SOURCE PARAMETERS · 0 NOT DRAWN |
| D right circular cone | DRAWN · #1 CONE · LOCAL FRAME · status: SOURCE PRIMITIVES · 1 DRAWN FROM SOURCE PARAMETERS · 0 NOT BUILDABLE | DRAWN · #1 CONE · LOCAL FRAME · status: SOURCE PRIMITIVES · 1 DRAWN FROM SOURCE PARAMETERS · 0 NOT DRAWN |
| E +x cone | NOT DRAWN · #1 CONE · NOT BUILDABLE · CONFLICTING_PARAMETERS · status: nD MATHEMATICAL STRUCTURE DETECTED NOT RENDERABLE FROM SOURCE No explicit geometric or structural representati | DRAWN · #1 CONE · PLACED · ROTATED · status: SOURCE PRIMITIVES · 1 DRAWN FROM SOURCE PARAMETERS · 0 NOT DRAWN |
| F 球體 | DRAWN · #1 SPHERE · PLACED · status: SOURCE PRIMITIVES · 1 DRAWN FROM SOURCE PARAMETERS · 0 NOT BUILDABLE | NOT DRAWN · #1 GEOM.BALL · NOT ADMITTED · REPRESENTATION_NOT_IMPLEMENTED · status: nD MATHEMATICAL STRUCTURE DETECTED NOT RENDERABLE FROM SOURCE No explicit geometric or structural representati |
| unit sphere | DRAWN · #1 SPHERE · LOCAL FRAME · panel: Not drawn: SPHERE (NO_SCENE_OBJECT) · status: SOURCE PRIMITIVES · 1 DRAWN FROM SOURCE PARAMETERS · 0 NOT BUILDABLE | NOT DRAWN · #1 SPHERE · NOT ADMITTED · INSUFFICIENT_EVIDENCE · panel: Not drawn: SPHERE (NO_SCENE_OBJECT) · status: PRODUCTION MATHEMATICAL PROFILE · NOTHING ADMITTED FOR DRAWING · SPHERE: INSUFFICIENT_EVIDENCE |
| manifold not simply connected | **3D profile renderer ACTIVE** · sketches: MANIFOLD, TRAJECTORY · panel: Not drawn: TOPOLOGY (NOT_A_GEOMETRIC_OBJECT), REAL_SPACE (AMBIENT_SPACE_NOT_AN_OBJECT) · status: PRODUCTION MATHEMATICAL PROFILE · RENDERER ADAPTER ACTIVE | nothing drawn · panel: Not admitted: MANIFOLD (REPRESENTATION_CONTRADICTS_SOURCE), TRAJECTORY (NO_REGISTERED_RULE) · Not drawn: TOPOLOGY (NOT_A_GEOMETRIC_OBJECT), REAL_SPACE (AMBIENT_SPACE_NOT_AN_OBJECT) · status: PRODUCTION MATHEMATICAL PROFILE · NOTHING ADMITTED FOR DRAWING · 3D_COORDINATE_SPACE: NO_REGISTERED_RULE |

**Page errors: 0** on both checkouts. The page's remote data (backend, CDN) is blocked in this container on both, which is unrelated.

## Q. Full Test Results

| Run | Result |
|---|---|
| Semantic corpus | 161 / 161 cases hold |
| Semantic, 3A, 3A.1, 3A.2 and 3B tests (`pcs-semantic-*.test.mjs`, `pcs-authority-cutover-3b.test.mjs`) | **295 tests, 295 pass, 0 fail, 0 skipped** |
| 3B production admission tests (`pcs-authority-cutover-3b.test.mjs`) | 27 tests, all pass (counted above). They include the A/B witnesses, the negative witnesses, the production SURFACE ≠ SOLID witnesses, no construction without buildability in every renderer, the renderer contract, placement, no-draw-without-admission over 170 inputs, the ordered checkpoints, and the checkpoint-0 = v4 baseline check. The baseline was re-recorded from a v4 checkout (`080e411`) for the 170 inputs. |
| Producer coverage / no-bypass (`pcs-semantic-producers.test.mjs`, `pcs-semantic-declared.test.mjs`) | pass (counted above) |
| Primitive tests (`pcs-primitive-*.test.mjs`) | **435 tests, 435 pass, 0 fail** |
| Full Observatory suite (`node --test *.test.js *.test.mjs`) | **2301 tests, 2277 pass, 0 fail, 0 cancelled, 24 skipped** |
| Out-of-glob tests (alignment-gate, conformance, scientific-cartography, horizons-adapter, manifesto) | **145 tests, 145 pass, 0 fail** |
| Chromium browser acceptance (the real page, pre-cutover `26ff589` and final) | 14 witnesses (the 6 A/B, the unit sphere, 6 surface/solid, the manifold), both checkouts, 0 page errors (P, J) |
| Existing Workspace acceptance scripts (`s4`–`s9`, `s5` ×3, papers-models-registry, dual-model-space) | **not runnable here**, on the baseline and on the cutover alike: each needs the author's local PDFs (`~/Downloads/s41598-023-50661-9.pdf` and others) or a fixed CDP port. This is not a pass. |
| Lane guard, `semantic-core` lane, `26ff589^..716f280` | **exit 0 — PASS.** Nothing outside the lane, apart from 4 files permitted by the declared interface `admitted-representation` (`pcs-primitive-scene.js`, `pcs-structural-scientific-figures-view.js`, `pcs-primitive-scene.test.mjs`, `pcs-evidence-panel.test.mjs`). 7 shared files are listed for coordination (non-blocking, as the guard defines them): `pcs-production-unification.js`, `pcs-generic-model-space.js`, `research-workspace-runtime.js`, `research-workspace.js`, `index.html`, `pcs-authority-cutover-3b.test.mjs`, `scripts/lane-guard.mjs`. |
| Lane guard, negative control: `semantic-core` lane at the 3B commit `79f714b` (before the interface markers) | exit 1: the same 4 files are foreign without their markers |
| Lane guard, negative control: `figures` lane, `26ff589^..716f280` | exit 1: the semantic-core files are foreign to the figures lane |

**The interface** (`scripts/lane-guard.mjs`, `INTERFACES["admitted-representation"]`) works like this:
- **Contract:** semantic-core → admitted representation (admission token) → figures/render. The renderer draws only ADMITTED tokens and never decides admission; semantic-core never draws.
- **Who may change the files:** the interface names the lanes (`semantic-core`, `figures`) and the exact files.
- **The marker condition:** a change is permitted only while the file itself carries the marker `@pcs-interface admitted-representation` at the pushed revision. Remove the marker and the change is foreign again.
- **Tests:** a test checks that the markers are present and the interface is declared.
- **Pattern fix:** the semantic-core pattern now accepts digits in `PCS_SEMANTIC_*.md` names, so these reports belong to the lane.

**Scope checks against 3A.2 (`080e411`):**
- **Changed:** no `pcs-primitive-{sphere,ellipsoid,cuboid,cylinder,cone,point-cloud,curve,…}.js` or `-render.js`.
- **Changed:** nothing in `deep-space*`, `data/`, `app.js`, the Earth / OWID modules, `PCS_ENGINE` or `PCS_CONTINUITY`.
- **The only `pcs-primitive-*` file changed** is `pcs-primitive-scene.js`, the scene host (admission-token contract, posed drawing, interface marker), which is not primitive mathematics.
- **The final fix changed:**
  - `semantic-core/pcs-semantic-registry.js`, `pcs-semantic-gate.js`, `pcs-representation-admission.js`;
  - `semantic-core/fixtures/*.json`, `cutover-baseline-v4.json`, `cutover-browser-acceptance.cjs`;
  - `scripts/lane-guard.mjs`;
  - interface markers in the 4 interface files;
  - test inputs in `pcs-semantic-gate.test.mjs`, `pcs-semantic-3a2.test.mjs`, `pcs-semantic-declared.test.mjs`, `pcs-semantic-shadow.test.mjs`, `pcs-authority-cutover-3b.test.mjs`;
  - this report.

## R. Skips / Limitations

**Skips (24), reported separately. None became a PASS.**

| Count | Reason |
|---|---|
| 21 | The canonical formula corpus is not on this machine: "corpus not on this machine" (19), and "corpus absent at /Users/alvin/公式/physics-mathematics-corpus" (2) |
| 2 | "pdftotext is not installed" |
| 1 | "PCS_PHASE_L_PDF and PCS_PDFJS_DIR are not both present on this machine" |

**Limitations:**
- **No real paper ran through the browser.** The existing Workspace acceptance scripts could not run (Q), so no real paper went end to end in the browser. The browser A/B used text witnesses through the real upload flow.
- **Sketches are sharply reduced.** Only terms with a registered representation rule are drawn (MANIFOLD needs SIMPLY_CONNECTED stated; ORBIT, a periodic / closed orbit). TRAJECTORY, VECTOR_FIELD, CRITICAL_LINE and the rest are `NO_REGISTERED_RULE` until reviewed rules exist. I did not add rules to keep them visible.
- **Phenomenon schematics** remain conceptual schematics ("NOT VERIFIED FACT"), admitted under the PROPOSED rule `ADM.PHENOMENON.CONCEPTUAL_SCHEMATIC`. Only a phenomenon whose own evidence reads as a mathematical sense (`MATH.*`) is refused. A physical-looking use is admitted without being verified physics.
- **Some producers are admitted by rule, with no per-item token:**
  - P07 (research graph): document structure, `ADM.DOCUMENT_STRUCTURE`;
  - P16 (math inspector): it lists terms (not a representation), and the ADMISSION row now shows the result beside them.
- **Earth and Deep Space runtimes are not gated** (L), and they are **excluded from Phase 3B acceptance** (Acceptance scope). Their static declared records come from 3A.2; OBSERVED ≠ ADMITTED.
- **The insufficient-data line for 球體 is pre-existing wording.** The math status line still shows the adapter's own "nD MATHEMATICAL STRUCTURE DETECTED …" text. The card beside it states the actual reason (`GEOM.BALL · NOT ADMITTED · REPRESENTATION_NOT_IMPLEMENTED`).
- **Generated tables are not independent evidence.** The fixtures (`26ff589`) and the tests are the evidence.

## S. Human Acceptance Checklist

1. [ ] **Accept the core rule as implemented:** NO ADMISSION → NO DRAW for P01–P16, with the admission rules in B (all PROPOSED).
2. [ ] **Review the visible suppressions in D.** In particular:
   - the sketch panel reduction (P06 10 → 3);
   - the removal of canonical profile objects (P03 10 → 0);
   - the three refused mathematical-use phenomena.
3. [ ] **Review the newly admitted figures in E:**
   - the +x cone drawn rotated;
   - the referent-anchored symbol identities;
   - the representation-bound spheres drawn as explicit REPRESENTATION cards.
4. [x] ~~Decide on "solid sphere" and 橢球體~~. Resolved in the final fix: SURFACE ≠ SOLID (J). Review the new PROPOSED sense `GEOM.SOLID_ELLIPSOID` and the fixture migrations.
5. [ ] **Earth / Deep Space runtimes are excluded from this acceptance** (Acceptance scope). A later decision is still needed: gate them, or accept declared-contract authority, and declare or exempt the 44 PATH B records that cannot be admitted.
6. [ ] **Review the new PROPOSED admission rules**: `ADM.S5.SOURCE_STRUCTURE`, `ADM.S5.DECLARED_TABLE`, `ADM.DECLARED.COORDINATE_TABLE`, `ADM.PHENOMENON.CONCEPTUAL_SCHEMATIC`, `ADM.DOCUMENT_STRUCTURE`.
7. [ ] **Review the negation reading "is not a solid"** (decision A): it denies identity for solid primitives (cylinder, cone, cuboid) and is consistent with the surface primitives (01 Sphere, 02 Ellipsoid).
8. [ ] **Review the declared lane interface `admitted-representation`** (Q). The guard now passes. The 7 shared files are listed for coordination, as the guard defines them.
9. [ ] **Decide the NEEDS_HUMAN_REVIEW tests** in N (`pcs-production-unification.test.js:79/88` titles; the legacy binder tests).
10. [ ] **Stored graphs:** is re-analysis with `superseded_schema_version` acceptable, or should the superseded graph be kept (O)?
11. [ ] **Run the existing Workspace acceptance scripts** and the corpus-dependent tests on the author's machine.
12. [ ] Only after all of the above, **decide whether to freeze.** Nothing is frozen by this phase.

**Phase 3B stops here: READY_FOR_HUMAN_ACCEPTANCE.** No further phase has been started.
