# PCS Semantic Gate — Phase 3A.2 Shadow Report

**Phase:** 3A.2 — Semantic / Buildability / Declared-Data Boundary
**Mode:** IMPLEMENT / TEST / TRACE / DOCUMENT, **SHADOW MODE only**
**Branch:** `claude/laughing-feynman-14214u`
**Date:** 2026-09-26

> The gate is still a shadow. No visible production figure is suppressed, created, replaced or reordered. The rules for what is admitted to the page are unchanged.
>
> Things this phase did not change:
> - the frozen primitives;
> - Deep Space scientific calculations;
> - Earth calculations;
> - PCS residual mathematics.
>
> Outside `semantic-core/` and the `pcs-semantic-*` tests, exactly one line changed: the shadow's cache-busting import in `research-workspace-runtime.js`, from `?v=semantic-shadow-v2` to `v3`.
>
> Every registry entry is still `PROPOSED`. Nothing here is VALIDATED, PROVEN or FROZEN. Coverage means OBSERVED, not APPROVED.

The tables in A–F, H, J, K and M come from `node PCS_OBSERVATORY/semantic-core/report-3a2.mjs`. The generator reads:
- the fixtures;
- the gate;
- the admission module;
- the producer inventory;
- the declaration files that `index.html` really loads.

**Where the independent evidence is.**
- **Fixtures written first.** Commit `db2f422` holds the fixtures, written before any 3A.2 implementation line and committed on their own:
  - 37 corpus cases;
  - the SC-40 correction;
  - `admission-witnesses-v1.json`.
- **Tests.** They switch each new rule off in code (ablation) to show it is the rule, not the input, that decides.

**Corpus:** 128 / 128 cases hold

---

## A. Identity vs Buildability

**Canonical invariant:** `SEMANTIC_IDENTITY ≠ PARAMETER_VALIDITY ≠ BUILDABILITY`.

The gate now runs these steps in this order after identity:

```
TERM → REFERENT → SEMANTIC SENSE → IDENTITY / REPRESENTATION BINDING
     → PARAMETERS → PARAMETER VALIDATION → BUILDABILITY → PLACEMENT → (RENDER, not in shadow)
```

- **Parameter validation** is a new record on each decision: `parameter_validation {status: VALID | INVALID | NOT_EVALUATED, reasons, validator, detail}`.
  - It reuses the authoritative primitive validator: the frozen constructor (`PRIMITIVES[…].build` → `cylinder()`, `sphere()`, …).
  - A test checks that the gate reports the constructor's own error message, for example "cylinder radius must be finite and greater than zero".
  - A code check, with comments stripped, confirms that the gate, registry and extractor do not re-implement any `radius > 0` / `height > 0` rule.
  - Validation runs only when the parameter state is complete and consistent. Otherwise it reports `NOT_EVALUATED` together with what stopped it (for example `MISSING_PARAMETER`).
- **Buildability** combines three things:
  - the validation result;
  - the existing missing, conflict and unit checks;
  - the source's own validity claim, as the new build reason `VALIDITY_DENIED_BY_SOURCE`.
- **Invalid parameters never erase identity.** SC-40 is a geometric cylinder with `DIRECT_BIND`. Its buildability is refused twice, for two separate reasons:
  - `INVALID_PARAMETERS`, from the frozen 04 Cylinder constructor;
  - `VALIDITY_DENIED_BY_SOURCE`, from the sentence "is not a valid solid".
- **Nothing is validated or built before identity.** "The nilpotent cone of radius 2 and height 3 is not a valid solid." stays `NOT_EVALUATED` on both parameter validation and buildability.

| Case | Text | Sense | Identity | Parameters | Parameter validation | Buildability | Negation target → effect |
|---|---|---|---|---|---|---|---|
| SC-40 | A cylinder of radius −1 and height 2 is not a valid solid. | GEOM.CYLINDER | DIRECT_BIND | radius=-1, height=2 | INVALID (INVALID_PARAMETERS) | NOT_BUILDABLE (INVALID_PARAMETERS, VALIDITY_DENIED_BY_SOURCE) | VALIDITY → BUILDABILITY_DENIED |
| W-3A2-IB-01 | C is a cylinder with radius -1 and is not a valid solid. | GEOM.CYLINDER | DIRECT_BIND | radius=-1 | NOT_EVALUATED (MISSING_PARAMETER) | NOT_BUILDABLE (MISSING_PARAMETER, VALIDITY_DENIED_BY_SOURCE) | VALIDITY → BUILDABILITY_DENIED |
| W-3A2-IB-02 | A cylinder of radius -1 and height 2. | GEOM.CYLINDER | DIRECT_BIND | radius=-1, height=2 | INVALID (INVALID_PARAMETERS) | NOT_BUILDABLE (INVALID_PARAMETERS) | none |
| W-3A2-IB-03 | A cylinder of radius 1 and height 2 is not a valid solid. | GEOM.CYLINDER | DIRECT_BIND | radius=1, height=2 | VALID | NOT_BUILDABLE (VALIDITY_DENIED_BY_SOURCE) | VALIDITY → BUILDABILITY_DENIED |
| W-3A2-IB-04 | A sphere of radius -2 cm. | GEOM.SPHERE | DIRECT_BIND | radius=-2 | INVALID (INVALID_PARAMETERS) | NOT_BUILDABLE (INVALID_PARAMETERS) | none |

The A/B pair is W-3A2-IB-02 (invalid values, no claim) against W-3A2-IB-03 (valid values, claim denied). Identity is the same in both; buildability is refused in each for a different, single reason.

**Ablation `NEGATION_TARGET`:** turning the rule off brings back the 3A.1 sentence-level reading, and SC-40 loses its identity again (`NOT_BOUND`, `SCOPE_NOT_ASSERTED`).

## B. Negation Targeting

A negation now has a target: `negation_target ∈ {TYPE, VALIDITY, PARAMETER, OTHER}`, added in schema v2. The extractor sets it on the claim the negation belongs to. The gate turns each negation into an effect:

| Target | Example | Effect |
|---|---|---|
| TYPE, same kind as the referent | "C is not a cylinder." | `IDENTITY_NOT_ASSERTED` / `IDENTITY_DENIED` → identity `NOT_BOUND` (`SCOPE_NOT_ASSERTED`) |
| TYPE, another kind | "C is a cylinder … C is not a cone." | `OTHER_TYPE_DENIED`: no effect on the cylinder |
| TYPE, generic body word ("not a solid") | "The light cone is not a solid here." | `GENERIC_TYPE_DENIED_NO_EFFECT`, recorded for review |
| VALIDITY (valid, well-defined, admissible, realizable, constructible, possible, allowed, legitimate, proper) | "… is not a valid solid." | `BUILDABILITY_DENIED` → `VALIDITY_DENIED_BY_SOURCE`; identity untouched |
| PARAMETER | "… cannot both be true." | `PARAMETER_NOT_ASSERTED`: the parameters are `NEGATED`, so they are not D1 evidence either |
| OTHER | "… is not a good example." | `NO_EFFECT` |

The negation is not attached to every claim in its sentence. In "C is a cylinder with radius -1 and is not a valid solid.", the radius stays `AFFIRMED`, and a test checks this.

This is the smallest change that fits the existing claim schema: one payload field, no new claim kind.

| Case | Text | Negation (target → effect, predicate) | Identity | Buildability |
|---|---|---|---|---|
| W-3A2-NEG-01 | C is not a cylinder. | TYPE → IDENTITY_NOT_ASSERTED ("cylinder") | NOT_BOUND (SCOPE_NOT_ASSERTED) | NOT_EVALUATED (—) |
| W-3A2-NEG-02 | C is a cylinder of radius 1 and height 2. C is not a cone. | TYPE → OTHER_TYPE_DENIED ("cone") | DIRECT_BIND (—) | BUILDABLE (—) |
| W-3A2-NEG-03 | A cylinder of radius 2 and height 3 is not a good example. | OTHER → NO_EFFECT ("good example") | DIRECT_BIND (—) | BUILDABLE (—) |
| W-3A2-NEG-04 | A sphere of radius 2 and diameter 5 cannot both be true. | PARAMETER → PARAMETER_NOT_ASSERTED ("radius"); PARAMETER → PARAMETER_NOT_ASSERTED ("diameter") | NOT_BOUND (INSUFFICIENT_EVIDENCE) | NOT_EVALUATED (—) |

