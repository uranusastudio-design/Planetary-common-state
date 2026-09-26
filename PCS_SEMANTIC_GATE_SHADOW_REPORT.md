# PCS Semantic Gate — Phase 3A Shadow Report

- **Branch:** `claude/laughing-feynman-14214u`
- **Baseline:** `PCS_SYSTEM_AUDIT.md`, `PCS_SEMANTIC_BINDING_ARCHITECTURE.md`, and human decisions D1–D10 plus the referent invariant.
- **Mode:** SHADOW. The new gate classifies real production inputs. It controls nothing: the old pipeline still decides every visible figure.
- **Status:** implemented and tested. It is **not** VALIDATED and **not** FROZEN. Every Semantic Registry entry is `PROPOSED` and awaits human review (D5).

## What was delivered

| File | Role |
|---|---|
| `PCS_OBSERVATORY/semantic-core/pcs-semantic-schema.js` | Claim, origin, scope, polarity, status and reason vocabularies; `makeClaim` refuses under-specified records |
| `PCS_OBSERVATORY/semantic-core/pcs-semantic-registry.js` | Semantic Registry: geometric senses, non-geometric senses, the k-sphere family, manifolds, representation rules, length units. Frozen; entries `PROPOSED` |
| `PCS_OBSERVATORY/semantic-core/pcs-semantic-extract.js` | Deterministic extraction (D10): mentions, referents, claims |
| `PCS_OBSERVATORY/semantic-core/pcs-semantic-gate.js` | The one admission contract: sense → identity → representation → buildability → placement; rule flags for ablation |
| `PCS_OBSERVATORY/semantic-core/pcs-semantic-shadow.js` | Runs the gate on a finished production graph: old decision, new decision, difference, reason, evidence; the S^3 and sketch diagnostics |
| `PCS_OBSERVATORY/semantic-core/fixtures/semantic-corpus-v1.json` | 82 hand-written cases: the 48 architecture cases plus 34 witnesses. **Committed alone, before any classifier code** (`519323e`) |
| `PCS_OBSERVATORY/semantic-core/corpus-check.mjs`, `report-corpus.mjs` | Fixture comparison; the generator of this report's tables |
| `PCS_OBSERVATORY/semantic-core/OWNERSHIP.md` | Semantic-core ownership (D9) |
| `PCS_OBSERVATORY/pcs-semantic-{corpus,gate,shadow}.test.mjs` | 126 tests, inside the documented `node --test *.test.js *.test.mjs` glob |
| `PCS_OBSERVATORY/research-workspace-runtime.js` | **The only production file changed.** 10 lines in `buildUnifiedGraph` attach `graph.semanticShadow` inside `try/catch` after the production graph and formula alignment |
| `scripts/lane-guard.mjs` | New `semantic-core` lane (D9) |

**Not touched:** primitives 01–14 and their registry, Deep Space, PCS residual calculations, every renderer, `pcs-production-unification.js`, `PRODUCTION_PIPELINE_VERSION`.

---

## A. Implemented schema

`pcs-semantic-schema.js`:

| Vocabulary | Values |
|---|---|
| `CLAIM_KIND` | TERM, DEFINITION, TYPE, PARAMETER, POSITION, EQUATION, RELATION, REPRESENTATION_DIRECTIVE |
| `ORIGIN` | STATED, DERIVED, MODEL_INFERENCE, PCS_ASSUMPTION |
| `SCOPE` | ASSERTED, SUPPOSITION |
| `POLARITY` | AFFIRMED, NEGATED |
| `SEMANTIC_STATUS` | KNOWN, AMBIGUOUS, UNKNOWN |
| `SENSE_BASIS` | SOURCE_DEFINITION, PHRASE, NOTATION, NONE |
| `IDENTITY_STATUS` | DIRECT_BIND, NOT_BOUND |
| `REPRESENTATION_STATUS` | REPRESENTATION_BIND, NOT_BOUND, NOT_EVALUATED |
| `BIND_REASON` | UNKNOWN, AMBIGUOUS, INSUFFICIENT_EVIDENCE, SEMANTIC_TYPE_MISMATCH, DIMENSION_MISMATCH, SCOPE_NOT_ASSERTED, REPRESENTATION_CONTRADICTS_SOURCE, NO_REGISTERED_RULE, NOT_IMPLEMENTED |
| `BUILDABILITY` / `BUILD_REASON` | BUILDABLE, NOT_BUILDABLE, NOT_EVALUATED / MISSING_PARAMETER, CONFLICTING_PARAMETERS, INVALID_PARAMETERS, UNIT_INCONSISTENT |
| `PLACEMENT` | PLACED, LOCAL_FRAME, ROTATION_REQUIRED, REFERENCE_AMBIGUOUS, NOT_EVALUATED |

**Records**

- **Claim:** `{id, kind, origin, subject, payload, scope, polarity, span, method, inputs}`. `makeClaim` refuses:
  - a STATED claim without a source span;
  - a DERIVED claim without a method and inputs;
  - a MODEL_INFERENCE or PCS_ASSUMPTION claim without a method.

  A derivation or an assumption can therefore never be stored looking like a statement. This is tested.
- **Evidence:** every claim's `span` (start, end, verbatim text), `origin`, `method` and `inputs`. Shadow comparisons also carry mention spans.
- **Referent:** `{id, symbol, mentions[], claim_ids[], scope}`. Each mention records how it joined the referent (`via`: INTRODUCTION, SYMBOL, DEFINITION, COPULA, SYMBOL_SUBJECT), plus its polarity and scope.
- **Semantic sense:** a registry entry with `review_status`. Per referent the gate records status, sense, k (for S^k), basis, candidates, context and detail.
- **Binding decision:** `identity` and `representation` are **two sub-records with two status fields**. There is no combined status field. Each decision also carries `buildability`, `placement`, `parameters` and `authorized_by`.

**Origins in practice.** PCS_ASSUMPTION is produced for:
- bare-symbol parameters ("r = 3" means a radius only by convention);
- a cone's +z axis when only one reference point is stated;
- representation rules' conventional radius.

DERIVED is produced for "unit" → radius 1, diameter → radius, and a cone's C from B or V. MODEL_INFERENCE is never produced in Phase 3A (D10), and a test asserts that across the whole corpus.

## B. Implemented semantic statuses

| Status | Produced when | Examples |
|---|---|---|
| KNOWN | The full phrase, a notation, or a source definition identifies one registered sense. For a geometric sense, D1 context must also be present: an establishing modifier (right circular, solid, geometric, Euclidean, round…), a stated ambient ℝ³, or stated coordinates in 3-space. | right circular cone; nilpotent cone; S^3; `Let C be the nilpotent cone` |
| AMBIGUOUS | A geometric reading is only a candidate (bare shape word, D1; "unit sphere" without ambient space, D7), or two STATED type claims for one referent disagree | "A sphere of radius 1 m."; "The cone C has property P."; `Let C be the nilpotent cone. C is a right circular cone.` |
| UNKNOWN | The phrase is not registered, or the source only says what the object is *not* | "Lorentz cone" (deliberately unregistered); "orbit of x"; "K is not a cone." |

- **No head-noun fallback.** An unregistered modifier or compound makes the phrase UNKNOWN (test `ablation FULL_PHRASE_SENSE`).
- **UNKNOWN stays UNKNOWN**, even with every other kind of support present: coordinates, ℝ³, radius and height (test `UNKNOWN stays UNKNOWN …`).
- **Safety does not depend on the non-geometric entries.** With all of them removed from the registry, the seven specialised phrases become UNKNOWN and still bind nothing (test `with every non-geometric sense removed …`).

## C. Implemented binding statuses

| Brief term | Implemented as |
|---|---|
| DIRECT_BIND | `identity.status = DIRECT_BIND` |
| REPRESENTATION_BIND | `representation.status = REPRESENTATION_BIND` (a separate field; evaluated only when identity is NOT_BOUND) |
| AMBIGUOUS / UNKNOWN / INSUFFICIENT_EVIDENCE | NOT_BOUND with that reason |
| SEMANTIC_TYPE_MISMATCH | NOT_BOUND: a KNOWN sense that is not a geometric primitive class |
| NOT_IMPLEMENTED | NOT_BOUND: a KNOWN geometric sense with no frozen primitive (e.g. a ball) |

Four more reasons were necessary. Each separates a case the brief requires to behave differently:

- `DIMENSION_MISMATCH` (S^3, S^n, Hilbert cube);
- `SCOPE_NOT_ASSERTED` (D4);
- `REPRESENTATION_CONTRADICTS_SOURCE` (a manifold the source says is not simply connected);
- `NO_REGISTERED_RULE` (D3: representation only through registered rules).

All applicable reasons are listed, not only the first.

Registered representation rules (all `PROPOSED`):
- `REP.RIEMANN_SPHERE.UNIT_MODEL`
- `REP.CELESTIAL_SPHERE.DIRECTIONS`
- `REP.BLOCH_SPHERE`
- `REP.TOPOLOGICAL_S2.ROUND_REPRESENTATIVE` (k = 2 only)
- `REP.SKETCH.MANIFOLD_CONTRACTING_LOOP` (requires a stated SIMPLY_CONNECTED)
- `REP.SKETCH.CLOSED_ORBIT`

Each rule lists its `does_not_assert` and `losses`. Light cone, sphere of influence and the others have no rule and therefore get none.

## D. 48-case corpus result

**82 / 82 cases hold**: all 48 architecture cases (SC-01…SC-48) and 34 witnesses. The full per-case table is in Appendix 1, generated by `node PCS_OBSERVATORY/semantic-core/report-corpus.mjs`.

**Independence of the expectations**

- The fixture was committed alone in `519323e`, before any classifier file existed, and the history shows it.
- The corpus test only compares against it.
- A checker self-test mutates one expected field at a time and requires the checker to report each mutation, so a lax comparison would fail that test.

**Amendment log (in the fixture file).** One entry. SC-29's *match key* `{term: "cube"}` contradicted the fixture's own stated matching rule (modifiers + singular head, so "two cubes" is "two cube"). It was changed to `{head: "cube"}`. **No expected outcome was changed.** A test pins the amendment log to exactly this entry.

**Cases whose expectation differs from the architecture document because of a human decision** (each marked `changed_from_architecture_doc` in the fixture):

| Case | Decision |
|---|---|
| SC-10, SC-32 | D7 |
| SC-16, SC-17, SC-18, SC-26, SC-44 | D1 |
| SC-22 | The referent invariant |

**First-run result, for transparency.** On the first run, 81 of 82 cases held; the single failure was the SC-29 key above. I then inspected decisions by hand to rule out a permissive checker, and wrote the checker self-test.

## E. Old-vs-new decision differences

The shadow was run on **real production graphs**: `buildUnifiedProductionGraph` on each corpus text plus `primitive-binding-test-paper.md`, i.e. 83 inputs and 116 comparisons.

| Difference | Count | Meaning |
|---|---|---|
| SAME | 45 | Both draw the same primitive, or both refuse for compatible reasons |
| OLD_DRAWS_NEW_REFUSES | 34 | The old binder draws; the new gate does not |
| BOTH_REFUSE_DIFFERENT_REASON | 25 | The old binder refused *as a primitive* with a buildability reason; the new gate refuses at the sense |
| NEW_ADMITS_OLD_REFUSES | 6 | +x and −y cones (D8); S^2 and Bloch sphere as representations; the manifold and periodic-orbit sketches |
| OLD_SPLITS_ONE_REFERENT | 4 | The old binder made two figures for one object (appositive S^n / S^3; "Let C … the cone C") |
| OLD_IDENTITY_NEW_REPRESENTATION | 2 | Riemann sphere, celestial sphere: old identity, new representation |

The full list is in Appendix 1. Two things matter most for review.

1. **Most OLD_DRAWS_NEW_REFUSES rows are D1.** A bare shape word with dimensions ("A sphere of radius 1 m.", "We also use a cube of side length 1.5.", "The unit sphere is used for comparison.") is no longer an identity. That includes four sentences of the repository's own test paper (7, 8, 9, and 22 through the value-merged figure). This is the intended effect of D1, but it is also the largest visible change a cutover would make.
2. **The rest are the semantic errors Phase 1 found:** nilpotent cone, light cone, Hilbert cube, cylinder set, cube of x, sphere of influence, Lorentz cone, a supposed cone, a negated cone, a cylinder with mixed units, and a sphere given two radii. The old pipeline draws every one of them today.

## F. Referent-resolution results

| Specimen | Result |
|---|---|
| `Let C be the nilpotent cone. The cone C has radius 2.` | One referent, two mentions (`DEFINITION`, `SYMBOL`); sense `ALG.NILPOTENT_CONE`, basis `SOURCE_DEFINITION`; the later bare "cone" does not reinterpret it; radius 2 kept as a STATED claim on C that authorizes nothing |
| `A geometric cone C has radius 2.` | `GEOM.CONE`, DIRECT_BIND, NOT_BUILDABLE (MISSING_PARAMETER: no height) |
| `Let C be the nilpotent cone. C is a right circular cone.` | One referent; two STATED types disagree → AMBIGUOUS (reason AMBIGUOUS). The gate never chooses between them. |
| `A sphere S of radius 1. Later, S has radius 2.` | One referent, two STATED radii (under D1 it is not bound, so the conflict is not evaluated) |
| `A solid sphere S of radius 1. S has radius 2.` | One referent, DIRECT_BIND, NOT_BUILDABLE (CONFLICTING_PARAMETERS) |
| `A solid sphere S of radius 1. S is centered at the origin.` | One referent, BUILDABLE, PLACED |
| `A sphere of radius 1. Another sphere of radius 1.` / `A solid sphere of radius 1. The sphere is red.` | Two referents each (D2: identical mentions and definite descriptions are not referential evidence) |
| `The manifold is homeomorphic to the three-sphere S^3.` | "three-sphere S^3" is one referent (appositive) |

Ablations, where the same specimen changes when the rule is switched off:
- `REFERENT_OVERRIDE` off → the later mention "The cone C with base … and apex …" rebinds C as a geometric cone (DIRECT_BIND).
- `MENTION_IS_OBJECT` (old value dedup) → 1 m and 1 km collapse into one object.

## G. Scope / negation results

The five §7 sentences, as the test asserts them:

| Sentence | scope / polarity | semantic | identity reasons | preserved |
|---|---|---|---|---|
| A cone K has radius 2 m. | ASSERTED | AMBIGUOUS | INSUFFICIENT_EVIDENCE | radius 2 m, STATED, AFFIRMED |
| Suppose K is a cone with radius 2 m. | SUPPOSITION | AMBIGUOUS | SCOPE_NOT_ASSERTED, INSUFFICIENT_EVIDENCE | radius 2 m kept, with scope SUPPOSITION |
| K is not a cone. | type claim NEGATED | UNKNOWN | SCOPE_NOT_ASSERTED | the negated TYPE claim |
| The nilpotent cone K has radius 2. | ASSERTED | KNOWN ALG.NILPOTENT_CONE | SEMANTIC_TYPE_MISMATCH | radius 2 on K |
| Let C be the nilpotent cone. The cone C has radius 2. | ASSERTED | KNOWN ALG.NILPOTENT_CONE (SOURCE_DEFINITION) | SEMANTIC_TYPE_MISMATCH | both mentions |

**Single-defect pair.** `K is a right circular cone with radius 2 m and height 3 m.` gives DIRECT_BIND. The same sentence prefixed with "Suppose" is refused with [SCOPE_NOT_ASSERTED] only, and the same sentence with "is not a" is refused with [SCOPE_NOT_ASSERTED] only. Ablating `SCOPE` makes both bind.

Test-paper sentences 12 and 13:
- "cannot both be true" marks that clause's parameter claims NEGATED;
- "is not a valid solid" records a NEGATED TYPE claim on the cylinder.

Nothing is discarded; it is recorded with its polarity.

## H. Parameter / unit results

| Specimen | Result |
|---|---|
| `A sphere of radius 1 m. A sphere of radius 1 km.` | Two referents; radius {1, "m", unit m} and {1, "km", unit km} |
| `… radius 1 AU` / `… radius 1 pc` | unit_text "AU" → unit `au`; "pc" → `pc` (the old binder recorded `null` for both) |
| `… radius 0.01 AU` (sphere of influence) | Kept on the referent, which is not bound |
| `A solid sphere of radius 3 furlongs.` | unit_text "furlongs", unit `UNRECOGNIZED`: kept verbatim, never dropped |
| `A right circular cylinder with radius 1 m and height 2 cm.` | DIRECT_BIND, NOT_BUILDABLE (UNIT_INCONSISTENT); ablating `UNIT_IN_COMPARISON` makes it BUILDABLE |
| `一個球體，直徑 3 m，中心在 (1, 2, 3)。` | radius 1.5 m, DERIVED (DIAMETER_HALF) |

Every parameter keeps its value, unit_text, normalized unit, source span, referent, origin, scope and polarity. There is no dimensional analysis and no conversion; units are only compared for identity.

## I. S^3 disagreement diagnostic

Input: `The manifold is homeomorphic to the three-sphere S^3.`, run through the real production graph.

- **Old pipeline**
  - The binder refuses: `primitiveFigures.counts.bound = 0`.
  - The adapter holds `SPHERE CANONICAL`, and `canRender3D = true`.
  - The predicted math-view branch is `PROFILE_RENDERER`, i.e. `pcs-math-renderer-3d.js` SPHERE_POINTS from 01 Sphere.
- **New gate**
  - "three-sphere S^3" gives `TOP.SPHERE_K`, k = 3.
  - Identity: NOT_BOUND [DIMENSION_MISMATCH, SEMANTIC_TYPE_MISMATCH] ("a 3-sphere is 3-dimensional in ℝ^4; 01 Sphere is 2 in ℝ³").
  - Representation: NOT_BOUND [NO_REGISTERED_RULE], because the round-representative rule is for k = 2 only.
- **Diagnostic:** `CANONICAL_SPHERE_DISAGREEMENT`, severity **VISIBLE**, naming the referent.

This is asserted in `pcs-semantic-shadow.test.mjs`. The counterpart (a stated solid sphere) raises no diagnostic.

Across the corpus the same diagnostic fires:
- **VISIBLE** for SC-12 and SC-13;
- **LATENT** for SC-10, SC-32, SC-33 and W-U1. Latent means the canonical path is armed but pre-empted by the primitive stage; it would draw if that stage were empty.