## C. Symbol Parameter Contract

Two invariants:
- `SYMBOL_ASSIGNMENT + RESOLVED_REFERENT_OR_SCHEMA → PARAMETER_CLAIM`
- `BARE_SYMBOL_ASSIGNMENT ≠ GEOMETRIC_IDENTITY`

**What the extractor records.** Every assignment attached to a mention, including chains such as `a = b = 2`, becomes a STATED `EQUATION` with `symbols[]`, `attached_to` and `clause`. The extractor does not decide what the symbol means.
- The old `r → radius` convention record is kept for `r`, `h`, `d` and `s`. It remains a `PCS_ASSUMPTION` and is never used as evidence.
- "radius r" (a relation with a symbolic value) becomes a `DEFINITION` claim `{defines_symbol, as_parameter}` attached to the referent.
- A free-standing "where r is the radial coordinate" becomes a clause-scoped `DEFINITION`.

**What the gate does.**
1. **Before the sense is decided,** the gate collects the symbol candidates and their local definitions. Only a *local definition* can feed D1 as a stated parameter relation (W-3A2-SYM-05, SYM-11).
2. **After the sense is decided,** it resolves each symbol, in this order:
   - A local definition that gives the symbol another meaning → `UNRESOLVED / DEFINED_OTHERWISE`.
   - A local definition naming a parameter → `RESOLVED / LOCAL_DEFINITION`.
   - A referent that is not a geometric sense → `UNRESOLVED / NO_RESOLVED_GEOMETRIC_REFERENT`.
   - A symbol listed in the referent sense's `symbol_schema` → `RESOLVED / RESOLVED_REFERENT_SCHEMA`.
   - Otherwise → `NOT_IN_REFERENT_SCHEMA`.
3. **Resolved symbols become DERIVED `PARAMETER` claims.** Their method is `SYMBOL_<anchor>`, and their inputs are the equation (plus the definition, if any). These claims go into buildability exactly like stated values, so a conflict with a stated value is detected in the normal way.
4. **Tuples.** For ellipsoids and cuboids, a tuple parameter is formed only when all three components are given.

**No circularity.** A schema-resolved symbol is added *after* the sense, and a test shows it never appears in the sense's context.

**`symbol_schema`** is a new field, `PROPOSED`, on the geometric senses:

| Sense | Symbols |
|---|---|
| sphere, ball | `r`, `d` |
| cone, cylinder | `r`, `h`, `d` |
| cube | `s` |
| ellipsoid | `a`, `b`, `c` → semi-axes [0..2] |
| cuboid, box | `a`, `b`, `c` → sides [0..2] |

This is the only registry expansion in this phase, and boundary 2 requires it. The registry now has version v2. Parameter *domains* are not in the registry.

**Symbol scope and locality (§5).**
- An assignment belongs only to the referent it is attached to.
- A free-standing definition reaches only its own clause.
- The same symbol can mean different quantities for different referents: `r` is radius 2 of S and radius 3 of C in one text, and a test checks this.
- An `r = 2` that is not attached to S is not a parameter of S (SYM-07).

**Ablation `SYMBOL_ANCHOR`:** turning the anchor rule off brings back the global `r → radius` convention, and "A sphere with r = 2." then binds and builds. With the rule on, it creates nothing.

| Case | Text | Referent sense | Identity | Symbols (status, anchor / reason) | Parameters used | Buildability |
|---|---|---|---|---|---|---|
| W-3A2-SYM-01 | A sphere with r = 2. | AMBIGUOUS | NOT_BOUND | r=2: UNRESOLVED (NO_RESOLVED_GEOMETRIC_REFERENT) | — | NOT_EVALUATED (—) |
| W-3A2-SYM-02 | The spheroid has a = b = 2 and c = 1. | AMBIGUOUS | NOT_BOUND | a=2: UNRESOLVED (NO_RESOLVED_GEOMETRIC_REFERENT); b=2: UNRESOLVED (NO_RESOLVED_GEOMETRIC_REFERENT); c=1: UNRESOLVED (NO_RESOLVED_GEOMETRIC_REFERENT) | — | NOT_EVALUATED (—) |
| W-3A2-SYM-03 | A cuboid with a = 3, b = 2, c = 0.5. | AMBIGUOUS | NOT_BOUND | a=3: UNRESOLVED (NO_RESOLVED_GEOMETRIC_REFERENT); b=2: UNRESOLVED (NO_RESOLVED_GEOMETRIC_REFERENT); c=0.5: UNRESOLVED (NO_RESOLVED_GEOMETRIC_REFERENT) | — | NOT_EVALUATED (—) |
| W-3A2-SYM-04 | Let S be a solid sphere. S has r = 2. | GEOM.SPHERE | DIRECT_BIND | r=2: RESOLVED → radius (RESOLVED_REFERENT_SCHEMA) | radius=2 DERIVED/SYMBOL_RESOLVED_REFERENT_SCHEMA | BUILDABLE (—) |
| W-3A2-SYM-05 | Let S be a sphere of radius r. S has r = 2. | GEOM.SPHERE | DIRECT_BIND | r=2: RESOLVED → radius (LOCAL_DEFINITION) | radius=2 DERIVED/SYMBOL_LOCAL_DEFINITION | BUILDABLE (—) |
| W-3A2-SYM-06 | Let C be a right circular cone. C has r = 3 and h = 4. | GEOM.CONE | DIRECT_BIND | r=3: RESOLVED → radius (RESOLVED_REFERENT_SCHEMA); h=4: RESOLVED → height (RESOLVED_REFERENT_SCHEMA) | radius=3 DERIVED/SYMBOL_RESOLVED_REFERENT_SCHEMA, height=4 DERIVED/SYMBOL_RESOLVED_REFERENT_SCHEMA | BUILDABLE (—) |
| W-3A2-SYM-07 | Let S be a solid sphere. In the metric, r = 2 is the radial coordinate. | GEOM.SPHERE | DIRECT_BIND | none | — | NOT_BUILDABLE (MISSING_PARAMETER) |
| W-3A2-SYM-08 | A solid sphere S has r = 2, where r is the radial coordinate. | GEOM.SPHERE | DIRECT_BIND | r=2: UNRESOLVED (DEFINED_OTHERWISE) | — | NOT_BUILDABLE (MISSING_PARAMETER) |
| W-3A2-SYM-09 | The spheroid has a = b = 2 and c = 1, centered at (0, 0, 0). | GEOM.ELLIPSOID | DIRECT_BIND | a=2: RESOLVED → semi_axes[0] (RESOLVED_REFERENT_SCHEMA); b=2: RESOLVED → semi_axes[1] (RESOLVED_REFERENT_SCHEMA); c=1: RESOLVED → semi_axes[2] (RESOLVED_REFERENT_SCHEMA) | semi_axes=[2,2,1] DERIVED/SYMBOL_RESOLVED_REFERENT_SCHEMA | BUILDABLE (—) |
| W-3A2-SYM-10 | Let C be the nilpotent cone. C has r = 3. | ALG.NILPOTENT_CONE | NOT_BOUND | r=3: UNRESOLVED (NO_RESOLVED_GEOMETRIC_REFERENT) | — | NOT_EVALUATED (—) |
| W-3A2-SYM-11 | A sphere with r = 2, where r is the radius. | GEOM.SPHERE | DIRECT_BIND | r=2: RESOLVED → radius (LOCAL_DEFINITION) | radius=2 DERIVED/SYMBOL_LOCAL_DEFINITION | BUILDABLE (—) |
| W-3A2-SYM-12 | r = 2. | no referent | — | — | — | — |

## D. Chinese Dimension Semantics

The Phase 3A.1 open `TRUE_REGRESSION` is fixed: `一個三維球面` now gives `DIMENSION_MISMATCH`, not `UNKNOWN`.

The extractor has a new mention rule, `ZH_K_SPHERE`, which runs before the bare Chinese heads:

`([一二兩三四五六七八九十]|digits|n|k|m)\s*[維维]\s*(球面|球(?![體体面]))`

| Form | Read as | Sense | Carrier | Intrinsic |
|---|---|---|---|---|
| 二維球面 | S² | `TOP.SPHERE_K`, k = 2 | SURFACE | 2 |
| 三維球面 | S³ | `TOP.SPHERE_K`, k = 3 | SURFACE | 3 |
| n維球面 | Sⁿ | `TOP.SPHERE_K`, k = n | SURFACE | n |
| 三維球 | solid 3-ball | `GEOM.BALL` | SOLID | 3 |
| 二維球 | 2-ball (a disk) | `GEOM.BALL` | SOLID | 2 |

- **What the number means.** The number is always the object's own (intrinsic) dimension. It is never read as an ambient space, and none of these forms is translated to `SPHERE`.
- **Variants handled.** Arabic numerals with spacing ("3 維球面"), and the simplified-script 维.
- **The only form already in the repository** is `三維球面`, in `pcs-primitive-source-binding.js:64` and its test at `:178`.

**Ablation `ZH_DIMENSION`:** turning the rule off in the extractor brings the 3A.1 regression back: `UNKNOWN`, with no `DIMENSION_MISMATCH`.

## E. Dimension Claim Model

Each decision now carries a new record:

`dimension {intrinsic: {value, basis} | null, ambient: {value, basis} | null, carrier: SURFACE | SOLID | null, render_dimension_read: false}`

**Where a dimension value can come from** (its basis):

| Basis | Meaning |
|---|---|
| `NOTATION` | S^k, k-sphere, k維球面 |
| `STATED` | a "k-dimensional" modifier, k維球, or "in / embedded in R^k" |
| `SENSE` | the registered sense's own `dims` (for `GEOM.SPHERE`: intrinsic 2, ambient 3) |

**When the sense fills in a value.** Only when the source states no intrinsic dimension, and no stated ambient space contradicts the sense. A stated k-ball is therefore not given the standard 3-ball's ambient dimension, and "a sphere in R^4" gets no intrinsic value.

**Missing stays missing.** "S^3" has ambient `null`. ℝ⁴ is the usual embedding, but the source does not state it.

**New extraction.**
- A generic ambient claim `AMBIENT_DIMENSION` ("in R^k", "embedded in R^k"). The existing `AMBIENT_R3` claim is kept.
- A new dimension rule: a geometric sense placed in a stated ambient space other than ℝ³ gives `DIMENSION_MISMATCH`.
- `GEOM.BALL` with k ≠ 3 gives `DIMENSION_MISMATCH`.

**Authorization.** Each decision now carries `primitive_authorization {primitive, via: IDENTITY | REPRESENTATION | NONE}`, which is what the fixtures call "01 Sphere authorization".

**RENDER_DIMENSION ≠ OBJECT_DIMENSION.**
- On the S³ text, the production renderer is armed (`profile_renders_3d = true`), yet the gate records intrinsic `3 (NOTATION)`, ambient `null`, and authorization `NONE`.
- A structural test confirms that gate, extract, registry, schema and admission never mention `mathematicalRendererProfile`, `canRender3D`, `rendererCapabilit…` or `profile_renders_3d`.

**Ablation `DIMENSION`:** "a sphere in R^4" then binds as 01 Sphere. With the rule on, it gets `DIMENSION_MISMATCH`.

## F. Dimension Witness Results

These are the fixture cases W-3A2-DIM-01…17, written before the code. All hold.

| Case | Text | Term | Semantic sense | Intrinsic dim | Ambient dim | Carrier | Identity bind | Representation bind | 01 Sphere authorization | Reason |
|---|---|---|---|---|---|---|---|---|---|---|
| W-3A2-DIM-01 | The space is homeomorphic to S^2. | S^2 | TOP.SPHERE_K | 2 (NOTATION) | not established | SURFACE | NOT_BOUND | REPRESENTATION_BIND (REP.TOPOLOGICAL_S2.ROUND_REPRESENTATIVE) | REPRESENTATION | SEMANTIC_TYPE_MISMATCH |
| W-3A2-DIM-02 | The space is homeomorphic to S^3. | S^3 | TOP.SPHERE_K | 3 (NOTATION) | not established | SURFACE | NOT_BOUND | NOT_BOUND | NONE | DIMENSION_MISMATCH, SEMANTIC_TYPE_MISMATCH, NO_REGISTERED_RULE |
| W-3A2-DIM-03 | The space is homeomorphic to S^n. | S^n | TOP.SPHERE_K | n (NOTATION) | not established | SURFACE | NOT_BOUND | NOT_BOUND | NONE | DIMENSION_MISMATCH, SEMANTIC_TYPE_MISMATCH, NO_REGISTERED_RULE |
| W-3A2-DIM-04 | The space is homeomorphic to the two-sphere. | two-sphere | TOP.SPHERE_K | 2 (NOTATION) | not established | SURFACE | NOT_BOUND | REPRESENTATION_BIND (REP.TOPOLOGICAL_S2.ROUND_REPRESENTATIVE) | REPRESENTATION | SEMANTIC_TYPE_MISMATCH |
| W-3A2-DIM-05 | The space is homeomorphic to the three-sphere. | three-sphere | TOP.SPHERE_K | 3 (NOTATION) | not established | SURFACE | NOT_BOUND | NOT_BOUND | NONE | DIMENSION_MISMATCH, SEMANTIC_TYPE_MISMATCH, NO_REGISTERED_RULE |
| W-3A2-DIM-06 | The space is homeomorphic to the n-sphere. | n-sphere | TOP.SPHERE_K | n (NOTATION) | not established | SURFACE | NOT_BOUND | NOT_BOUND | NONE | DIMENSION_MISMATCH, SEMANTIC_TYPE_MISMATCH, NO_REGISTERED_RULE |
| W-3A2-DIM-07 | 該空間同胚於二維球面。 | 二維球面 | TOP.SPHERE_K | 2 (NOTATION) | not established | SURFACE | NOT_BOUND | REPRESENTATION_BIND (REP.TOPOLOGICAL_S2.ROUND_REPRESENTATIVE) | REPRESENTATION | SEMANTIC_TYPE_MISMATCH |
| W-3A2-DIM-08 | 該流形同胚於三維球面。 | 三維球面 | TOP.SPHERE_K | 3 (NOTATION) | not established | SURFACE | NOT_BOUND | NOT_BOUND | NONE | DIMENSION_MISMATCH, SEMANTIC_TYPE_MISMATCH, NO_REGISTERED_RULE |
| W-3A2-DIM-09 | 該流形同胚於n維球面。 | n維球面 | TOP.SPHERE_K | n (NOTATION) | not established | SURFACE | NOT_BOUND | NOT_BOUND | NONE | DIMENSION_MISMATCH, SEMANTIC_TYPE_MISMATCH, NO_REGISTERED_RULE |
| W-3A2-DIM-10 | 考慮一個三維球。 | 三維球 | GEOM.BALL | 3 (STATED) | not established | SOLID | NOT_BOUND | NOT_BOUND | NONE | NOT_IMPLEMENTED, NO_REGISTERED_RULE |
| W-3A2-DIM-11 | 考慮一個二維球。 | 二維球 | GEOM.BALL | 2 (STATED) | not established | SOLID | NOT_BOUND | NOT_BOUND | NONE | DIMENSION_MISMATCH, NOT_IMPLEMENTED, NO_REGISTERED_RULE |
| W-3A2-DIM-12 | Consider a sphere in R^3. | sphere | GEOM.SPHERE | 2 (SENSE) | 3 (STATED) | SURFACE | DIRECT_BIND | NOT_EVALUATED | IDENTITY | — |
| W-3A2-DIM-13 | Consider a 2-sphere embedded in R^3. | 2-sphere | TOP.SPHERE_K | 2 (NOTATION) | 3 (STATED) | SURFACE | NOT_BOUND | REPRESENTATION_BIND (REP.TOPOLOGICAL_S2.ROUND_REPRESENTATIVE) | REPRESENTATION | SEMANTIC_TYPE_MISMATCH |
| W-3A2-DIM-14 | Consider a 3-sphere embedded in R^4. | 3-sphere | TOP.SPHERE_K | 3 (NOTATION) | 4 (STATED) | SURFACE | NOT_BOUND | NOT_BOUND | NONE | DIMENSION_MISMATCH, SEMANTIC_TYPE_MISMATCH, NO_REGISTERED_RULE |
| W-3A2-DIM-15 | Consider a sphere in R^4. | sphere | GEOM.SPHERE | not established | 4 (STATED) | SURFACE | NOT_BOUND | NOT_BOUND | NONE | DIMENSION_MISMATCH, NO_REGISTERED_RULE |
| W-3A2-DIM-16 | 一個三維球面 appears here. | 三維球面 | TOP.SPHERE_K | 3 (NOTATION) | not established | SURFACE | NOT_BOUND | NOT_BOUND | NONE | DIMENSION_MISMATCH, SEMANTIC_TYPE_MISMATCH, NO_REGISTERED_RULE |
| W-3A2-DIM-17 | 該流形同胚於 3 維球面。 | 3維球面 | TOP.SPHERE_K | 3 (NOTATION) | not established | SURFACE | NOT_BOUND | NOT_BOUND | NONE | DIMENSION_MISMATCH, SEMANTIC_TYPE_MISMATCH, NO_REGISTERED_RULE |