**Ablation.** With `DIMENSION` off, S^3 becomes a REPRESENTATION_BIND as a round sphere, which reproduces the old defect in the new gate. The dimension rule is what prevents it.

**Production renderer unchanged**, as required.

## J. Cone-orientation result

`A cone of radius 1 and height 2 with base centered at (0, 0, 0) and apex at (2, 0, 0).`

| Layer | Result |
|---|---|
| Semantic | KNOWN `GEOM.CONE` (context: coordinates stated in 3-space) |
| Identity | DIRECT_BIND `3D.PRIMITIVE.CONE` |
| Buildability | BUILDABLE (\|V − B\| = 2 = h) |
| Placement | **ROTATION_REQUIRED**, source_axis [1, 0, 0], canonical_axis [0, 0, 1] |
| Old binder | UNBOUND CONFLICTING_PARAMETERS "not h apart along +z" → shadow `NEW_ADMITS_OLD_REFUSES` |

Counterparts:
- the +z cone is PLACED;
- the −y cone (W-O2) is ROTATION_REQUIRED;
- apex at (0, 0, 5) is still NOT_BUILDABLE (CONFLICTING_PARAMETERS). A real conflict still triggers.

Ablating `ORIENTATION_SEPARATION` (treating +z as a constraint again) turns the +x cone into CONFLICTING_PARAMETERS. **05 Cone's code and frame were not touched**: the gate only calls its frozen constructor to check that the values are valid.

## K. Modules still using old admission rules

All eight old admission rules remain in force (§B.2 of the architecture document). No renderer reads the shadow; a test asserts that the only file mentioning `semantic-core` or `semanticShadow` is the runtime's shadow call.

| # | Old rule (still authoritative) | File | Future role under the one gate |
|---|---|---|---|
| G1 | `decideFigures` / `buildLicensedFigure` (not on the runtime path) | `pcs-figure-decision.js`, `pcs-licensed-figure.js` | Evidence provider for formula-affordance figures; its LICENSED becomes an input claim |
| G2 | `FIGURE_ELIGIBLE_SUPPORT` (matrices only) | `pcs-structural-scientific-figures.js` | A gate rule applied to *all* S5 figures, including FUNCTION_EQUATION_SYSTEM |
| G3 | BOUND / BOUND_LOCAL_FRAME / UNBOUND | `pcs-primitive-source-binding.js` | Proposer / attachment recogniser; its statuses retired. Shadow compares against it today. |
| G4 | Contract validator + CSV binder | `pcs-scientific-artifact-contract.js`, `pcs-point-cloud-binding.js` | Evidence provider (declared data is STATED by its producer). Not yet compared by the shadow. |
| G5 | Trace stages (capability probe) | `pcs-figure-pipeline.js` (runtime panel) | Capability provider only; authorization from the gate. Shadow compares MANIFOLD/ORBIT; other terms are `SKETCH_NOT_ASSESSED`. |
| G6 | `canRender3D` on the CANONICAL sphere | `pcs-math-profile.js`, adapter in `pcs-production-unification.js` | Must ask the gate. Shadow predicts and diagnoses it today. |
| G7 | `renderSketchSvg` limitation requirement | `pcs-geometry-svg.js` | Kept as a post-condition |
| G8 | `validateFigureEvidence` (test-only) | `pcs-figure-evidence-validator.js` | Post-condition on every admitted decision |

The phenomenon-family keyword rules (`pcs-phenomenon-profile.js`, Phase 1 SB-05) are **not** covered in 3A. SC-48 only asserts that no geometry referent is proposed.

## L. Blockers before authority cutover

1. **The registry is unreviewed.** Every sense and representation rule is `PROPOSED` by a model. The sense labels (e.g. "nilpotent cone = algebraic variety") are model knowledge. A human must review and approve the entries (D5) before any of them decides a figure.
2. **Confirm how D1 context is defined.** The gate counts three kinds of geometric context:
   - establishing modifiers;
   - a stated ambient ℝ³;
   - stated coordinates in 3-space.
   
   Physical length units are **not** counted, so "A sphere of radius 1 m." is not an identity. The coordinates rule and the unit choice are my reading of D1 and need an explicit yes or no. They decide most of the 34 OLD_DRAWS_NEW_REFUSES rows, including four sentences of the repo's own test paper.