## G. Source Classes

Three classes. A fourth class, for live remote feeds, was considered and rejected: a live feed is declared data whose epoch is the retrieval time.

| Class | Admission path | Authority basis | Identity claim |
|---|---|---|---|
| `SOURCE_TEXT` | `PATH_A_SOURCE_TEXT`: paper → claims → referents → sense → binding → candidate | `SEMANTIC_IDENTITY` / `SEMANTIC_REPRESENTATION` (gate) | yes, and only from the gate |
| `DECLARED_DATA` | `PATH_B_DECLARED_DATA`: dataset / schema / contract / application data → declared type → provenance → candidate | `DECLARATION` | **never** (`semantic_status: NOT_APPLICABLE`) |
| `PCS_INTERNAL` | `PATH_C_PCS_INTERNAL`: a representation PCS draws for its own purpose | `PCS_REPRESENTATION` | **never** |

The classes are enforced in code:
- A declaration record that carries `semantic_sense`, `sense`, `identity`, `identity_claim` or `semantic` throws (fixture case AW-07).
- A PCS-internal record that claims another source class throws (AW-08).
- The in-text coordinate table (P02 `SOURCE_TABLE_IN_TEXT`) is classed `DECLARED_DATA`. It is a structured declaration inside the paper, and the gate never reinterprets its columns.

## H. Declared-Data Admission Contract

`declaredDataRecord()` in `pcs-semantic-admission.js` builds the record. Its fields:
- `source_class`, `source_id`, `declared_by`
- `schema`, `declared_representation`, `quantity`
- `frame`, `epoch`
- `provenance`, `purpose`
- `observation_depth` (`DATASET` / `OBJECT` / `RECORD` / `MODULE`)
- `notes`
- `missing`: every unset field, by name

**Only `source_id` is required.** A missing value stays `null` and is listed; it is never inferred.

**Admission status.** A declaration without provenance, or without a declared representation, is `SHADOW_NOT_ADMITTED`, with the reason (fixture case AW-03). Otherwise it is `SHADOW_CANDIDATE`, meaning a candidate for the future boundary. Nothing is admitted.

**Fixture results.**

| Case | Witness | Result |
|---|---|---|
| AW-01 | source-text sphere | PATH A, `SEMANTIC_IDENTITY`, `GEOM.SPHERE`, candidate |
| AW-02 | declared-data sphere | PATH B, `DECLARATION`, no identity, representation `SPHERE`, no PCS primitive; `missing = [frame, epoch]` |
| AW-03 | declaration without provenance | not admitted (`MISSING_PROVENANCE`) |
| AW-04 | analysis-core emblem | PATH C, candidate |
| AW-05 | "The sphere has property P." | not admitted |
| AW-06 | S³ | not admitted (`DIMENSION_MISMATCH`) |
| AW-07 | declaration smuggling an identity | throws |
| AW-08 | internal record claiming a source class | throws |

AW-06 needed a match key, because its text has two referents. That key is logged as an amendment in the fixture; the expectation itself was not changed.

**The Workspace shadow (`pcs-semantic-shadow-v3`)** now emits `admission.envelopes`:
- one PATH A envelope per gate referent;
- one PATH B envelope per P02 declared figure and per P05 data figure.

A test checks that the envelope count equals referents plus declared figures on every corpus input, and that a CSV upload yields a PATH B envelope with `CSV_UPLOAD`, `POINT_CLOUD`, and no identity.

**Admission-path counts over the real declarations and the Workspace corpus**

- PATH_B_DECLARED_DATA SHADOW_CANDIDATE: 36
- PATH_B_DECLARED_DATA SHADOW_NOT_ADMITTED: 44
- PATH_C_PCS_INTERNAL SHADOW_CANDIDATE: 15
- not-admitted reasons: MISSING_DECLARED_REPRESENTATION 43, MISSING_PROVENANCE 42
- Workspace shadow over 130 inputs: 161 PATH A envelopes, 2 PATH B envelopes, 66 SHADOW_CANDIDATE.

## I. Analysis-Core Classification

**What it actually is.** `pcs-analysis-core.js` `drawSphere()` draws a fixed 2D canvas disc:
- a radial gradient, a rotating outer arc, and a border ring;
- the label "S(t)";
- its size comes from the canvas (`r = min(W, H) · 0.35`), and its motion from an animation angle.

It reads **no** engine, observation, domain or selection state. A test re-derives this from the source:
- the body of `drawSphere` does not mention `domainStatus`, `PIPELINE`, `PIPELINE_DETAIL`, `geographicContext`, `selectedItem` or `ENGINE_STATE_URL`;
- it calls `ctx.arc` and `fillText("S(t)")`.

The module's own header calls it an "Abstract system-state sphere". The pipeline and domain labels around it are updated from engine state, but the sphere's geometry never is.

**Classification.** `PCS_INTERNAL`, `PATH_C`: a `SYSTEM_STATE_EMBLEM` driven by `["canvas size", "animation angle"]`, with no `SOURCE_TEXT` identity claim. It is not treated as source-derived mathematical geometry. It is shadow-observed statically, as one record.

## J. Earth Admission Path

Earth is observed as `DECLARED_DATA` through PATH B, from the declarations the page loads. No Earth calculation is called or changed.
- **Static config.** `app.js` `WEATHER_LAYER_CONFIG` is read by extracting its object literal and evaluating it in an isolated vm. Its one free identifier, `WEATHER_PROXY_BASE`, is stubbed. This gives one record per layer, 11 in total.
- **Layer modules.** `geographic-markers.js` and `owid-geographic-layer.js` are recorded at module level.
- **Backend payload.** The `/api/layers` payload is observed per layer *when one is supplied* (`earthLiveRecord`). There is none offline: the backend is blocked in this container.

**Nothing is inferred.** The layer config declares **no frame and no epoch**, so both stay `null` and are listed as missing. They are not filled with "WGS84" or a time. The epoch of a live layer would be its `latest_observation_time`, taken from the payload.

**Route.** Earth dataset → declared geographic / scientific layer (`declared_representation` = the config `kind`) → representation candidate. This is not "paper contains the word *sphere* → infer a sphere".

| source_id | declared_by | declared representation | quantity | frame | epoch | provenance | missing |
|---|---|---|---|---|---|---|---|
| earth-layer:clouds | WEATHER_LAYER_CONFIG | weather | Clouds | — | — | {"backend_route":"clouds"} | frame, epoch |
| earth-layer:rain | WEATHER_LAYER_CONFIG | weather | Rain | — | — | {"backend_route":"rain"} | frame, epoch |
| earth-layer:temp | WEATHER_LAYER_CONFIG | weather | Temperature | — | — | {"backend_route":"temperature"} | frame, epoch |
| earth-layer:wind | WEATHER_LAYER_CONFIG | weather | Wind | — | — | {"backend_route":"wind"} | frame, epoch |
| earth-layer:sentinel-true-color | WEATHER_LAYER_CONFIG | external_raster | Sentinel-2 True Color | — | — | {"backend_route":"true_color"} | frame, epoch |
| earth-layer:sentinel-ndvi | WEATHER_LAYER_CONFIG | external_raster | Sentinel-2 NDVI | — | — | {"backend_route":"ndvi"} | frame, epoch |
| earth-layer:sentinel-no2 | WEATHER_LAYER_CONFIG | external_raster | Sentinel-5P NO₂ | — | — | {"backend_route":"no2"} | frame, epoch |
| earth-layer:marine-sst | WEATHER_LAYER_CONFIG | marine_wmts | Copernicus Marine SST | — | — | {"dataset_id":"marine-sst"} | frame, epoch |
| earth-layer:marine-sea-level | WEATHER_LAYER_CONFIG | marine_wmts | Copernicus Marine Sea Level Anomaly | — | — | {"dataset_id":"marine-sea-level"} | frame, epoch |
| earth-layer:population-baseline | WEATHER_LAYER_CONFIG | population_raster | POPULATION BASELINE | — | — | — | frame, epoch, provenance |
| earth-layer:owid-population | WEATHER_LAYER_CONFIG | owid_choropleth | Population | — | — | {"provider":"Our World in Data","slug":"population"} | frame, epoch |
| ./geographic-markers.js | EARTH_LAYER_MODULE | — | — | — | — | — | schema, quantity, frame, epoch, provenance, purpose |
| ./owid-geographic-layer.js | EARTH_LAYER_MODULE | — | — | — | — | — | schema, quantity, frame, epoch, provenance, purpose |

## K. Deep Space Admission Path

Deep Space is observed as `DECLARED_DATA` through PATH B. Its current geometric, common-epoch and light-time behaviour is not changed or reinterpreted, and no Deep Space function is called. The shadow reads only three kinds of declaration:
- **Dataset manifests.** The 8 `data/solar-system/normalized/*.js` globals are evaluated in an isolated vm with an empty global object, exactly as `index.html` loads them. The shadow reads only their metadata: `datasetId`, `source`, `sourceUrl`, `referenceFrame` (or `referenceSystem` + `referencePlane`), `coverage`, `timeScale`, `catalogEpochPolicy`, `positionMode`, `visualizationContract` and `classification`.
- **The body registry.** Each of the 20 bodies in `PCSDeepSpaceRegistry.BODY_REGISTRY` gives one `OBJECT` record: declared type, NAIF id, radius, `coordinateFrame`, `orbit.epoch`, ephemeris source and `visualizationStatus`.
- **Layer modules.** The other 39 Deep Space scripts loaded by `index.html` are recorded at module level only (see N).

The frame, epoch and provenance are the manifest's own words, and a test checks that they match verbatim. For example, the Sun's registry entry declares no orbit epoch, so its epoch stays `null`.

**Route.** Ephemeris / state → declared celestial state → projection candidate.

| source_id | declared_by | frame | epoch | provenance | declared representation | missing |
|---|---|---|---|---|---|---|
| pcs-ss02b-horizons-de441-2025-2028 | DATASET_MANIFEST | ICRF; Earth mean ecliptic at J2000.0 (IAU76/80) | {"coverage":"2025-01-01T00:00:00.000Z — 2028-01-01T00:00:00.000Z","time_scale":"TDB"} | NASA/JPL Horizons API | Cubic Hermite using authoritative position and velocity vectors | purpose |
| pcs-ss02c-sbdb-small-bodies | DATASET_MANIFEST | J2000 ecliptic heliocentric | {"epoch_policy":"Each object retains its own osculating-element solution epoch (JDTDB)"} | NASA/JPL SBDB and Horizons APIs | Dwarf planets: cached Horizons vectors; belt: two-body propagation fro | quantity, purpose |
| pcs-ss02d-sbdb-tno | DATASET_MANIFEST | J2000 ecliptic heliocentric osculating elements | — | NASA/JPL SBDB Query API | SBDB osculating elements · two-body propagated representative position | quantity, epoch |
| pcs-ss02e-sbdb-priority-comets | DATASET_MANIFEST | ICRF; Earth mean ecliptic at J2000.0; heliocentric origin | — | NASA/JPL SBDB and Horizons APIs | Cached Horizons vectors · cubic Hermite state; SBDB element fallback i | quantity, epoch, purpose |
| pcs-interstellar-objects-jpl-horizons-2026-08-12 | DATASET_MANIFEST | ICRF; Earth mean ecliptic at J2000.0; heliocentric origin | {"time_scale":"TDB"} | Minor Planet Center interstellar-names list; NASA/JPL SBDB and Horizons APIs | Cubic Hermite from cached Horizons position and velocity | quantity |
| pcs-ss02e-iau-imo-meteor-showers | DATASET_MANIFEST | ICRS radiant right ascension/declination as tabulated for typical maximum | — | International Meteor Organization 2026 Meteor Shower Calendar with IAU MDC codes; parent relationships cross-checked against NASA | No orbiting-body position; annual Earth–meteoroid-stream intersection  | quantity, epoch |
| pcs-solar-system-ss02f | DATASET_MANIFEST | — | — |  | — | quantity, frame, epoch, purpose |
| pcs-solar-system-long-horizon-de441-nbody-v1 | DATASET_MANIFEST | Solar-System barycentric ICRF/J2000 ecliptic scientific state; heliocentric display transform | {"time_scale":"TDB"} |  | — | quantity, purpose |

Deep Space records: 67 = 8 dataset manifests + 20 registry bodies + 39 layer modules (module level only).

Deep Space records: 67 = 8 dataset manifests + 20 registry bodies + 39 layer modules (module level only).

**Body registry, first four of 20**

| source_id | declared type | frame | epoch | purpose | missing |
|---|---|---|---|---|---|
| deep-space-registry:sun | star | Heliocentric ecliptic frame; J2000 reference | — | representative visualization | epoch |
| deep-space-registry:mercury | planet | Heliocentric ecliptic frame; J2000 reference | 2000-01-01T12:00:00.000Z | representative visualization | — |
| deep-space-registry:venus | planet | Heliocentric ecliptic frame; J2000 reference | 2000-01-01T12:00:00.000Z | representative visualization | — |
| deep-space-registry:earth | planet | Heliocentric ecliptic frame; J2000 reference | 2000-01-01T12:00:00.000Z | representative visualization | — |

**PCS-internal records** (sections I and M)