3. **Existing tests encode the old semantics.** They would need re-specification at cutover:
   - `pcs-primitive-source-binding.test.mjs` ("light cone" as CONE; value-merge of repeated mentions; the +z conflict; the test paper's 12/7 counts);
   - `mathematical-representation.test.js:33`;
   - `pcs-production-unification.test.js:79-97` (canonical sphere);
   - the primitive-scene and pipeline-panel string tests (architecture document §N.4).
4. **Coverage limits of the deterministic extractor** (D10). All of these fail safe, i.e. they refuse rather than bind, but they would still change what users see:
   - pronouns are not resolved;
   - symbols are assumed not to be re-bound within a document;
   - unregistered compounds after a head become UNKNOWN;
   - Chinese coverage is limited to the repo's forms;
   - "orbit of x" cannot be told apart from a dynamical orbit.
5. **Uncovered producers.** The shadow does not yet compare:
   - G4 (declared CSV and contract data);
   - G2 S5 figures;
   - G1 formula decisions;
   - sketch terms other than MANIFOLD and ORBIT;
   - the phenomenon layer.
   
   Cutover needs each of them routed through the gate, or explicitly left under an old rule, with a decision recorded.
6. **Runtime ordering.** Formula alignment still runs after the production graph. The architecture's single call site (§K.1) needs it moved first.
7. **No browser evidence of the full Workspace flow.** This sandbox cannot reach the Cesium and pdf.js CDNs or the backend. In Chromium I verified only that the semantic-core modules load and classify, with 0 errors. The runtime wiring is verified by a static test, not by an end-to-end browser run.
8. **Stored graphs.** `PRODUCTION_PIPELINE_VERSION` was deliberately not bumped, so graphs analysed before this change carry no `semanticShadow` until they are re-analysed.
9. **Export.** `createExport` serialises the whole graph, so JSON exports now include the `semanticShadow` diagnostic. The Markdown export and the copied prompt do not. This is the one outward-visible artifact change; confirm it is acceptable.

---

## Shadow-mode guarantees, and how each is tested

| Guarantee | Test |
|---|---|
| The shadow reads the finished graph and writes nothing into it: byte-identical JSON, including all visible fields, for all 82 corpus texts and the test paper | `the shadow writes nothing into the production graph …` |
| The runtime attaches `graph.semanticShadow` only inside `try/catch`, after the production graph | `wiring: …` |
| No renderer, producer or page script reads semantic-core | `no renderer, producer or page script reads the semantic gate` |
| The pipeline version is unchanged | `the production pipeline version is unchanged …` |
| The output is frozen, labelled SHADOW, authority NONE | `the shadow's output is frozen …` |
| It never throws on malformed input | `the shadow never throws …` |

## Test quality

- **Code-level ablation** (`primitive-test-rules.md` §1, the gap Phase 1 J-02 found). There are ten rule ablations plus MENTION_IS_OBJECT. Each runs **the same specimen** with one rule switched off and requires the decision to change. The rules are: FULL_PHRASE_SENSE, GEOMETRIC_CONTEXT, REFERENT_OVERRIDE, SCOPE (×2), DIMENSION, RULE_CONTRADICTION, UNIT_IN_COMPARISON, ORIENTATION_SEPARATION, PARAMETER_ATTACHMENT.
- **Single-defect specimens with positive counterparts:**
  - asserted / supposed / negated;
  - nilpotent / right circular;
  - Lorentz (unregistered) / right circular;
  - unit sphere / unit sphere in ℝ³;
  - sphere / solid sphere / sphere in ℝ³;
  - +x / +z / conflicting apex;
  - m / km;
  - simply connected / not simply connected / unstated.
- **Mutation of evidence:** with the non-geometric registry emptied, results must still refuse. The checker self-test mutates expectations and requires each to be reported.
- **Invariants over the whole corpus:**
  - identity and representation are never both bound;
  - buildability is never evaluated before admission;
  - a DIRECT_BIND never rests on an assumed parameter;
  - no MODEL_INFERENCE is produced;
  - the gate is deterministic.
- **Not counted as independent evidence:** the report tables in Appendix 1 are produced by the implementation. They describe its behaviour; they are not evidence of its correctness.

## Commands run

| Command | Result |
|---|---|
| `cd PCS_OBSERVATORY && node --test *.test.js *.test.mjs` | **2132 tests · 2108 pass · 0 fail · 24 skipped** (Phase 1 was 2006 / 1982 / 0 / 24; the difference is exactly the 126 new tests) |
| The 16 out-of-glob test files | 145 / 145 pass |
| `node --test pcs-semantic-{corpus,gate,shadow}.test.mjs` | 126 / 126 pass |
| `node scripts/lane-guard.mjs --lane semantic-core --base HEAD --head HEAD` | clear, exit 0 |
| The same with `--lane figures` | the 10 semantic-core files reported foreign, exit 1 (as intended) |
| Headless Chromium: dynamic `import()` of the shadow module, then classify 3 sentences | correct decisions, 0 page errors |
| `node PCS_OBSERVATORY/semantic-core/report-corpus.mjs` | Appendix 1 |

*End of Phase 3A. No authority cutover. Phase 3B not started. Awaiting human review.*

---

## Appendix 1 — generated tables

Generated by `node PCS_OBSERVATORY/semantic-core/report-corpus.mjs` at the commit of this report. Not hand-edited.

### Corpus: 82 / 82 cases hold

| Case | Source text | New gate decision (shadow) | Fixture |
|---|---|---|---|
| SC-01 | The nilpotent cone of the Lie algebra g∨ is studied. | nilpotent cone → KNOWN ALG.NILPOTENT_CONE; NOT_BOUND (SEMANTIC_TYPE_MISMATCH); no rep (NO_REGISTERED_RULE); build NOT_EVALUATED; place NOT_EVALUATED | PASS |
| SC-02 | The nilpotent cone has dimension 2 and r = 3 and h = 4. | nilpotent cone → KNOWN ALG.NILPOTENT_CONE; NOT_BOUND (SEMANTIC_TYPE_MISMATCH); no rep (NO_REGISTERED_RULE); build NOT_EVALUATED; place NOT_EVALUATED | PASS |
| SC-03 | Consider the light cone at the event, with h = 1 and radius 2. | light cone → KNOWN PHYS.LIGHT_CONE; NOT_BOUND (SEMANTIC_TYPE_MISMATCH); no rep (NO_REGISTERED_RULE); build NOT_EVALUATED; place NOT_EVALUATED | PASS |
| SC-04 | A convex cone in R^n is closed under positive scaling. | convex cone → KNOWN CONVEX.CONE; NOT_BOUND (SEMANTIC_TYPE_MISMATCH); no rep (NO_REGISTERED_RULE); build NOT_EVALUATED; place NOT_EVALUATED | PASS |
| SC-05 | The tangent cone at the singular point. | tangent cone → KNOWN DG.TANGENT_CONE; NOT_BOUND (SEMANTIC_TYPE_MISMATCH); no rep (NO_REGISTERED_RULE); build NOT_EVALUATED; place NOT_EVALUATED | PASS |
| SC-06 | The Hilbert cube has side 1. | hilbert cube → KNOWN TOP.HILBERT_CUBE; NOT_BOUND (DIMENSION_MISMATCH, SEMANTIC_TYPE_MISMATCH); no rep (NO_REGISTERED_RULE); build NOT_EVALUATED; place NOT_EVALUATED | PASS |
| SC-07 | A cylinder set in the path space with r = 2 and h = 3. | cylinder set → KNOWN MEAS.CYLINDER_SET; NOT_BOUND (SEMANTIC_TYPE_MISMATCH); no rep (NO_REGISTERED_RULE); build NOT_EVALUATED; place NOT_EVALUATED | PASS |
| SC-08 | The Riemann sphere of radius 1 centered at (0, 0, 0). | riemann sphere → KNOWN CX.RIEMANN_SPHERE; NOT_BOUND (SEMANTIC_TYPE_MISMATCH); REP REP.RIEMANN_SPHERE.UNIT_MODEL; build BUILDABLE; place PLACED | PASS |
| SC-09 | The celestial sphere of radius 1. | celestial sphere → KNOWN ASTRO.CELESTIAL_SPHERE; NOT_BOUND (SEMANTIC_TYPE_MISMATCH); REP REP.CELESTIAL_SPHERE.DIRECTIONS; build BUILDABLE; place LOCAL_FRAME | PASS |
| SC-10 | The unit sphere S^2 bounds the unit ball. | unit sphere → AMBIGUOUS; NOT_BOUND (INSUFFICIENT_EVIDENCE); no rep (AMBIGUOUS); build NOT_EVALUATED; place NOT_EVALUATED<br>unit ball → AMBIGUOUS; NOT_BOUND (INSUFFICIENT_EVIDENCE); no rep (AMBIGUOUS); build NOT_EVALUATED; place NOT_EVALUATED | PASS |
| SC-11 | Let X be homeomorphic to S^2. | S^2 → KNOWN TOP.SPHERE_K; NOT_BOUND (SEMANTIC_TYPE_MISMATCH); REP REP.TOPOLOGICAL_S2.ROUND_REPRESENTATIVE; build BUILDABLE; place LOCAL_FRAME | PASS |
| SC-12 | The manifold is homeomorphic to the three-sphere S^3. | manifold → KNOWN TOP.MANIFOLD; NOT_BOUND (SEMANTIC_TYPE_MISMATCH); no rep (INSUFFICIENT_EVIDENCE); build NOT_EVALUATED; place NOT_EVALUATED<br>three-sphere → KNOWN TOP.SPHERE_K; NOT_BOUND (DIMENSION_MISMATCH, SEMANTIC_TYPE_MISMATCH); no rep (NO_REGISTERED_RULE); build NOT_EVALUATED; place NOT_EVALUATED | PASS |
| SC-13 | Consider the n-dimensional sphere S^n embedded in R^(n+1). | n-dimensional sphere → KNOWN TOP.SPHERE_K; NOT_BOUND (DIMENSION_MISMATCH, SEMANTIC_TYPE_MISMATCH); no rep (NO_REGISTERED_RULE); build NOT_EVALUATED; place NOT_EVALUATED | PASS |
| SC-14 | A right circular cone with base radius 1 and height 2 has its base centered at (0, 0, −3). | right circular cone → KNOWN GEOM.CONE; DIRECT_BIND CONE; —; build BUILDABLE; place PLACED | PASS |
| SC-15 | A sphere of radius 1 is centered at the origin. | sphere → KNOWN GEOM.SPHERE; DIRECT_BIND SPHERE; —; build BUILDABLE; place PLACED | PASS |
| SC-16 | A sphere of radius 1 m. | sphere → AMBIGUOUS; NOT_BOUND (INSUFFICIENT_EVIDENCE); no rep (AMBIGUOUS); build NOT_EVALUATED; place NOT_EVALUATED | PASS |
| SC-17 | A sphere of radius 1 km. | sphere → AMBIGUOUS; NOT_BOUND (INSUFFICIENT_EVIDENCE); no rep (AMBIGUOUS); build NOT_EVALUATED; place NOT_EVALUATED | PASS |
| SC-18 | A sphere of radius 1 m. A sphere of radius 1 km. | sphere → AMBIGUOUS; NOT_BOUND (INSUFFICIENT_EVIDENCE); no rep (AMBIGUOUS); build NOT_EVALUATED; place NOT_EVALUATED<br>sphere → AMBIGUOUS; NOT_BOUND (INSUFFICIENT_EVIDENCE); no rep (AMBIGUOUS); build NOT_EVALUATED; place NOT_EVALUATED | PASS |
| SC-19 | A sphere of radius 1 AU. | sphere → AMBIGUOUS; NOT_BOUND (INSUFFICIENT_EVIDENCE); no rep (AMBIGUOUS); build NOT_EVALUATED; place NOT_EVALUATED | PASS |
| SC-20 | A sphere of radius 1 pc. | sphere → AMBIGUOUS; NOT_BOUND (INSUFFICIENT_EVIDENCE); no rep (AMBIGUOUS); build NOT_EVALUATED; place NOT_EVALUATED | PASS |
| SC-21 | The cone C has property P. | C: cone → AMBIGUOUS; NOT_BOUND (INSUFFICIENT_EVIDENCE); no rep (AMBIGUOUS); build NOT_EVALUATED; place NOT_EVALUATED | PASS |
| SC-22 | Let C be the nilpotent cone. The cone C has radius 2 and height 3. | C: nilpotent cone / cone → KNOWN ALG.NILPOTENT_CONE; NOT_BOUND (SEMANTIC_TYPE_MISMATCH); no rep (NO_REGISTERED_RULE); build NOT_EVALUATED; place NOT_EVALUATED | PASS |
| SC-23 | Suppose K is a cone of radius 1 and height 2; we derive a contradiction. | K: cone → AMBIGUOUS; NOT_BOUND (SCOPE_NOT_ASSERTED, INSUFFICIENT_EVIDENCE); no rep (SCOPE_NOT_ASSERTED); build NOT_EVALUATED; place NOT_EVALUATED | PASS |
| SC-24 | A cone of radius 1 and height 2 with base centered at (0, 0, 0) and apex at (2, 0, 0). | cone → KNOWN GEOM.CONE; DIRECT_BIND CONE; —; build BUILDABLE; place ROTATION_REQUIRED | PASS |
| SC-25 | A cone of radius 1 and height 2 with base centered at (0, 0, 0) and apex at (0, 0, 5). | cone → KNOWN GEOM.CONE; DIRECT_BIND CONE; —; build NOT_BUILDABLE (CONFLICTING_PARAMETERS); place NOT_EVALUATED | PASS |
| SC-26 | A cone and a sphere of radius 0.3 appear here. | cone → AMBIGUOUS; NOT_BOUND (INSUFFICIENT_EVIDENCE); no rep (AMBIGUOUS); build NOT_EVALUATED; place NOT_EVALUATED<br>sphere → AMBIGUOUS; NOT_BOUND (INSUFFICIENT_EVIDENCE); no rep (AMBIGUOUS); build NOT_EVALUATED; place NOT_EVALUATED | PASS |
| SC-27 | The domain is the ball of radius 1 bounded by a sphere. | ball → AMBIGUOUS; NOT_BOUND (INSUFFICIENT_EVIDENCE); no rep (AMBIGUOUS); build NOT_EVALUATED; place NOT_EVALUATED<br>sphere → AMBIGUOUS; NOT_BOUND (INSUFFICIENT_EVIDENCE); no rep (AMBIGUOUS); build NOT_EVALUATED; place NOT_EVALUATED | PASS |
| SC-28 | The cube of x equals 8, where x has side 2. | cube of x → KNOWN ARITH.CUBE_POWER; NOT_BOUND (SEMANTIC_TYPE_MISMATCH); no rep (NO_REGISTERED_RULE); build NOT_EVALUATED; place NOT_EVALUATED | PASS |
| SC-29 | Sum of two cubes with a = 1, b = 2, c = 3. | two cube → AMBIGUOUS; NOT_BOUND (INSUFFICIENT_EVIDENCE); no rep (AMBIGUOUS); build NOT_EVALUATED; place NOT_EVALUATED | PASS |
| SC-30 | The Bloch sphere represents a qubit state; its radius is 1. | bloch sphere → KNOWN QI.BLOCH_SPHERE; NOT_BOUND (SEMANTIC_TYPE_MISMATCH); REP REP.BLOCH_SPHERE; build BUILDABLE; place LOCAL_FRAME | PASS |
| SC-31 | The sphere of influence has radius 0.01 AU. | sphere of influence → KNOWN PHYS.SPHERE_OF_INFLUENCE; NOT_BOUND (SEMANTIC_TYPE_MISMATCH); no rep (NO_REGISTERED_RULE); build NOT_EVALUATED; place NOT_EVALUATED | PASS |
| SC-32 | The theorem explicitly concerns a unit sphere and its surface topology. | unit sphere → AMBIGUOUS; NOT_BOUND (INSUFFICIENT_EVIDENCE); no rep (AMBIGUOUS); build NOT_EVALUATED; place NOT_EVALUATED | PASS |
| SC-33 | We study a closed three-dimensional manifold and compare it with the unit sphere S^3 through a homeomorphism. | closed three-dimensional manifold → KNOWN TOP.MANIFOLD; NOT_BOUND (SEMANTIC_TYPE_MISMATCH); no rep (INSUFFICIENT_EVIDENCE); build NOT_EVALUATED; place NOT_EVALUATED<br>unit sphere → KNOWN TOP.SPHERE_K; NOT_BOUND (DIMENSION_MISMATCH, SEMANTIC_TYPE_MISMATCH); no rep (NO_REGISTERED_RULE); build NOT_EVALUATED; place NOT_EVALUATED | PASS |
| SC-34 | A spherical cow of radius 1. | no referent | PASS |
| SC-35 | The domain is roughly spherical and bounded by a cylindrical wall. | no referent | PASS |
| SC-36 | The atmosphere and the hemisphere of the model are not bound as shapes. | no referent | PASS |
| SC-37 | The Poincaré conjecture concerns the 3-sphere. | 3-sphere → KNOWN TOP.SPHERE_K; NOT_BOUND (DIMENSION_MISMATCH, SEMANTIC_TYPE_MISMATCH); no rep (NO_REGISTERED_RULE); build NOT_EVALUATED; place NOT_EVALUATED | PASS |
| SC-38 | The manifold is homeomorphic to the three-sphere S 3 . | manifold → KNOWN TOP.MANIFOLD; NOT_BOUND (SEMANTIC_TYPE_MISMATCH); no rep (INSUFFICIENT_EVIDENCE); build NOT_EVALUATED; place NOT_EVALUATED<br>three-sphere → KNOWN TOP.SPHERE_K; NOT_BOUND (DIMENSION_MISMATCH, SEMANTIC_TYPE_MISMATCH); no rep (NO_REGISTERED_RULE); build NOT_EVALUATED; place NOT_EVALUATED | PASS |
| SC-39 | A sphere of radius 2 and diameter 5 cannot both be true. | sphere → AMBIGUOUS; NOT_BOUND (INSUFFICIENT_EVIDENCE); no rep (AMBIGUOUS); build NOT_EVALUATED; place NOT_EVALUATED | PASS |
| SC-40 | A cylinder of radius −1 and height 2 is not a valid solid. | cylinder → AMBIGUOUS; NOT_BOUND (INSUFFICIENT_EVIDENCE); no rep (AMBIGUOUS); build NOT_EVALUATED; place NOT_EVALUATED | PASS |
| SC-41 | A right circular cylinder with radius 1 and height 2 is centered at (0, −4, 0). | right circular cylinder → KNOWN GEOM.CYLINDER; DIRECT_BIND CYLINDER; —; build BUILDABLE; place PLACED | PASS |
| SC-42 | 一個球體，直徑 3 m，中心在 (1, 2, 3)。 | 球體 → KNOWN GEOM.SPHERE; DIRECT_BIND SPHERE; —; build BUILDABLE; place PLACED | PASS |
| SC-43 | 光錐的高度為 1，半徑為 2。 | 光錐 → KNOWN PHYS.LIGHT_CONE; NOT_BOUND (SEMANTIC_TYPE_MISMATCH); no rep (NO_REGISTERED_RULE); build NOT_EVALUATED; place NOT_EVALUATED | PASS |
| SC-44 | A sphere S of radius 1. Later, S has radius 2. | S: sphere / S → AMBIGUOUS; NOT_BOUND (INSUFFICIENT_EVIDENCE); no rep (AMBIGUOUS); build NOT_EVALUATED; place NOT_EVALUATED | PASS |
| SC-45 | A sphere of radius 1. Another sphere of radius 1. | sphere → AMBIGUOUS; NOT_BOUND (INSUFFICIENT_EVIDENCE); no rep (AMBIGUOUS); build NOT_EVALUATED; place NOT_EVALUATED<br>sphere → AMBIGUOUS; NOT_BOUND (INSUFFICIENT_EVIDENCE); no rep (AMBIGUOUS); build NOT_EVALUATED; place NOT_EVALUATED | PASS |
| SC-46 | Let M be a compact manifold with nontrivial fundamental group; M is not simply connected. | M: compact manifold / M → KNOWN TOP.MANIFOLD; NOT_BOUND (SEMANTIC_TYPE_MISMATCH); no rep (REPRESENTATION_CONTRADICTS_SOURCE); build NOT_EVALUATED; place NOT_EVALUATED | PASS |
| SC-47 | The orbit of x under G is a homogeneous space. | orbit of x → UNKNOWN; NOT_BOUND (UNKNOWN); no rep (UNKNOWN); build NOT_EVALUATED; place NOT_EVALUATED | PASS |
| SC-48 | Let R be a rotation matrix in SO(3). | no referent | PASS |
| W-A1 | A right circular cone has radius 3 cm and height 4 cm. | right circular cone → KNOWN GEOM.CONE; DIRECT_BIND CONE; —; build BUILDABLE; place LOCAL_FRAME | PASS |
| W-B1 | The nilpotent cone has r = 3 and h = 4. | nilpotent cone → KNOWN ALG.NILPOTENT_CONE; NOT_BOUND (SEMANTIC_TYPE_MISMATCH); no rep (NO_REGISTERED_RULE); build NOT_EVALUATED; place NOT_EVALUATED | PASS |
| W-A3 | Let C be the nilpotent cone. The cone C has radius 2. | C: nilpotent cone / cone → KNOWN ALG.NILPOTENT_CONE; NOT_BOUND (SEMANTIC_TYPE_MISMATCH); no rep (NO_REGISTERED_RULE); build NOT_EVALUATED; place NOT_EVALUATED | PASS |
| W-B3 | A geometric cone C has radius 2. | C: geometric cone → KNOWN GEOM.CONE; DIRECT_BIND CONE; —; build NOT_BUILDABLE (MISSING_PARAMETER); place NOT_EVALUATED | PASS |
| W-S1 | A cone K has radius 2 m. | K: cone → AMBIGUOUS; NOT_BOUND (INSUFFICIENT_EVIDENCE); no rep (AMBIGUOUS); build NOT_EVALUATED; place NOT_EVALUATED | PASS |
| W-S2 | Suppose K is a cone with radius 2 m. | K: cone → AMBIGUOUS; NOT_BOUND (SCOPE_NOT_ASSERTED, INSUFFICIENT_EVIDENCE); no rep (SCOPE_NOT_ASSERTED); build NOT_EVALUATED; place NOT_EVALUATED | PASS |
| W-S3 | K is not a cone. | K: cone → UNKNOWN; NOT_BOUND (SCOPE_NOT_ASSERTED); no rep (SCOPE_NOT_ASSERTED); build NOT_EVALUATED; place NOT_EVALUATED | PASS |
| W-S4 | The nilpotent cone K has radius 2. | K: nilpotent cone → KNOWN ALG.NILPOTENT_CONE; NOT_BOUND (SEMANTIC_TYPE_MISMATCH); no rep (NO_REGISTERED_RULE); build NOT_EVALUATED; place NOT_EVALUATED | PASS |
| W-P1 | K is a right circular cone with radius 2 m and height 3 m. | K: right circular cone → KNOWN GEOM.CONE; DIRECT_BIND CONE; —; build BUILDABLE; place LOCAL_FRAME | PASS |
| W-P2 | Suppose K is a right circular cone with radius 2 m and height 3 m. | K: right circular cone → KNOWN GEOM.CONE; NOT_BOUND (SCOPE_NOT_ASSERTED); no rep (SCOPE_NOT_ASSERTED); build NOT_EVALUATED; place NOT_EVALUATED | PASS |
| W-P3 | K is not a right circular cone with radius 2 m and height 3 m. | K: right circular cone → UNKNOWN; NOT_BOUND (SCOPE_NOT_ASSERTED); no rep (SCOPE_NOT_ASSERTED); build NOT_EVALUATED; place NOT_EVALUATED | PASS |
| W-U1 | The unit sphere is used for comparison. | unit sphere → AMBIGUOUS; NOT_BOUND (INSUFFICIENT_EVIDENCE); no rep (AMBIGUOUS); build NOT_EVALUATED; place NOT_EVALUATED | PASS |
| W-U2 | The unit sphere in R^3 is used for comparison. | unit sphere → KNOWN GEOM.SPHERE; DIRECT_BIND SPHERE; —; build BUILDABLE; place LOCAL_FRAME | PASS |
| W-C1 | A sphere of radius 2 cm. | sphere → AMBIGUOUS; NOT_BOUND (INSUFFICIENT_EVIDENCE); no rep (AMBIGUOUS); build NOT_EVALUATED; place NOT_EVALUATED | PASS |
| W-C2 | A solid sphere of radius 2 cm. | solid sphere → KNOWN GEOM.SPHERE; DIRECT_BIND SPHERE; —; build BUILDABLE; place LOCAL_FRAME | PASS |
| W-C3 | A sphere of radius 2 cm in R^3. | sphere → KNOWN GEOM.SPHERE; DIRECT_BIND SPHERE; —; build BUILDABLE; place LOCAL_FRAME | PASS |
| W-M1 | A right circular cone of radius 1 and height 2. | right circular cone → KNOWN GEOM.CONE; DIRECT_BIND CONE; —; build BUILDABLE; place LOCAL_FRAME | PASS |
| W-M2 | A Lorentz cone of radius 1 and height 2. | lorentz cone → UNKNOWN; NOT_BOUND (UNKNOWN); no rep (UNKNOWN); build NOT_EVALUATED; place NOT_EVALUATED | PASS |
| W-O1 | A cone of radius 1 and height 2 with base centered at (0, 0, 0) and apex at (0, 0, 2). | cone → KNOWN GEOM.CONE; DIRECT_BIND CONE; —; build BUILDABLE; place PLACED | PASS |
| W-O2 | A right circular cone of radius 1 and height 2 with base centered at (0, 0, 0) and apex at (0, −2, 0). | right circular cone → KNOWN GEOM.CONE; DIRECT_BIND CONE; —; build BUILDABLE; place ROTATION_REQUIRED | PASS |
| W-UN1 | A solid sphere of radius 1 m centered at the origin. A solid sphere of radius 1 km centered at the origin. | solid sphere → KNOWN GEOM.SPHERE; DIRECT_BIND SPHERE; —; build BUILDABLE; place PLACED<br>solid sphere → KNOWN GEOM.SPHERE; DIRECT_BIND SPHERE; —; build BUILDABLE; place PLACED | PASS |
| W-UN2 | A solid sphere of radius 1 AU. A solid sphere of radius 1 pc. | solid sphere → KNOWN GEOM.SPHERE; DIRECT_BIND SPHERE; —; build BUILDABLE; place LOCAL_FRAME<br>solid sphere → KNOWN GEOM.SPHERE; DIRECT_BIND SPHERE; —; build BUILDABLE; place LOCAL_FRAME | PASS |
| W-UN3 | A solid sphere of radius 3 furlongs. | solid sphere → KNOWN GEOM.SPHERE; DIRECT_BIND SPHERE; —; build BUILDABLE; place LOCAL_FRAME | PASS |
| W-INV1 | A solid cylinder of radius −1 and height 2. | solid cylinder → KNOWN GEOM.CYLINDER; DIRECT_BIND CYLINDER; —; build NOT_BUILDABLE (INVALID_PARAMETERS); place NOT_EVALUATED | PASS |
| W-UNIT-MIX | A right circular cylinder with radius 1 m and height 2 cm. | right circular cylinder → KNOWN GEOM.CYLINDER; DIRECT_BIND CYLINDER; —; build NOT_BUILDABLE (UNIT_INCONSISTENT); place NOT_EVALUATED | PASS |
| W-REF-01 | A solid sphere of radius 1. The sphere is red. | solid sphere → KNOWN GEOM.SPHERE; DIRECT_BIND SPHERE; —; build BUILDABLE; place LOCAL_FRAME<br>sphere → AMBIGUOUS; NOT_BOUND (INSUFFICIENT_EVIDENCE); no rep (AMBIGUOUS); build NOT_EVALUATED; place NOT_EVALUATED | PASS |
| W-REF-02 | A solid sphere S of radius 1. S has radius 2. | S: solid sphere / S → KNOWN GEOM.SPHERE; DIRECT_BIND SPHERE; —; build NOT_BUILDABLE (CONFLICTING_PARAMETERS); place NOT_EVALUATED | PASS |
| W-REF-03 | A solid sphere S of radius 1. S is centered at the origin. | S: solid sphere / S → KNOWN GEOM.SPHERE; DIRECT_BIND SPHERE; —; build BUILDABLE; place PLACED | PASS |
| W-REF-04 | Let C be the nilpotent cone. C is a right circular cone. | C: nilpotent cone / right circular cone → AMBIGUOUS; NOT_BOUND (AMBIGUOUS); no rep (AMBIGUOUS); build NOT_EVALUATED; place NOT_EVALUATED | PASS |
| W-R1 | Let M be a compact simply connected manifold. | M: compact simply connected manifold → KNOWN TOP.MANIFOLD; NOT_BOUND (SEMANTIC_TYPE_MISMATCH); REP REP.SKETCH.MANIFOLD_CONTRACTING_LOOP; build BUILDABLE; place LOCAL_FRAME | PASS |
| W-R3 | Let M be a compact manifold. | M: compact manifold → KNOWN TOP.MANIFOLD; NOT_BOUND (SEMANTIC_TYPE_MISMATCH); no rep (INSUFFICIENT_EVIDENCE); build NOT_EVALUATED; place NOT_EVALUATED | PASS |
| W-R4 | Consider a periodic orbit γ of the flow. | γ: periodic orbit → KNOWN DYN.PERIODIC_ORBIT; NOT_BOUND (SEMANTIC_TYPE_MISMATCH); REP REP.SKETCH.CLOSED_ORBIT; build BUILDABLE; place LOCAL_FRAME | PASS |
| W-TP-18 | 一個圓錐，半徑 0.5，高 1，頂點在 (3, 3, 1)。 | 圓錐 → KNOWN GEOM.CONE; DIRECT_BIND CONE; —; build BUILDABLE; place PLACED | PASS |
| W-TP-19 | A right circular cone of radius 1 and height 3 is centered at (5, 5, 0). | right circular cone → KNOWN GEOM.CONE; DIRECT_BIND CONE; —; build BUILDABLE; place REFERENCE_AMBIGUOUS | PASS |

### Old vs new on production graphs

| Case | Referent | Old decision (binder) | New decision (gate) | Difference |
|---|---|---|---|---|
| SC-01 | nilpotent cone | UNBOUND CONE (PARAMETERS_NOT_IN_SOURCE) | REFUSED — identity:SEMANTIC_TYPE_MISMATCH, representation:NO_REGISTERED_RULE | BOTH_REFUSE_DIFFERENT_REASON |
| SC-02 | nilpotent cone | BOUND_LOCAL_FRAME CONE | REFUSED — identity:SEMANTIC_TYPE_MISMATCH, representation:NO_REGISTERED_RULE | OLD_DRAWS_NEW_REFUSES |
| SC-03 | light cone | BOUND_LOCAL_FRAME CONE | REFUSED — identity:SEMANTIC_TYPE_MISMATCH, representation:NO_REGISTERED_RULE | OLD_DRAWS_NEW_REFUSES |
| SC-04 | convex cone | UNBOUND CONE (PARAMETERS_NOT_IN_SOURCE) | REFUSED — identity:SEMANTIC_TYPE_MISMATCH, representation:NO_REGISTERED_RULE | BOTH_REFUSE_DIFFERENT_REASON |
| SC-05 | tangent cone | UNBOUND CONE (PARAMETERS_NOT_IN_SOURCE) | REFUSED — identity:SEMANTIC_TYPE_MISMATCH, representation:NO_REGISTERED_RULE | BOTH_REFUSE_DIFFERENT_REASON |
| SC-06 | hilbert cube | BOUND_LOCAL_FRAME CUBOID | REFUSED — identity:DIMENSION_MISMATCH, identity:SEMANTIC_TYPE_MISMATCH, representation:NO_REGISTERED_RULE | OLD_DRAWS_NEW_REFUSES |
| SC-07 | cylinder set | BOUND_LOCAL_FRAME CYLINDER | REFUSED — identity:SEMANTIC_TYPE_MISMATCH, representation:NO_REGISTERED_RULE | OLD_DRAWS_NEW_REFUSES |
| SC-08 | riemann sphere | BOUND SPHERE | REPRESENTATION SPHERE — identity:SEMANTIC_TYPE_MISMATCH | OLD_IDENTITY_NEW_REPRESENTATION |
| SC-09 | celestial sphere | BOUND_LOCAL_FRAME SPHERE | REPRESENTATION SPHERE — identity:SEMANTIC_TYPE_MISMATCH | OLD_IDENTITY_NEW_REPRESENTATION |
| SC-10 | unit sphere | BOUND_LOCAL_FRAME SPHERE | REFUSED — identity:INSUFFICIENT_EVIDENCE, representation:AMBIGUOUS | OLD_DRAWS_NEW_REFUSES |
| SC-11 | S^2 | NO_FIGURE | REPRESENTATION SPHERE — identity:SEMANTIC_TYPE_MISMATCH | NEW_ADMITS_OLD_REFUSES |
| SC-13 | n-dimensional sphere | UNBOUND SPHERE (PARAMETERS_NOT_IN_SOURCE) | REFUSED — identity:DIMENSION_MISMATCH, identity:SEMANTIC_TYPE_MISMATCH, representation:NO_REGISTERED_RULE | BOTH_REFUSE_DIFFERENT_REASON |
| SC-13 | S^n | UNBOUND SPHERE (DIMENSION_MISMATCH) | REFUSED — the old binder made a separate figure for a mention the new gate resolves to an existing referent (appositive notation or a shared symbol) | OLD_SPLITS_ONE_REFERENT |
| SC-16 | sphere | BOUND_LOCAL_FRAME SPHERE | REFUSED — identity:INSUFFICIENT_EVIDENCE, representation:AMBIGUOUS | OLD_DRAWS_NEW_REFUSES |
| SC-17 | sphere | BOUND_LOCAL_FRAME SPHERE | REFUSED — identity:INSUFFICIENT_EVIDENCE, representation:AMBIGUOUS | OLD_DRAWS_NEW_REFUSES |
| SC-18 | sphere | BOUND_LOCAL_FRAME SPHERE | REFUSED — identity:INSUFFICIENT_EVIDENCE, representation:AMBIGUOUS | OLD_DRAWS_NEW_REFUSES |
| SC-18 | sphere | MERGED_BY_VALUE_INTO_primitive-1 SPHERE | REFUSED — identity:INSUFFICIENT_EVIDENCE, representation:AMBIGUOUS | OLD_DRAWS_NEW_REFUSES |
| SC-19 | sphere | BOUND_LOCAL_FRAME SPHERE | REFUSED — identity:INSUFFICIENT_EVIDENCE, representation:AMBIGUOUS | OLD_DRAWS_NEW_REFUSES |
| SC-20 | sphere | BOUND_LOCAL_FRAME SPHERE | REFUSED — identity:INSUFFICIENT_EVIDENCE, representation:AMBIGUOUS | OLD_DRAWS_NEW_REFUSES |
| SC-21 | cone | UNBOUND CONE (PARAMETERS_NOT_IN_SOURCE) | REFUSED — identity:INSUFFICIENT_EVIDENCE, representation:AMBIGUOUS | BOTH_REFUSE_DIFFERENT_REASON |
| SC-22 | nilpotent cone / cone | BOUND_LOCAL_FRAME CONE | REFUSED — identity:SEMANTIC_TYPE_MISMATCH, representation:NO_REGISTERED_RULE | OLD_DRAWS_NEW_REFUSES |
| SC-22 | cone | UNBOUND CONE (PARAMETERS_NOT_IN_SOURCE) | REFUSED — the old binder made a separate figure for a mention the new gate resolves to an existing referent (appositive notation or a shared symbol) | OLD_SPLITS_ONE_REFERENT |
| SC-23 | cone | BOUND_LOCAL_FRAME CONE | REFUSED — identity:SCOPE_NOT_ASSERTED, identity:INSUFFICIENT_EVIDENCE, representation:SCOPE_NOT_ASSERTED | OLD_DRAWS_NEW_REFUSES |
| SC-24 | cone | UNBOUND CONE (CONFLICTING_PARAMETERS) | IDENTITY CONE —  | NEW_ADMITS_OLD_REFUSES |
| SC-25 | cone | UNBOUND CONE (CONFLICTING_PARAMETERS) | IDENTITY_NOT_BUILDABLE CONE — buildability:CONFLICTING_PARAMETERS | BOTH_REFUSE_DIFFERENT_REASON |
| SC-26 | cone | UNBOUND CONE (PARAMETERS_NOT_IN_SOURCE) | REFUSED — identity:INSUFFICIENT_EVIDENCE, representation:AMBIGUOUS | BOTH_REFUSE_DIFFERENT_REASON |
| SC-26 | sphere | BOUND_LOCAL_FRAME SPHERE | REFUSED — identity:INSUFFICIENT_EVIDENCE, representation:AMBIGUOUS | OLD_DRAWS_NEW_REFUSES |
| SC-27 | sphere | BOUND_LOCAL_FRAME SPHERE | REFUSED — identity:INSUFFICIENT_EVIDENCE, representation:AMBIGUOUS | OLD_DRAWS_NEW_REFUSES |
| SC-28 | cube of x | BOUND_LOCAL_FRAME CUBOID | REFUSED — identity:SEMANTIC_TYPE_MISMATCH, representation:NO_REGISTERED_RULE | OLD_DRAWS_NEW_REFUSES |
| SC-29 | two cube | UNBOUND CUBOID (CONFLICTING_PARAMETERS) | REFUSED — identity:INSUFFICIENT_EVIDENCE, representation:AMBIGUOUS | BOTH_REFUSE_DIFFERENT_REASON |
| SC-30 | bloch sphere | UNBOUND SPHERE (PARAMETERS_NOT_IN_SOURCE) | REPRESENTATION SPHERE — identity:SEMANTIC_TYPE_MISMATCH | NEW_ADMITS_OLD_REFUSES |
| SC-31 | sphere of influence | BOUND_LOCAL_FRAME SPHERE | REFUSED — identity:SEMANTIC_TYPE_MISMATCH, representation:NO_REGISTERED_RULE | OLD_DRAWS_NEW_REFUSES |
| SC-32 | unit sphere | BOUND_LOCAL_FRAME SPHERE | REFUSED — identity:INSUFFICIENT_EVIDENCE, representation:AMBIGUOUS | OLD_DRAWS_NEW_REFUSES |
| SC-33 | unit sphere | BOUND_LOCAL_FRAME SPHERE | REFUSED — identity:DIMENSION_MISMATCH, identity:SEMANTIC_TYPE_MISMATCH, representation:NO_REGISTERED_RULE | OLD_DRAWS_NEW_REFUSES |
| SC-33 | S^3 | UNBOUND SPHERE (DIMENSION_MISMATCH) | REFUSED — the old binder made a separate figure for a mention the new gate resolves to an existing referent (appositive notation or a shared symbol) | OLD_SPLITS_ONE_REFERENT |
| SC-39 | sphere | UNBOUND SPHERE (CONFLICTING_PARAMETERS) | REFUSED — identity:INSUFFICIENT_EVIDENCE, representation:AMBIGUOUS | BOTH_REFUSE_DIFFERENT_REASON |
| SC-40 | cylinder | UNBOUND CYLINDER (INVALID_PARAMETERS) | REFUSED — identity:INSUFFICIENT_EVIDENCE, representation:AMBIGUOUS | BOTH_REFUSE_DIFFERENT_REASON |
| SC-44 | sphere / S | BOUND_LOCAL_FRAME SPHERE | REFUSED — identity:INSUFFICIENT_EVIDENCE, representation:AMBIGUOUS | OLD_DRAWS_NEW_REFUSES |
| SC-45 | sphere | BOUND_LOCAL_FRAME SPHERE | REFUSED — identity:INSUFFICIENT_EVIDENCE, representation:AMBIGUOUS | OLD_DRAWS_NEW_REFUSES |
| SC-45 | sphere | MERGED_BY_VALUE_INTO_primitive-1 SPHERE | REFUSED — identity:INSUFFICIENT_EVIDENCE, representation:AMBIGUOUS | OLD_DRAWS_NEW_REFUSES |
| W-B1 | nilpotent cone | BOUND_LOCAL_FRAME CONE | REFUSED — identity:SEMANTIC_TYPE_MISMATCH, representation:NO_REGISTERED_RULE | OLD_DRAWS_NEW_REFUSES |
| W-A3 | nilpotent cone / cone | UNBOUND CONE (PARAMETERS_NOT_IN_SOURCE) | REFUSED — identity:SEMANTIC_TYPE_MISMATCH, representation:NO_REGISTERED_RULE | BOTH_REFUSE_DIFFERENT_REASON |
| W-A3 | cone | UNBOUND CONE (INCOMPLETE_PARAMETERS) | REFUSED — the old binder made a separate figure for a mention the new gate resolves to an existing referent (appositive notation or a shared symbol) | OLD_SPLITS_ONE_REFERENT |
| W-B3 | geometric cone | UNBOUND CONE (INCOMPLETE_PARAMETERS) | IDENTITY_NOT_BUILDABLE CONE — buildability:MISSING_PARAMETER | BOTH_REFUSE_DIFFERENT_REASON |
| W-S1 | cone | UNBOUND CONE (INCOMPLETE_PARAMETERS) | REFUSED — identity:INSUFFICIENT_EVIDENCE, representation:AMBIGUOUS | BOTH_REFUSE_DIFFERENT_REASON |
| W-S2 | cone | UNBOUND CONE (INCOMPLETE_PARAMETERS) | REFUSED — identity:SCOPE_NOT_ASSERTED, identity:INSUFFICIENT_EVIDENCE, representation:SCOPE_NOT_ASSERTED | BOTH_REFUSE_DIFFERENT_REASON |
| W-S3 | cone | UNBOUND CONE (PARAMETERS_NOT_IN_SOURCE) | REFUSED — identity:SCOPE_NOT_ASSERTED, representation:SCOPE_NOT_ASSERTED | BOTH_REFUSE_DIFFERENT_REASON |
| W-S4 | nilpotent cone | UNBOUND CONE (INCOMPLETE_PARAMETERS) | REFUSED — identity:SEMANTIC_TYPE_MISMATCH, representation:NO_REGISTERED_RULE | BOTH_REFUSE_DIFFERENT_REASON |
| W-P2 | right circular cone | BOUND_LOCAL_FRAME CONE | REFUSED — identity:SCOPE_NOT_ASSERTED, representation:SCOPE_NOT_ASSERTED | OLD_DRAWS_NEW_REFUSES |
| W-P3 | right circular cone | BOUND_LOCAL_FRAME CONE | REFUSED — identity:SCOPE_NOT_ASSERTED, representation:SCOPE_NOT_ASSERTED | OLD_DRAWS_NEW_REFUSES |
| W-U1 | unit sphere | BOUND_LOCAL_FRAME SPHERE | REFUSED — identity:INSUFFICIENT_EVIDENCE, representation:AMBIGUOUS | OLD_DRAWS_NEW_REFUSES |
| W-C1 | sphere | BOUND_LOCAL_FRAME SPHERE | REFUSED — identity:INSUFFICIENT_EVIDENCE, representation:AMBIGUOUS | OLD_DRAWS_NEW_REFUSES |
| W-M2 | lorentz cone | BOUND_LOCAL_FRAME CONE | REFUSED — identity:UNKNOWN, representation:UNKNOWN | OLD_DRAWS_NEW_REFUSES |
| W-O2 | right circular cone | UNBOUND CONE (CONFLICTING_PARAMETERS) | IDENTITY CONE —  | NEW_ADMITS_OLD_REFUSES |
| W-INV1 | solid cylinder | UNBOUND CYLINDER (INVALID_PARAMETERS) | IDENTITY_NOT_BUILDABLE CYLINDER — buildability:INVALID_PARAMETERS | BOTH_REFUSE_DIFFERENT_REASON |
| W-UNIT-MIX | right circular cylinder | BOUND_LOCAL_FRAME CYLINDER | IDENTITY_NOT_BUILDABLE CYLINDER — buildability:UNIT_INCONSISTENT | OLD_DRAWS_NEW_REFUSES |
| W-REF-01 | sphere | UNBOUND SPHERE (PARAMETERS_NOT_IN_SOURCE) | REFUSED — identity:INSUFFICIENT_EVIDENCE, representation:AMBIGUOUS | BOTH_REFUSE_DIFFERENT_REASON |
| W-REF-02 | solid sphere / S | BOUND_LOCAL_FRAME SPHERE | IDENTITY_NOT_BUILDABLE SPHERE — buildability:CONFLICTING_PARAMETERS | OLD_DRAWS_NEW_REFUSES |
| W-REF-04 | nilpotent cone / right circular cone | UNBOUND CONE (PARAMETERS_NOT_IN_SOURCE) | REFUSED — identity:AMBIGUOUS, representation:AMBIGUOUS | BOTH_REFUSE_DIFFERENT_REASON |
| W-R1 | compact simply connected manifold | NO_FIGURE | REPRESENTATION SKETCH:SURFACE_OUTLINE+CONTRACTING_LOOP — identity:SEMANTIC_TYPE_MISMATCH | NEW_ADMITS_OLD_REFUSES |
| W-R4 | periodic orbit | NO_FIGURE | REPRESENTATION SKETCH:CLOSED_ORBIT — identity:SEMANTIC_TYPE_MISMATCH | NEW_ADMITS_OLD_REFUSES |
| TEST-PAPER | cube | BOUND_LOCAL_FRAME CUBOID | REFUSED — identity:INSUFFICIENT_EVIDENCE, representation:AMBIGUOUS | OLD_DRAWS_NEW_REFUSES |
| TEST-PAPER | unit sphere | BOUND_LOCAL_FRAME SPHERE | REFUSED — identity:INSUFFICIENT_EVIDENCE, representation:AMBIGUOUS | OLD_DRAWS_NEW_REFUSES |
| TEST-PAPER | cube | UNBOUND CUBOID (PARAMETERS_NOT_IN_SOURCE) | REFUSED — identity:INSUFFICIENT_EVIDENCE, representation:AMBIGUOUS | BOTH_REFUSE_DIFFERENT_REASON |
| TEST-PAPER | sphere | BOUND_LOCAL_FRAME SPHERE | REFUSED — identity:INSUFFICIENT_EVIDENCE, representation:AMBIGUOUS | OLD_DRAWS_NEW_REFUSES |
| TEST-PAPER | cylinder | UNBOUND CYLINDER (PARAMETERS_NOT_IN_SOURCE) | REFUSED — identity:INSUFFICIENT_EVIDENCE, representation:AMBIGUOUS | BOTH_REFUSE_DIFFERENT_REASON |
| TEST-PAPER | ellipsoid | UNBOUND ELLIPSOID (INCOMPLETE_PARAMETERS) | REFUSED — identity:INSUFFICIENT_EVIDENCE, representation:AMBIGUOUS | BOTH_REFUSE_DIFFERENT_REASON |
| TEST-PAPER | sphere | UNBOUND SPHERE (CONFLICTING_PARAMETERS) | REFUSED — identity:INSUFFICIENT_EVIDENCE, representation:AMBIGUOUS | BOTH_REFUSE_DIFFERENT_REASON |
| TEST-PAPER | cylinder | UNBOUND CYLINDER (INVALID_PARAMETERS) | REFUSED — identity:INSUFFICIENT_EVIDENCE, representation:AMBIGUOUS | BOTH_REFUSE_DIFFERENT_REASON |
| TEST-PAPER | cone | UNBOUND CONE (PARAMETERS_NOT_IN_SOURCE) | REFUSED — identity:INSUFFICIENT_EVIDENCE, representation:AMBIGUOUS | BOTH_REFUSE_DIFFERENT_REASON |
| TEST-PAPER | unit sphere | MERGED_BY_VALUE_INTO_primitive-8 SPHERE | REFUSED — identity:INSUFFICIENT_EVIDENCE, representation:AMBIGUOUS | OLD_DRAWS_NEW_REFUSES |

Difference tally over 83 inputs: BOTH_REFUSE_DIFFERENT_REASON 25, OLD_DRAWS_NEW_REFUSES 34, OLD_IDENTITY_NEW_REPRESENTATION 2, SAME 45, NEW_ADMITS_OLD_REFUSES 6, OLD_SPLITS_ONE_REFERENT 4

### Diagnostics (canonical sphere, sketch panel)

| Input | Code | Severity | Path / term | New gate on the related referents |
|---|---|---|---|---|
| SC-10 | CANONICAL_SPHERE_DISAGREEMENT | LATENT | PRIMITIVE_STAGE | unit sphere: NOT_BOUND INSUFFICIENT_EVIDENCE |
| SC-12 | CANONICAL_SPHERE_DISAGREEMENT | VISIBLE | PROFILE_RENDERER | three-sphere: NOT_BOUND DIMENSION_MISMATCH,SEMANTIC_TYPE_MISMATCH |
| SC-13 | CANONICAL_SPHERE_DISAGREEMENT | VISIBLE | PROFILE_RENDERER | n-dimensional sphere: NOT_BOUND DIMENSION_MISMATCH,SEMANTIC_TYPE_MISMATCH |
| SC-32 | CANONICAL_SPHERE_DISAGREEMENT | LATENT | PRIMITIVE_STAGE | unit sphere: NOT_BOUND INSUFFICIENT_EVIDENCE |
| SC-33 | CANONICAL_SPHERE_DISAGREEMENT | LATENT | PRIMITIVE_STAGE | unit sphere: NOT_BOUND DIMENSION_MISMATCH,SEMANTIC_TYPE_MISMATCH |
| SC-33 | SKETCH_DISAGREEMENT | VISIBLE | MANIFOLD | closed three-dimensional manifold:  INSUFFICIENT_EVIDENCE |
| SC-46 | SKETCH_DISAGREEMENT | VISIBLE | MANIFOLD | compact manifold/M:  REPRESENTATION_CONTRADICTS_SOURCE |
| SC-47 | SKETCH_DISAGREEMENT | VISIBLE | ORBIT | orbit of x:  UNKNOWN |
| W-U1 | CANONICAL_SPHERE_DISAGREEMENT | LATENT | PRIMITIVE_STAGE | unit sphere: NOT_BOUND INSUFFICIENT_EVIDENCE |
| W-R3 | SKETCH_DISAGREEMENT | VISIBLE | MANIFOLD | compact manifold:  INSUFFICIENT_EVIDENCE |
| W-R4 | SKETCH_AGREES | INFO | ORBIT | periodic orbit:   |