- `pcs-analysis-core.js#drawSphere` — representation SYSTEM_STATE_EMBLEM; purpose: A fixed 2D disc labelled S(t): an emblem of the abstract PCS system state, not a geometric object from any source; driven by: canvas size, animation angle
- `built-in:kakeya-rain-field-v1:object:0` — representation 3D_COORDINATE_SPACE; purpose: author-built demo profile "Kakeya and the Rain-Field Analogy"; driven by: BUILT_IN_PROFILES
- `built-in:kakeya-rain-field-v1:object:1` — representation SPHERE; purpose: author-built demo profile "Kakeya and the Rain-Field Analogy"; driven by: BUILT_IN_PROFILES
- `built-in:kakeya-rain-field-v1:object:2` — representation 3D_TRAJECTORY; purpose: author-built demo profile "Kakeya and the Rain-Field Analogy"; driven by: BUILT_IN_PROFILES
- … 14 built-in records in all (P18).

## L. Convergence Boundary

```
SOURCE_TEXT   ─ PATH A (semantic gate) ─────┐
DECLARED_DATA ─ PATH B (declaration) ───────┼→  ADMISSION ENVELOPE  →  (future) RENDER
PCS_INTERNAL  ─ PATH C (PCS purpose) ───────┘
```

**The envelope.** `pcs-admission-envelope-v1`, in `pcs-semantic-admission.js`. Every path produces the same keys (`ENVELOPE_KEYS`):
- `envelope_version`, `mode`, `canonical`, `authority`
- `path`, `source_class`, `source_id`
- `representation {type, primitive}`
- `authority_basis`, `identity_claim`, `declaration`, `purpose`
- `provenance`
- `admission_status`, `reasons`, `missing`

**What tests check.**
- Every envelope from all three paths has every key.
- It is frozen, with `mode: "SHADOW"` and `canonical: false`.
- A PATH A envelope keeps its source spans.
- No PATH B or C candidate is without provenance.
- Only PATH A carries an identity claim.
- All three source classes are present after convergence.

**The design intent.** The future renderer should receive an admitted representation object, not decide on its own why it is allowed.

**Still shadow-only.** No renderer reads an envelope. A test checks that no production page or script loads `pcs-semantic-admission`, `pcs-semantic-declared` or `declared-sources`.

## M. Updated 25-Producer Matrix

`shadow_status` is new, and it is the 3A.2 classification: `SHADOW_OBSERVED` / `NOT_APPLICABLE` / `UNREACHABLE`. The 3A.1 `coverage` field is kept for the Workspace graph observers.

Changes from 3A.1:

| Producer | 3A.1 | 3A.2 |
|---|---|---|
| P18 built-in profiles | `NOT_APPLICABLE` | observed as `PCS_INTERNAL` (14 records) |
| P23 analysis core | `NOT_OBSERVED` | observed as `PCS_INTERNAL` |
| P24 Earth | `NOT_OBSERVED` | observed as `DECLARED_DATA` |
| P25 Deep Space | `NOT_OBSERVED` | observed as `DECLARED_DATA` |

**No producer is `NOT_OBSERVED` any more.** The no-bypass test enforces this:
- **Status.** Every producer has one of the three statuses, and no producer is `NOT_OBSERVED`.
- **Path.** The source class and admission path agree.
- **Semantic classification.** It is required for `SOURCE_TEXT` producers, except P07 (a document-structure diagram), and forbidden for the others. Earth, Deep Space and analysis-core are not forced through paper semantics.
- **Declared contract.** It is required for `DECLARED_DATA` producers.
- **Reachability.** An `UNREACHABLE` producer must not be visible, and every visible producer is either observed or `NOT_APPLICABLE`.
- **Real records.** Each `STATIC_*` observation yields records from the real declarations, in the producer's own source class.

| PRODUCER_ID | SOURCE_CLASS | ADMISSION_PATH | SHADOW_OBSERVED? | OBSERVATION | SEMANTIC_CLASSIFICATION_REQUIRED? | DECLARED_CONTRACT_REQUIRED? | VISIBLE? | BYPASS? |
|---|---|---|---|---|---|---|---|---|
| P01-SOURCE-PRIMITIVE | SOURCE_TEXT | A_SOURCE_TEXT | YES | WORKSPACE_GRAPH | YES | NO | YES | no — the only builder of text figures |
| P02-DECLARED-DATA-PRIMITIVE | DECLARED_DATA | B_DECLARED_DATA | YES | WORKSPACE_GRAPH | NO | YES | YES | no — shares graph.primitiveFigures with P01; separated by primitive kind |
| P03-CANONICAL-PROFILE-3D | SOURCE_TEXT | A_SOURCE_TEXT | YES | WORKSPACE_GRAPH | YES | NO | YES | no — but it is reached only when P01/P02 bound nothing and no S5 figure exists; the shadow reports VISIBLE or LATENT |
| P04-S5-STRUCTURAL | SOURCE_TEXT | A_SOURCE_TEXT | YES | WORKSPACE_GRAPH | YES | NO | YES | no |
| P05-S5-DATA | DECLARED_DATA | B_DECLARED_DATA | YES | WORKSPACE_GRAPH | NO | YES | YES | no |
| P06-SKETCH-PIPELINE | SOURCE_TEXT | A_SOURCE_TEXT | YES | WORKSPACE_GRAPH | YES | NO | YES | no |
| P07-RESEARCH-GRAPH | SOURCE_TEXT | A_SOURCE_TEXT | YES | WORKSPACE_GRAPH | NO | NO | YES | no — a document-structure diagram, recorded as such |
| P08-PHENOMENON-SCHEMATIC | SOURCE_TEXT | A_SOURCE_TEXT | YES | WORKSPACE_GRAPH | YES | NO | YES | no |
| P09-PHENOMENON-INSPECTOR | SOURCE_TEXT | A_SOURCE_TEXT | YES | WORKSPACE_GRAPH | YES | NO | YES | no |
| P10-BEHAVIOR-MAP | SOURCE_TEXT | A_SOURCE_TEXT | YES | WORKSPACE_GRAPH | YES | NO | YES | no |
| P11-INTEGRATED-MODEL | SOURCE_TEXT | A_SOURCE_TEXT | YES | WORKSPACE_GRAPH | YES | NO | YES | no |
| P12-PHENOMENON-SIGNATURE | SOURCE_TEXT | A_SOURCE_TEXT | YES | WORKSPACE_GRAPH | YES | NO | YES | no |
| P13-FIND-IN-PCS | DECLARED_DATA | B_DECLARED_DATA | YES | WORKSPACE_GRAPH | NO | YES | YES | no |
| P14-OBSERVATION-MATCHING | PCS_INTERNAL | C_PCS_INTERNAL | YES | WORKSPACE_GRAPH | NO | NO | YES | no |
| P15-CAPABILITY-LABELS | PCS_INTERNAL | C_PCS_INTERNAL | YES | WORKSPACE_GRAPH | NO | NO | YES | no |
| P16-MATH-INSPECTOR | SOURCE_TEXT | A_SOURCE_TEXT | YES | WORKSPACE_GRAPH | YES | NO | YES | no |
| P17-FORMULA | SOURCE_TEXT | A_SOURCE_TEXT | YES | WORKSPACE_GRAPH | YES | YES | NO | no visible path exists; if one is added it must read this producer's records |
| P18-BUILT-IN-PROFILES | PCS_INTERNAL | C_PCS_INTERNAL | YES | STATIC_INTERNAL | NO | NO | YES | no — author-authored representations (R-J4), observed as PCS_INTERNAL; 3A.1 listed this NOT_APPLICABLE |
| P19-PRIMITIVE-PREVIEWS | PCS_INTERNAL | C_PCS_INTERNAL | NOT_APPLICABLE | — | NO | NO | YES | fixed geometry specimens with no source text |
| P20-LICENSED-FIGURE | SOURCE_TEXT | A_SOURCE_TEXT | UNREACHABLE | — | YES | YES | NO | no page imports it; its would-be decisions are recorded under P17 |
| P21-KAKEYA-RAIN-VIEWS | PCS_INTERNAL | C_PCS_INTERNAL | UNREACHABLE | — | NO | NO | NO | no page imports them |
| P22-CONTRACT-ADMISSION | DECLARED_DATA | B_DECLARED_DATA | UNREACHABLE | — | NO | YES | NO | no runtime caller; declared data reaches production only through P02 (CSV / in-text tables) |
| P23-ANALYSIS-CORE-SPHERE | PCS_INTERNAL | C_PCS_INTERNAL | YES | STATIC_INTERNAL | NO | NO | YES | no — a PCS_INTERNAL emblem of S(t); drawSphere reads no engine or observation state (checked); 3A.1 listed this NOT_OBSERVED |
| P24-EARTH-LAYERS | DECLARED_DATA | B_DECLARED_DATA | YES | STATIC_DECLARATION | NO | YES | YES | partial — the static layer config is observed per layer; the backend /api/layers payload only when one is supplied; the runtime is not wired; 3A.1 listed this NOT_OBSERVED |
| P25-DEEP-SPACE | DECLARED_DATA | B_DECLARED_DATA | YES | STATIC_DECLARATION | NO | YES | YES | partial — dataset manifests and the body registry are observed per record; catalogue layer modules only at module level; the Deep Space lane is not modified; 3A.1 listed this NOT_OBSERVED |

Test paper: 23 referents; 12 DIRECT_BIND; 11 BUILDABLE; 0 REPRESENTATION_BIND.

## N. Remaining Bypasses

These are paths the future boundary can see, but only partly. None is unclassified.

| Producer | What is not seen | Why |
|---|---|---|
| P25 Deep Space | 39 catalogue / layer modules are recorded at module level only, with every field missing. Some are UI helpers rather than representations (camera scale, pointer navigation, object cards). | Parsing each catalogue would mean reading Deep Space internals; this phase only traces the admission boundary. The dataset manifests and registry bodies *are* observed per record. |
| P24 Earth | The backend `/api/layers` payload (live layer set and runtime status) and the geographic markers (observations from the backend) | Remote, and blocked offline. `earthLiveRecord` is implemented and runs when a payload is supplied. |
| P18, P23, P24, P25 | They are observed statically (`STATIC_INTERNAL` / `STATIC_DECLARATION`), not at runtime. | Wiring a runtime shadow into `app.js` or `deep-space.js` would modify those lanes; this phase forbids that for Deep Space. |
| P19 primitive previews | `NOT_APPLICABLE`: verification specimens of the frozen primitives, with no admission question | A human should confirm. |
| P20, P21, P22 | `UNREACHABLE`: no page imports them, or they have no runtime caller | They become live bypasses as soon as something wires them in. The host scan only covers the two Workspace hosts. |
| Declared-data envelopes | 44 of 80 static PATH B records are `SHADOW_NOT_ADMITTED`: the 41 module-level records (39 Deep Space + 2 Earth, which declare nothing), plus 3 declarations with a gap: `pcs-solar-system-ss02f` (sync status, no declared representation), `pcs-solar-system-long-horizon-de441-nbody-v1` (no `positionMode` / `interpolation`), and `earth-layer:population-baseline` (no provenance in the config) | This is the honest state of the declarations, not a failure of observation. Before cutover these need either a declaration or an explicit exemption. |

## O. Old-Test Migration Status

The old tests are unchanged, and **all of them still pass**, because production is unchanged. The table gives each affected test's status against the 3A.2 semantics. Rows marked ← changed a classification since 3A.1.

| Test (file:line) | Old expectation | 3A.2 shadow decision | Classification | Note |
|---|---|---|---|---|
| `pcs-primitive-source-binding.test.mjs:72` TP13 "cylinder of radius −1 … not a valid solid" | `INVALID_PARAMETERS` | DIRECT_BIND; `INVALID_PARAMETERS` + `VALIDITY_DENIED_BY_SOURCE` | **STILL_VALID** ← was OBSOLETE in 3A.1 | Negative dimension: the reason matches the old binder's again (both use the frozen constructor). |
| `…:72` TP11 "ellipsoid with a = 2 and b = 1" | `INCOMPLETE_PARAMETERS` | AMBIGUOUS; a, b `UNRESOLVED` (no geometric referent) | OBSOLETE_SEMANTICS | Human decision §4: bare symbols create no identity. |
| `…:72` TP12 "radius 2 and diameter 5 cannot both be true" | `CONFLICTING_PARAMETERS` | AMBIGUOUS; `PARAMETER` negation | OBSOLETE_SEMANTICS | The negated parameters are not asserted. |
| `…:72` TP10 "cylinder … size not given" | `PARAMETERS_NOT_IN_SOURCE` | AMBIGUOUS / `INSUFFICIENT_EVIDENCE` | OBSOLETE_SEMANTICS | Unchanged from 3A.1. |
| `…:100` "spheroid has a = b = 2 and c = 1, centered at (0, 0, 0)" | ELLIPSOID (2, 2, 1) | DIRECT_BIND (identity from stated coordinates); a, b, c `RESOLVED_REFERENT_SCHEMA`; semi_axes [2,2,1] DERIVED; BUILDABLE | **STILL_VALID** ← was NEEDS_HUMAN_REVIEW | The outcome matches. Whether coordinates may anchor the a/b/c convention stays with the human (R). |
| `…:100` "A cuboid with a = 3, b = 2, c = 0.5." | CUBOID (3, 2, 0.5) | AMBIGUOUS; a, b, c `UNRESOLVED` | **OBSOLETE_SEMANTICS** ← was NEEDS_HUMAN_REVIEW | The spec names this exact case: it must not create a cuboid. |
| `…:100` "A sphere with r = 2.5e-1." | SPHERE 0.25 | AMBIGUOUS; r `UNRESOLVED` | **OBSOLETE_SEMANTICS** ← was NEEDS_HUMAN_REVIEW | The same rule: an isolated `r = …`. |
| `…:100` "一個球體，半徑 r = 4 m，位於原點。" | SPHERE 4 m at origin | DIRECT_BIND, BUILDABLE (半徑 names the relation) | STILL_VALID | |
| `…:163` `一個三維球面` | `DIMENSION_MISMATCH` | `TOP.SPHERE_K` k = 3, `DIMENSION_MISMATCH` | **STILL_VALID** ← was TRUE_REGRESSION (open) | Fixed (D). |
| `…:163` four-sphere S⁴, hypersphere, S³ | `DIMENSION_MISMATCH` | `DIMENSION_MISMATCH`, intrinsic 4 / n / 3 | STILL_VALID | |
| `…:163` "The unit sphere S² is used for comparison." binds | BOUND_LOCAL_FRAME r = 1 | AMBIGUOUS (D7) | OBSOLETE_SEMANTICS | Unchanged from 3A.1. |
| `…:118` cube 1 × 2 × 1 | CONFLICTING | DIRECT_BIND, NOT_BUILDABLE CONFLICTING | STILL_VALID | |
| `…:139` light cone refused as a CONE | CONE, `PARAMETERS_NOT_IN_SOURCE` | `PHYS.LIGHT_CONE`, `SEMANTIC_TYPE_MISMATCH`; "is not a solid" is now `GENERIC_TYPE_DENIED_NO_EFFECT` (3A.1 also gave `SCOPE_NOT_ASSERTED`) | OBSOLETE_SEMANTICS | |
| `…:23` test paper 12 bound / 7 refused; `pcs-primitive-scene.test.mjs:37` `{bound: 12, unbound: 7}` | 12 / 7 | 23 referents: 12 DIRECT_BIND, 11 BUILDABLE (TP13 now keeps identity) | NEEDS_HUMAN_REVIEW | The same count of 12, with a different composition. |
| `mathematical-representation.test.js:34` "unit sphere S^3" → SPHERE object, document 3D | analyser SPHERE | `TOP.SPHERE_K` intrinsic 3, `DIMENSION_MISMATCH`, 01 authorization NONE | OBSOLETE_SEMANTICS | Dimension assumption: "3D" is the analyser's document label, not the object's dimension. |
| `pcs-production-unification.test.js:79` / `:88` canonical unit sphere reaches the renderer | canonical sphere rendered | unit sphere AMBIGUOUS; intrinsic dimension not established | OBSOLETE_SEMANTICS (the render) / STILL_VALID (":88 unknown source dimensionality must remain unknown") | Canonical sphere behaviour. The dimension half matches the 3A.2 model. |
| `pcs-primitive-cylinder.test.mjs:41`, `pcs-primitive-sphere.test.mjs` (radius 0, −1, NaN, ∞ throw) | constructors throw | reused as the gate's parameter validator | STILL_VALID | Negative dimensions stay a primitive concern. |
| Phenomenon / behavior physical-use tests (3A.1 list) | unchanged | unchanged | STILL_VALID | |
| Earth, Deep Space and residual tests | unchanged | not touched (observed statically only) | STILL_VALID | |

**Shadow-system tests changed in this phase.** These are tests of the new system only, and each change is logged in the test file:
- The 3A.1 test "a source that denies a geometric predicate keeps the object unasserted (D4)" is superseded by "3A.2 (supersedes the 3A.1 D4-denial test) …", with a comment naming `HUMAN_DECISION_3A2_IDENTITY_BUILDABILITY_SPLIT`.
- The D1-history test now also allows the listed 3A.2 correction.
- A new test pins SC-40 as the only 3A.2 correction, and checks that its history keeps the 3A.1 expectation.
- The producer tests that iterate the Workspace graph now select `observation === WORKSPACE_GRAPH`.
- The wiring test expects the `?v=semantic-shadow-v3` import.

## P. Test Results

| Run | Result |
|---|---|
| Semantic tests (`node --test pcs-semantic-*.test.mjs`: corpus, gate, shadow, producers, 3a2, declared) | **232 tests, 232 pass, 0 fail, 0 skipped** |
| Corpus | 128 / 128 cases hold |
| New 3A.2 tests: `pcs-semantic-3a2.test.mjs` (17), `pcs-semantic-declared.test.mjs` (20) | all pass (counted in the row above) |
| Full Observatory suite (`cd PCS_OBSERVATORY && node --test *.test.js *.test.mjs`) | **2238 tests, 2214 pass, 0 fail, 0 cancelled, 24 skipped** |
| Out-of-glob tests (alignment-gate, conformance, scientific-cartography, horizons-adapter, manifesto) | **145 tests, 145 pass, 0 fail** |
| Lane guard, `semantic-core` lane, `db2f422^..HEAD` | exit 0: nothing outside the lane, nothing over the size limit. One file is flagged as **shared**: `research-workspace-runtime.js` (the shadow import string). This report is also shared: its name has digits (`3A2`), which the lane pattern `^PCS_SEMANTIC_[A-Z_]+\.md$` does not match. I did not change the lane guard. |
| Lane guard, `figures` lane, the same range (negative control) | exit 1: blocks, and reports the 19 semantic-core files as outside the lane |
| Chromium module smoke: `index.html` over `http.server`; import shadow v3, admission and gate modules in the page | `schema pcs-semantic-shadow-v3`; flags `DIAGNOSTIC, NON_CANONICAL, SHADOW_MODE`; the SC-40 sentence gives cylinder `DIRECT_BIND` with `INVALID_PARAMETERS, VALIDITY_DENIED_BY_SOURCE`; `三維球面` gives `NOT_BOUND`; `S has r = 2` gives `r = radius (RESOLVED_REFERENT_SCHEMA)`; PATH C envelope `PCS_REPRESENTATION`; producer statuses {SHADOW_OBSERVED, NOT_APPLICABLE, UNREACHABLE}; **0 page errors** |

**Skipped tests (24), reported separately. None was converted to PASS, and 0 failures does not mean these are validated:**

| Count | Reason |
|---|---|
| 21 | "corpus not on this machine" (19) / "corpus absent at /Users/alvin/公式/physics-mathematics-corpus" (2): the real canonical formula corpus |
| 2 | "pdftotext is not installed": the author's papers, end to end |
| 1 | "PCS_PHASE_L_PDF and PCS_PDFJS_DIR are not both present": the real document, end to end |

## Q. Limitations

- **Static observation for P18, P23, P24 and P25.** The records come from the declarations the pages load, evaluated in Node. They do not come from the running Earth or Deep Space pages. A layer created at runtime from a backend payload is not seen unless the payload is supplied.
- **Module-level Deep Space records.** They prove the module is loaded and visible; they say nothing about its content.
- **The browser check is a module smoke only.** No paper was uploaded through the page. The backend and CDNs are blocked in this container, so the page's remote data failed to load; that is unrelated to the shadow.
- **Symbol coverage is narrow.** The extractor reads single-letter lowercase assignments, and definitions of the forms "radius r", "where r is / denotes / stands for …". Subscripted symbols (`r_0`), Greek symbols, and assignments inside display equations are not read, so they create nothing. That is safe, but incomplete.
- **Validity words are a fixed list.** A validity denial phrased differently ("cannot exist", "is degenerate") is recorded as `OTHER` / `NO_EFFECT`.
- **Generic body words.** A negated generic body word ("is not a solid") is recorded with no effect. Whether "a cylinder … is not a solid" should deny the solid primitive is left for review.
- **球體 is inconsistent.** It is recorded as carrier `SOLID` but bound to `GEOM.SPHERE`, whose sense dims are a 2-dimensional surface. This is pre-existing ("drawn as its boundary; review"), and 3A.2 now makes it visible. `三維球體` is not read by the new Chinese rule and stays `UNKNOWN`.
- **The Chinese rule knows only the repository's forms plus spacing, numeral and simplified-script variants.** Forms such as `三維空間中的球面` (a 2-sphere *in* 3-space) are not read.
- **The generated tables are not independent evidence.** The fixtures (commit `db2f422`) and the ablation tests are.

## R. Exact Blockers Before 3B

1. **Human review of the 3A.2 decisions as implemented:**
   - **(a)** The validity-word list and the no-effect treatment of generic body words (B).
   - **(b)** Stated coordinates as enough to anchor the a/b/c convention (W-3A2-SYM-09; the old `:100` spheroid case).
   - **(c)** The `symbol_schema` entries (C), which are `PROPOSED`.
   - **(d)** Whether a local definition should count as D1 evidence (SYM-11).
2. **Review of the dimension model's `SENSE` basis.** In particular, `GEOM.SPHERE` intrinsic 2 / ambient 3 filled from the sense, and the 球體 carrier inconsistency (Q).
3. **The canonical-sphere path (P03).** It is still the first visible behaviour a cutover would change. The production renderer draws a sphere for "unit sphere" and S³, both of which the shadow refuses (`CANONICAL_SPHERE_DISAGREEMENT`). This needs a human decision, and so does migrating `pcs-production-unification.test.js:79/88`.
4. **The OBSOLETE_SEMANTICS old tests (O).** Their migration is a Phase 3B decision; none was rewritten.
5. **Declared data that cannot yet be a candidate.** 44 static PATH B records are `SHADOW_NOT_ADMITTED`, mostly Deep Space layer modules with nothing declared. Before any PATH B authority, each needs either a declaration (representation + provenance) or an explicit exemption.
6. **Runtime observation of Earth and Deep Space.** Needs an owner decision: wire a shadow into those pages, which touches their lanes, or accept static observation.
7. **P20 / P21 / P22.** Each needs a shadow observer (and an envelope) *before* it is wired into any page.
8. **The registry.** Every entry, including the new `symbol_schema` and `dims`, is `PROPOSED`. It must not be frozen before review.
9. **The skipped corpus-dependent formula tests** must run on a machine that has the corpus before any PATH A formula authority.

**Phase 3A.2 stops here.** No authority cutover. Phase 3B has not been started. Waiting for human review.
