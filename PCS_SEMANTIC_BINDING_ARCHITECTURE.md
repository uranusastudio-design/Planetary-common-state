# PCS Semantic Binding Architecture — Phase 2 (挑食: analyse / design / adversarial test design)

- **Baseline:** repository at `8bb39fc` (Phase 1 commit on `claude/laughing-feynman-14214u`; production code identical to `89c6e08`), and `PCS_SYSTEM_AUDIT.md`.
- **Mode:** design only. No production code was modified. No test was modified. No primitive was reopened.
- **Status of this document:** a proposal for human review. Nothing here is VALIDATED, PROVEN or FROZEN.

Tags, as in Phase 1:

| Tag | Meaning |
|---|---|
| **[SRC]** | What a repository file says or does, with path and line. |
| **[RUN]** | What I observed by executing repository code in this session. |
| **[INF]** | My inference. |
| **[PROP]** | A design proposal. It is not existing behaviour. |

Proposed changes are numbered `AC-01…AC-14` in a change register (§D.3). Every change there lists CURRENT BEHAVIOR, PROPOSED BEHAVIOR, WHY, AFFECTED MODULES and FAILURE IF NOT CHANGED. The other sections refer to these IDs.

> **A note on my own knowledge.** The sense labels in this document (for example, "a nilpotent cone is an algebraic variety", "a cylinder set is a measure-theoretic set") are my mathematical knowledge. That makes them MODEL_INFERENCE and not repository evidence. The corpus in §M is built so that its **invariant** columns (what must never bind) follow from the brief's rules alone. The **sense** columns are informational and need human review.

---

## A. Problem statement

[SRC/RUN, Phase 1 SB-01…SB-07, plus new probes in this phase] The PCS paper pipeline can turn the *occurrence of a word* into a *drawn geometric primitive* with apparently sourced provenance. It does this in at least five places. The general defect is that six things which should be separate decisions are fused into one or two regex steps:

```
TERM_MATCH  ⇒  SEMANTIC_IDENTITY  ⇒  EVIDENCE STATUS  ⇒  GEOMETRY BINDING  ⇒  BUILDABILITY  ⇒  DRAWN
```

Instances of this defect are listed below. They illustrate the class; they are not the class.

| Class instance | Observed | Where |
|---|---|---|
| A modifier that changes the sense is ignored | "nilpotent cone … r = 3 and h = 4" → 05 Cone `BOUND_LOCAL_FRAME` | `pcs-primitive-source-binding.js:76-82` |
| A proper-name construction is ignored | "Hilbert cube has side 1" → 03 Cuboid; "Riemann sphere of radius 1 …" → 01 Sphere `BOUND` | same |
| A different branch of mathematics is ignored | "cylinder set … r = 2, h = 3" → 04 Cylinder; "the cube of x … side 2" → 03 Cuboid ([RUN] this phase) | same |
| A local definition is ignored | "Let C be the nilpotent cone. The cone C has radius 2 and height 3." → 05 Cone `BOUND_LOCAL_FRAME` ([RUN] this phase) | same |
| A supposition is drawn as a paper object | "Suppose K is a cone of radius 1 and height 2; we derive a contradiction." → 05 Cone `BOUND_LOCAL_FRAME` ([RUN] this phase) | same |
| A PCS convention is reported as a source conflict | A cone with base (0,0,0) and apex (2,0,0), where h = 2 is exactly consistent, is refused `CONFLICTING_PARAMETERS "not h apart along +z"` ([RUN] this phase) | `pcs-primitive-source-binding.js` `readCone` |
| Value equality is treated as fact identity | "radius 5 m" and "radius 5 mm" → one figure, unit `m` ([RUN]); AU and pc become `unit: null` | `:85`, `:336` |
| A lexical hit is labelled a source statement | Every analyser regex hit is `EXPLICIT`, with the rationale "Source explicitly supports X" | `research-workspace.js:405-409` |
| One module's correct refusal is overridden downstream | "three-sphere S^3": the binder refuses it (`DIMENSION_MISMATCH`), but the adapter marks it `SPHERE CANONICAL`, and [RUN] `canRender3D(profile) === true`. The profile renderer then draws 320 points of 01 Sphere labelled "CANONICAL MATHEMATICAL REPRESENTATION". | `pcs-production-unification.js:198`; `pcs-math-profile.js:527-537`; `pcs-math-renderer-3d.js:196-199`; `pcs-generic-model-space.js:384-390` |
| A representation asserts a property the source denies | "M is not simply connected" → MANIFOLD → contracting-loop figure `DRAWN` | `pcs-representation-binding.js:86` |

The task is to prevent this **class**. A per-phrase blacklist is explicitly out of scope (brief §14).

---

## B. Current runtime path

### B.1 Call graph (traced in this phase)

```
research-workspace-runtime.js
 buildUnifiedGraph(artifact)                                              [:42-56]
  ├─ pipeline.buildUnifiedProductionGraph(artifact, Core.buildResearchGraph)   [:44]
  │   (pcs-production-unification.js:326)
  │   ├─ extractSourceNumericDatasets(artifact)
  │   ├─ buildBaseGraph = Core.buildResearchGraph
  │   │    └─ buildMathematicalRepresentationProfile  ← regex detector #1 (objects / spaces / … / dimensionality)
  │   │       every hit: status "EXPLICIT", rationale "Source explicitly supports X"
  │   │    └─ pcs-math-structure-bridge → Tier-1 relations, Tier-2 matrices (SUPPORT_STATUS + CONTEXT_SCOPE)
  │   ├─ adaptProductionMathematicalRepresentation(math)  ← "SPHERE" term ⇒ SPHERE CANONICAL + x,y,z axes
  │   ├─ buildPhenomenonProfilesV2  ← regex detector #3 (phenomenon families)
  │   ├─ bindSourcePrimitives(sourceText)  ← regex detector #2 (shape words) + sentence-window numbers
  │   ├─ bindPointClouds / mergeBindings  ← CSV / contract (declared columns)
  │   ├─ buildStructuralScientificFiguresV1  ← gate: FIGURE_ELIGIBLE_SUPPORT for matrices only
  │   └─ buildDataScientificFiguresV1, routeRendererCapabilities, integrated model, …
  └─ alignArtifactWithCorpus(artifact, corpus)   (pcs-formula-wiring.js)        [:48-50]
        attached as graph.formulaAlignment; the comment says "nothing here decides whether a figure may be drawn"

research-workspace-runtime.js renderPipelineFigures(graph)                      [:1054-1100]
  └─ figuresForProfile(graph.mathematicalRepresentation)   ← capability probe, drawn in the "SKETCH PIPELINE" panel
       traceRepresentation → bindingFor (pcs-representation-binding.js) → buildSketch → renderSketchSvg

pcs-generic-model-space.js renderProductionMathematical(graph)                  [:347-392]
  precedence cascade (first producer that has output wins):
   1. graph.primitiveFigures.counts.bound > 0  → createPrimitiveScene   status "SOURCE PRIMITIVES · n DRAWN FROM SOURCE PARAMETERS"
   2. graph.s5ScientificFigures.length > 0     → createStructuralScientificFiguresView  status "… SOURCE-SUPPORTED ONLY"
   3. canRender3D(graph.mathematicalRendererProfile) → createRenderer (SPHERE_POINTS from 01 Sphere)  "RENDERER ADAPTER ACTIVE"
   4. otherwise "NOT RENDERABLE FROM SOURCE"

NOT on any runtime path (test-only importers, repo-wide grep):
   decideFigures (pcs-figure-decision.js), buildLicensedFigure (pcs-licensed-figure.js),
   validateFigureEvidence / evidenceCoverage / separateClaimFromRepresentation (pcs-figure-evidence-validator.js)
```

**Correction to Phase 1.** Phase 1 (SB-06) said the gated path was absent from the runtime. More precisely: *formula alignment* does run at runtime (`research-workspace-runtime.js:48-50`). What never runs at runtime is *the decision and the licensed build*.

### B.2 Admission rules that exist today (independent, and able to disagree)

| # | Rule | Location | Input | On runtime path |
|---|---|---|---|---|
| G1 | `decideOne`: support ≥ EXPLICIT, licensable scope, corpus verification / locator / quality, bound variables | `pcs-figure-decision.js` | formula alignment × corpus affordance | **no** |
| G2 | `FIGURE_ELIGIBLE_SUPPORT` = {EXPLICIT, DERIVED} | `pcs-structural-scientific-figures.js:66-68`, `:203-207` | matrix structure records | yes (matrices only; the FUNCTION_EQUATION_SYSTEM figure is ungated, at `:186-195`) |
| G3 | BOUND / BOUND_LOCAL_FRAME / UNBOUND | `pcs-primitive-source-binding.js` | shape word + sentence numbers | yes |
| G4 | Contract validator + point-cloud binder (declared columns, units, order) | `pcs-scientific-artifact-contract.js`, `pcs-point-cloud-binding.js` | declared data | yes |
| G5 | Trace stages DETECTED / BOUND / BUILT / DRAWN | `pcs-figure-pipeline.js` | analyser term | yes (probe; it says `supportLevel: UNSUPPORTED`) |
| G6 | `canRender3D` (CANONICAL sphere or ≥3 dims) | `pcs-math-profile.js:527-537` | adapter profile | yes |
| G7 | `renderSketchSvg` refuses a sketch without a limitation | `pcs-geometry-svg.js` (per the comment at `pcs-figure-pipeline.js:40-43`) | sketch | yes |
| G8 | `validateFigureEvidence`: 8 conditions | `pcs-figure-evidence-validator.js` | figure payload | **no** |

[INF] G3 and G6 disagree on the same sentence (S^3). G5 draws what G1 would refuse. The cascade in `renderProductionMathematical` resolves disagreements by *precedence*, not by evidence.

### B.3 Evidence vocabularies that exist today

| Vocabulary | Values | Location | What "EXPLICIT" means there |
|---|---|---|---|
| Analyser detection status | EXPLICIT, STRONG_PATTERN, MIXED, UNKNOWN, HUMAN_REVIEW, PROVIDER_METADATA | `research-workspace.js:13` | "a regex matched" |
| Math-structure `SUPPORT_STATUS` | EXPLICIT, DERIVED, INFERRED, UNSUPPORTED | `pcs-math-structure-schema.js:44-49` | "written in the paper" (for a relation) |
| Math-structure `CONTEXT_SCOPE` | GLOBAL_DEFINITION, SECTION_ASSUMPTION, THEOREM_HYPOTHESIS, PROPOSITION_HYPOTHESIS, PROOF_LOCAL, DERIVED_RESULT | `pcs-math-structure-schema.js:56-63` | — |
| Figure-validator `SUPPORT` | same four values | `pcs-figure-evidence-validator.js:21-26` | "stated by the source text or a formula" |
| Source `PROVENANCE` (source kind) | PAPER_EVIDENCE, REFERENCE_GEOMETRY, …, PCS_DERIVED_SKETCH, PCS_ANALOGY, SIMULATION, OBSERVATION, UNKNOWN | `pcs-source-classification.js:11-21` | — |
| Corpus provenance | REFERENCE_TEXT, PAPER_EVIDENCE, MODEL_ASSERTED | `pcs-formula-corpus.js:39-46` | — |
| Binder parameter `source` | EXPLICIT, DERIVED_FROM_DIAMETER, DEFINITION_UNIT, DERIVED_FROM_BASE_CENTER, DERIVED_FROM_VERTEX, ORIGIN_STATED | `pcs-primitive-source-binding.js` | "a number was found in the sentence window" |
| Continuity evidence states | 12 states + forbidden equalities | `PCS_CONTINUITY/00_PROTOCOL/EVIDENCE_STATES.md` | — |

The same word "EXPLICIT" carries three different meanings: *regex matched*, *written as a relation*, and *a number appears nearby*.

---

## C. Failure mechanism

Each mechanism below is independent. Each one alone suffices to produce a false binding. They are ordered from the source toward the screen.

| ID | Mechanism | Evidence | Instances |
|---|---|---|---|
| FM-1 | **Head-noun matching.** Only the head noun is matched; pre-modifiers (nilpotent, light, convex, tangent, Hilbert, Riemann, celestial) and post-modifiers ("of influence", "set") are never part of the term. | `SHAPES` `:76-82` matches `\bcones?\b`; no noun-phrase extraction exists | SB-01 cases |
| FM-2 | **Primitive type is assigned at match time.** The figure record is typed `primitive: "CONE"` before anything asks what the object is. The only refusal vocabulary is therefore *buildability* vocabulary (`PARAMETERS_NOT_IN_SOURCE`, `INCOMPLETE_PARAMETERS`). | `mentions()` → `READERS[m.primitive]` | "light cone" → `CONE / PARAMETERS_NOT_IN_SOURCE`, enshrined by `pcs-primitive-source-binding.test.mjs:153` |
| FM-3 | **No referent.** There is no notion of "the object C" across sentences, so definitions ("Let C be …") and coreference ("the cone C") are invisible. | Per-sentence processing (`sentences()`) | "Let C be the nilpotent cone. The cone C has radius 2 …" → bound |
| FM-4 | **Parameter attachment by proximity.** Any `r = …` or `radius …` between the previous shape word and the next is taken as this shape's parameter. | `bindSourcePrimitives` chunking `:307-312`; `RADIUS` / `HEIGHT` patterns | "nilpotent cone has dimension 2 and r = 3 and h = 4"; "the ball of radius 1 bounded by a sphere" gives the ball's radius to the sphere |
| FM-5 | **No scope.** Suppositions, hypotheses, negations and counterfactuals are treated as assertions about the paper's objects. `CONTEXT_SCOPE` exists but the binder does not use it. | `pcs-math-structure-schema.js:56` (exists) vs binder (unused) | "Suppose K is a cone …"; test-paper sentence 12 "cannot both be true" |
| FM-6 | **"EXPLICIT" is kind-less.** A term occurrence and an identity assertion share one status field, so a TERM claim is read downstream as a TYPE claim. | `research-workspace.js:405-409`; adapter `:198` reads the objects set | S^3 → CANONICAL sphere |
| FM-7 | **Many producers, no single gate; a precedence cascade.** Any producer with output reaches DRAWN. A refusal in one producer does not bind the others. | §B.2; `renderProductionMathematical` | S^3 (G3 refuses, G6 draws) |
| FM-8 | **Capability is read as authorization.** "AVAILABLE" means "the probe can draw this term", but the panel shows it for the paper. | `research-workspace.js:16-19`, `pcs-figure-pipeline.js:67-75`, runtime `:1068-1074` | MANIFOLD, ORBIT, TRAJECTORY sketches |
| FM-9 | **Value-only fact identity.** The dedup key omits units and referent; the unit list is closed and silently drops unknown units. | `:85`, `:336` | 5 m ≡ 5 mm; AU → null |
| FM-10 | **A PCS assumption is treated as a source constraint.** The primitive's local convention (axis along +z) is used to judge the source's statement. | `readCone` conflict check | apex at (2,0,0) refused |
| FM-11 | **A representation writes back into identity.** The canonical S² renderer is selected *because* the object was typed SPHERE, and it is labelled "CANONICAL" instead of as a representation. | `pcs-math-renderer-3d.js:8,531-533` | S^3, Bloch sphere, "unit sphere … surface topology" |

---

## D. Proposed layer architecture

### D.1 Is the brief's layering appropriate?

The brief proposes:

```
SOURCE → TERM DETECTION → SEMANTIC CLASSIFICATION → EVIDENCE CLASSIFICATION
       → GEOMETRY BINDING DECISION → BUILDABILITY → PRIMITIVE → PROJECTION / REPRESENTATION
```

The repository evidence supports this direction, with **five refinements**:

1. **Evidence is not a stage; it is an attribute of every claim at every stage.** [INF] Semantic classification itself needs evidence. "Let C be a right circular cone" (source definition) and "the lexicon says 'cone' usually means a solid" (inference) must produce differently-supported identity claims. If evidence were classified only *after* semantics, the semantic layer would be unsupported by construction. That is FM-6 again. The repo already models evidence this way for relations: `pcs-math-structure-schema.js` attaches `support_status` and `context_scope` to every provenance record.
2. **A REFERENT layer is required between terms and semantics** (FM-3). Semantic identity belongs to an *object* ("C", "the sphere in §2"), not to a *mention*. Definitions, coreference, symbols and scope attach to the referent.
3. **Scope must be settled before binding** (FM-5). This re-uses `CONTEXT_SCOPE`.
4. **Binding has two branches: IDENTITY and REPRESENTATION** (§J). They are different claims with different authorities, and must not share a status value.
5. **Placement is separate from buildability.** Today `BOUND_LOCAL_FRAME` mixes "what is it" with "where is it" (FM-10). A cone can be fully buildable yet not placeable in a shared frame, for example because its axis is not +z and the scene only supports similarity transforms (`pcs-primitive-scene.js` header).

### D.2 Proposed layers [PROP]

```
L0  SOURCE              artifact, pages, spans; immutable; one id per span
     │  every layer below emits CLAIMS; every claim carries EVIDENCE (§E)
L1  MENTION / TERM      lexical: full noun phrase (pre-/post-modifiers), symbol notation (S^k, ℝ^n)
                        → claims of kind TERM            (origin STATED; never implies type)
L2  REFERENT            definitions, symbol bindings, coreference, scope, negation
                        → kinds DEFINITION, RELATION, EQUATION, SCOPE
L3  SEMANTIC IDENTITY   sense of each referent: KNOWN | AMBIGUOUS | UNKNOWN
                        → kind TYPE; origin STATED (source definition) or INFERRED(method)
═══ AUTHORITATIVE GATE (one module, one call; §K) ═════════════════════════════════
L4  BINDING DECISION    IDENTITY(P) | REPRESENTATION(P, rule) | REFUSED(reason)
                        requires L3 compatible with the realization of P (incl. dimension)
L5  BUILDABILITY        evaluated only if L4 ≠ REFUSED:  BUILDABLE | NOT_BUILDABLE(reason)
                        parameters with provenance (§I)
L6  PLACEMENT           PLACED | LOCAL_FRAME | REFERENCE_AMBIGUOUS; assumptions listed
═══════════════════════════════════════════════════════════════════════════════════
L7  PRIMITIVE           the frozen constructors sphere(), ellipsoid(), cuboid(), cylinder(), cone(),
                        point cloud, curve …  — UNCHANGED
L8  PROJECTION / VIEW   renderers accept only objects carrying a gate decision id — otherwise UNCHANGED
```

The primitive layer (L7) is untouched. 05 Cone keeps meaning the canonical geometric cone. Every "which kind of cone" distinction lives in L1–L4.

### D.3 Change register

Each entry has five fields: CURRENT, PROPOSED, WHY, AFFECTED MODULES, FAILURE IF NOT CHANGED.

**AC-01 — Full-phrase term extraction.**
- CURRENT: The head noun is matched with a regex in two separate detectors (`SHAPES` in the binder; `objectRules` in `research-workspace.js`).
- PROPOSED: A single L1 extractor returns the whole noun phrase: pre-modifiers, proper-name modifiers, post-modifiers, symbol, and span. The two detectors are replaced by one consumer of it.
- WHY: FM-1. Two detectors already disagree (FM-7).
- AFFECTED MODULES: `pcs-primitive-source-binding.js`, `research-workspace.js` (`objectRules`); new L1 module.
- FAILURE IF NOT CHANGED: Every new modifier ("Lorentz cone", "Bloch sphere", "Stiefel …") is a new false binding. Fixing each one is the blacklist the brief forbids.

**AC-02 — Claim/evidence schema with a mandatory kind.**
- CURRENT: `EXPLICIT` carries no kind (FM-6).
- PROPOSED: Every claim is `{kind, origin, scope, span…}` (§E). A claim supports only its own kind.
- WHY: FM-6. It is what lets "the word occurs" differ from "the source says it is a Euclidean cone".
- AFFECTED MODULES: new schema module; later every producer.
- FAILURE IF NOT CHANGED: Downstream code keeps reading term hits as identities, as with the S^3 canonical sphere.

**AC-03 — Referent layer.**
- CURRENT: None; processing is per sentence (FM-3).
- PROPOSED: Referents carry their definitions, symbol, coreferring mentions and scope.
- WHY: FM-3, FM-5.
- AFFECTED MODULES: new; it re-uses scope detection from `pcs-math-relation-extraction.js:58-85`.
- FAILURE IF NOT CHANGED: "Let C be the nilpotent cone … C has radius 2" keeps binding.

**AC-04 — Sense registry with default deny.**
- CURRENT: A word implies a primitive.
- PROPOSED: A registry of senses. Each sense declares its geometric realization, or none. IDENTITY binding requires a KNOWN sense *with* a realization. Anything else cannot bind, and that includes senses the registry does not know.
- WHY: This solves the class without a blacklist. Safety comes from the absence of a positive entry, not from the presence of a negative one.
- AFFECTED MODULES: new registry module (data), gate.
- FAILURE IF NOT CHANGED: Unbounded false positives.

**AC-05 — Semantics before buildability.**
- CURRENT: Buildability reasons are the only refusal reasons (FM-2).
- PROPOSED: L5 is evaluated only after L4 authorizes a binding. Otherwise buildability is `NOT_EVALUATED`.
- WHY: FM-2, brief §6.
- AFFECTED MODULES: binder `READERS`, gate.
- FAILURE IF NOT CHANGED: A "light cone" is shown as a cone missing its radius. That tells the reader it *is* a cone.

**AC-06 — Explicit parameter attachment.**
- CURRENT: Proximity attachment (FM-4).
- PROPOSED: A parameter is STATED for referent R only through an explicit syntactic or symbolic attachment (§I.2). Proximity yields at most INFERRED(PROXIMITY), which cannot satisfy a required parameter.
- WHY: FM-4.
- AFFECTED MODULES: binder `RADIUS` / `HEIGHT` / `SIDE` readers, new L2.
- FAILURE IF NOT CHANGED: Numbers from unrelated equations become radii.

**AC-07 — Scope-aware binding.**
- CURRENT: Scope is ignored by the binder (FM-5).
- PROPOSED: Referents in THEOREM_HYPOTHESIS, PROPOSITION_HYPOTHESIS, PROOF_LOCAL, negated or counterfactual scope are not bound as the paper's objects, unless a policy allows a scoped, labelled figure (open question Q-4).
- WHY: FM-5. It is consistent with G1's `LICENSABLE_SCOPES` (`pcs-figure-decision.js:69`).
- AFFECTED MODULES: binder, gate, `pcs-math-relation-extraction.js` scope detection (re-use).
- FAILURE IF NOT CHANGED: Objects a proof supposes in order to reach a contradiction are drawn as the paper's objects.

**AC-08 — Units as part of the fact.**
- CURRENT: Closed unit list; the dedup key omits the unit (FM-9).
- PROPOSED: The parameter record keeps the verbatim unit text and a normalized unit or `UNRECOGNIZED`. Fact identity includes the referent and the unit (§I).
- WHY: FM-9.
- AFFECTED MODULES: binder `UNIT`, `first()`, the dedup key; `pcs-primitive-scene.js` card and shared-scene fit.
- FAILURE IF NOT CHANGED: 5 m ≡ 5 mm; astronomical sizes become unitless.

**AC-09 — Assumptions as a separate origin.**
- CURRENT: The +z convention is used as a source constraint (FM-10).
- PROPOSED: PCS conventions (axis orientation, local frame, conventional radius, ambient ℝ³) are ASSUMED claims. They are visible, and never produce a source CONFLICT.
- WHY: FM-10.
- AFFECTED MODULES: `readCone`, placement.
- FAILURE IF NOT CHANGED: Valid source statements are reported as self-contradictory.

**AC-10 — IDENTITY versus REPRESENTATION.**
- CURRENT: One status (BOUND), and "CANONICAL" is used as if it were identity (FM-11).
- PROPOSED: Two binding kinds. A REPRESENTATION carries a rule, an authority, a correspondence and its losses (§J). It never writes back into L3.
- WHY: FM-11, brief §8.
- AFFECTED MODULES: adapter `:198-216`, `pcs-math-renderer-3d.js` labels, `pcs-representation-binding.js`.
- FAILURE IF NOT CHANGED: Every depiction is read as a claim of identity.

**AC-11 — One authoritative gate.**
- CURRENT: Eight admission rules and a precedence cascade (FM-7).
- PROPOSED: One gate module is called once. The other rules become *evidence providers* that return findings and never a final status (§K).
- WHY: FM-7.
- AFFECTED MODULES: `pcs-production-unification.js`, `pcs-generic-model-space.js`, runtime, `pcs-figure-pipeline.js`, `pcs-structural-scientific-figures.js`, `pcs-math-profile.js`.
- FAILURE IF NOT CHANGED: A refusal in one module is undone by another.

**AC-12 — Capability is not authorization.**
- CURRENT: "AVAILABLE" is displayed per paper (FM-8).
- PROPOSED: `capability` (can PCS draw this kind?) and `authorization` (does this source license it?) become separate fields, and the UI shows authorization.
- WHY: FM-8.
- AFFECTED MODULES: `research-workspace.js` capability table (generated), runtime panel, `pcs-figure-pipeline.js`.
- FAILURE IF NOT CHANGED: Probe sketches read as the paper's figures.

**AC-13 — Contradiction check for representations.**
- CURRENT: The representation rule's implied properties are never compared with the source.
- PROPOSED: Every representation rule lists what it `asserts` (the precedent is `pcs-licensed-figure.js` `asserts` / `limitations`). A STATED source claim that contradicts an assertion refuses the representation.
- WHY: The contracting-loop picture for a manifold the source says is not simply connected.
- AFFECTED MODULES: `pcs-representation-binding.js`, gate.
- FAILURE IF NOT CHANGED: Pictures contradict their source.

**AC-14 — Dimension check at the sense–primitive boundary, consistent across modules.**
- CURRENT: Only the binder checks dimension; the adapter and the analyser do not.
- PROPOSED: Each sense declares its intrinsic and ambient dimension (possibly symbolic, e.g. `k`, `n`). The gate compares that with the primitive's `*_SPEC.dimensions`.
- WHY: The S^3 conflict (L-03 in Phase 1).
- AFFECTED MODULES: adapter, `research-workspace.js` dimensionality, gate.
- FAILURE IF NOT CHANGED: S^3 is drawn as S².

---

## E. Source evidence contract

### E.1 What should "EXPLICIT" mean?

[PROP] **"EXPLICIT" should be retired as a free-standing status.** It should be replaced by two orthogonal fields: *what kind of claim* and *who asserts it*.

"The word cone occurs" and "the source explicitly supports a geometric cone" then become different values in the **kind** field:

```
TERM(cone, span)   origin STATED        — the source uses the word
TYPE(r, EUCLIDEAN_CONE_SOLID)           — a separate claim, which must carry its own origin
```

No rule may produce a TYPE claim from a TERM claim with origin STATED. A TYPE claim is STATED only if the source contains a span that asserts the type, i.e. a definition. Otherwise it is INFERRED, with a method.

### E.2 Claim record [PROP]

```js
Claim = {
  claim_id,                     // stable: hash(artifact_id, kind, span, subject, payload)
  kind,                         // TERM | DEFINITION | TYPE | PARAMETER | EQUATION | RELATION | SCOPE | REPRESENTATION_DIRECTIVE
  subject,                      // referent_id (null for TERM)
  payload,                      // kind-specific, e.g. {name:"radius", value, unit…} for PARAMETER
  origin,                       // STATED | DERIVED | INFERRED | ASSUMED
  method,                       // required unless STATED: rule id / LEXICON / NOTATION / PROXIMITY / CONTEXT / STATISTICAL / LLM / PCS_CONVENTION
  inputs,                       // DERIVED/INFERRED: claim_ids used
  scope,                        // CONTEXT_SCOPE value + NEGATED | COUNTERFACTUAL | QUOTED (see L.3)
  span: { artifact_id, page, section, start, end, text },   // STATED: required; others: null or the inputs' spans
  source_kind,                  // existing PROVENANCE (PAPER_EVIDENCE, …, OBSERVATION) — kept as-is
  producer, producer_version,   // which module / version emitted it
}
```

### E.3 Minimal vocabulary and its mapping to the brief's candidates

The brief suggested nine names. [PROP] They reduce to **8 kinds × 4 origins**. One of the nine is not an evidence status at all.

| Brief candidate | Proposed encoding | Note |
|---|---|---|
| EXPLICIT_TERM | kind TERM, origin STATED | Never sufficient for binding |
| EXPLICIT_DEFINITION | kind DEFINITION, origin STATED | The only STATED route to a TYPE claim |
| EXPLICIT_EQUATION | kind EQUATION, origin STATED | "r = 3" is an equation about the symbol r. It is not a radius until attached (§I.2). |
| EXPLICIT_PARAMETER | kind PARAMETER, origin STATED | Requires an attachment span linking value to referent |
| EXPLICIT_RELATION | kind RELATION, origin STATED | Existing Tier-1 relations map here |
| DERIVED_FROM_SOURCE | origin DERIVED + `method` = a named deterministic rule + `inputs` | Diameter→radius, B + h/2 → C, "unit" → r = 1 |
| MODEL_INFERENCE | origin INFERRED + `method` | This includes **the PCS sense lexicon**: it is PCS knowledge, not source. Also regex patterns, proximity and any ML/LLM. |
| PCS_ASSUMPTION | origin ASSUMED + `method: PCS_CONVENTION` | +z axis, local frame, ambient ℝ³, conventional radius |
| PCS_REPRESENTATION | **not an evidence status.** It is a separate object type (§J) that *references* claims. | Putting a representation into the evidence ladder would let a drawing count as evidence |

Why four origins and not three? The brief's triad SOURCE_EVIDENCE / MODEL_INFERENCE / PCS_REPRESENTATION maps onto STATED+DERIVED / INFERRED / (representation object). ASSUMED is needed as its own origin because PCS conventions are neither source evidence nor inference *about the source*. FM-10 is exactly an ASSUMED claim treated as STATED.

### E.4 Normative rules [PROP]

- **E-R1 (no kind promotion):** a claim supports only claims of its own kind. Cross-kind support happens only through a rule that emits a *new* claim with origin DERIVED or INFERRED and names its inputs.
- **E-R2 (origin is monotone):** a claim computed from inputs has an origin no stronger than its weakest input (STATED > DERIVED > INFERRED; ASSUMED is incomparable and always shown).
- **E-R3 (repetition is not evidence):** the number of mentions, the number of matching heuristics, and agreement between models never raise origin. This is consistent with `EVIDENCE_STATES.md` ("MULTIPLE_AI_AGREEMENT ≠ INDEPENDENT_VALIDATION").
- **E-R4 (existing vocabularies map; nothing is re-labelled upward):**

  | Existing value | Maps to |
  |---|---|
  | Analyser EXPLICIT | TERM / STATED |
  | Analyser STRONG_PATTERN | TERM / INFERRED(PATTERN) |
  | `SUPPORT_STATUS` EXPLICIT (Tier 1) | RELATION or EQUATION / STATED |
  | `SUPPORT_STATUS` DERIVED | DERIVED |
  | `SUPPORT_STATUS` INFERRED | INFERRED |
  | Corpus MODEL_ASSERTED | INFERRED(MODEL) |
  | Binder DERIVED_FROM_* | DERIVED (with a rule id) |
  | Binder DEFINITION_UNIT | DERIVED(rule UNIT_MEANS_RADIUS_1), given the input TERM "unit" |
  | Binder `EXPLICIT` parameter | PARAMETER / STATED **only if** an attachment exists; otherwise INFERRED(PROXIMITY) |

---

## F. Semantic identity contract

### F.1 Record [PROP]

```js
SemanticIdentity = {
  referent_id,
  status,                       // KNOWN | AMBIGUOUS | UNKNOWN
  sense_id,                     // when KNOWN: an id from the sense registry
  candidates,                   // when AMBIGUOUS: [{sense_id, supporting_claim_ids, opposing_claim_ids}]
  type_claim_ids,               // the TYPE claims that decided it (each with its own origin)
  basis,                        // SOURCE_DEFINITION | LEXICON | NOTATION | CONTEXT | MODEL — the strongest basis used
  conflicts,                    // STATED claims that contradict the decided sense
  registry_version,
}
```

`UNKNOWN` is a result, not a failure. It is never replaced by a guess (brief §4).

### F.2 Sense registry (PCS knowledge; every entry is INFERRED(LEXICON)) [PROP]

The registry is a **positive list**. Each entry declares:

```js
Sense = {
  sense_id,                     // e.g. "GEOM.CONE.RIGHT_CIRCULAR_SOLID"
  surface_forms,                // full noun phrases, multilingual: ["cone", "right circular cone", "circular cone", "圓錐", "圓錐體"]
  allowed_modifiers,            // modifiers that preserve this sense: ["right", "circular", "solid"]
  realization,                  // { kind: "PRIMITIVE", primitive: "3D.PRIMITIVE.CONE", intrinsic: 3, ambient: 3,
                                //   parameters: ["radius", "height"], reference_points: ["C", "B", "V"] }
                                // | { kind: "REPRESENTATION_ONLY", rules: [...] } | { kind: "NONE" }
  disambiguators,               // claim patterns that support or oppose this sense (e.g. an attached "radius")
  note,
}
```

Illustrative entries. The sense labels are [INF] and must be reviewed by a person; the *mechanism* does not depend on them.

| sense_id | Surface forms | Realization |
|---|---|---|
| GEOM.SPHERE.EUCLIDEAN_ROUND | sphere, round sphere, 球面 | PRIMITIVE 01 (2 in 3); radius required |
| TOP.SPHERE.K (parametrised by k) | S^k, k-sphere, three-sphere … | if k = 2: REPRESENTATION_ONLY (round representative; the metric is not claimed). If k ≠ 2: NONE in 3D (ND_PROJECTION) |
| GEOM.CONE.RIGHT_CIRCULAR_SOLID | cone, right circular cone, 圓錐 | PRIMITIVE 05 |
| GEOM.CUBOID / GEOM.CUBE | cube, cuboid, rectangular box, 立方體 … | PRIMITIVE 03 |
| GEOM.CYLINDER.RIGHT_CIRCULAR_SOLID | cylinder, right circular cylinder, 圓柱 | PRIMITIVE 04 |
| ALG.NILPOTENT_CONE, CONVEX.CONE, PHYS.LIGHT_CONE, DG.TANGENT_CONE, MEAS.CYLINDER_SET, TOP.HILBERT_CUBE, CX.RIEMANN_SPHERE, ASTRO.CELESTIAL_SPHERE, QI.BLOCH_SPHERE, ARITH.CUBE_POWER | (their full phrases) | NONE or REPRESENTATION_ONLY. **Optional:** these entries only improve the message from "UNKNOWN" to "KNOWN, not geometric". Safety does not depend on them. |

### F.3 Sense assignment rules [PROP]

- **F-R1 (full phrase):** the sense is looked up for the *full* noun phrase. A modifier not listed in that sense's `allowed_modifiers` makes the phrase a *different term*. Its sense is looked up as such, and if absent it is **UNKNOWN**. **Head-noun fallback is prohibited.** This is the general rule behind every SB-01 case. It is not a list of bad phrases: "nilpotent cone", "Lorentz cone" and "second-order cone" all become UNKNOWN (or KNOWN non-geometric) for the same reason, without being named.
- **F-R2 (source definition dominates):** a STATED DEFINITION claim for the referent decides the sense (basis SOURCE_DEFINITION). If it contradicts the lexicon, the definition wins and the lexicon disagreement is recorded. If it contradicts other STATED claims about the same referent (e.g. "C is the nilpotent cone" and "C has radius 2"), the status is **AMBIGUOUS**, with the conflict recorded.
- **F-R3 (bare head noun):** a bare head noun ("cone", "sphere") is KNOWN geometric only if it has an allowed disambiguator: a STATED PARAMETER attached to it and named in the realization (radius, height, side, semi-axes), or a STATED DEFINITION. Otherwise it is **AMBIGUOUS**, with candidates from the registry (brief §11, "The cone C has property P").
- **F-R4 (notation):** `S^k` / `S k` / `k-sphere` gives TOP.SPHERE.k with basis NOTATION (INFERRED). The intrinsic dimension is k and the ambient dimension is at least k+1. A symbolic k (n) stays symbolic. It is never resolved to 2.
- **F-R5 (adjectives are not nouns):** adjectival forms ("spherical", "cylindrical", "conical") produce TERM claims about a property, never a referent of that shape. The current binder already behaves this way for "roughly spherical"; this rule makes it normative.
- **F-R6 (model assistance is labelled):** an ML or LLM disambiguator may *propose* a sense. Its output is a TYPE claim with origin INFERRED(LLM/STATISTICAL). Alone, it can never make status KNOWN for IDENTITY binding (G-R2). At most it moves UNKNOWN to AMBIGUOUS, with that candidate listed.

---

## G. Geometry binding contract

### G.1 Smallest robust vocabulary [PROP]

```
BindingDecision.kind:    IDENTITY | REPRESENTATION | REFUSED
BindingDecision.refusal: SEMANTIC_UNKNOWN | SEMANTIC_AMBIGUOUS | SEMANTIC_CONFLICT
                         | NO_GEOMETRIC_REALIZATION | DIMENSION_MISMATCH
                         | SCOPE_NOT_ASSERTED | REPRESENTATION_CONTRADICTS_SOURCE
                         | NO_REPRESENTATION_RULE | PRIMITIVE_NOT_AVAILABLE
```

The brief's other candidates are handled as follows:
- **DIRECT_BIND and DERIVED_BIND are both IDENTITY.** "Derived" is a property of *parameters* (origin DERIVED), not of the binding. Making it a binding kind would let a derived radius be mistaken for a derived *identity*.
- **INSUFFICIENT_SOURCE_EVIDENCE is split** into SEMANTIC_UNKNOWN / SEMANTIC_AMBIGUOUS, at the semantic layer, and missing parameters, at the buildability layer. A single code would re-create FM-2.
- **NOT_GEOMETRIC becomes NO_GEOMETRIC_REALIZATION**, meaning a KNOWN sense whose realization is NONE.
- **NOT_IMPLEMENTED becomes PRIMITIVE_NOT_AVAILABLE**, meaning the realization names a primitive that is not FROZEN or not implemented. This mirrors the contract's `REPRESENTATION_NOT_SUPPORTED_YET` (`pcs-scientific-artifact-contract.js:122`).

### G.2 Decision rules [PROP]

- **G-R1:** IDENTITY(P) requires all of the following:
  - semantic status KNOWN;
  - the sense's realization is PRIMITIVE P;
  - the dimensions are compatible (AC-14);
  - the referent's scope is licensable (AC-07);
  - no STATED claim contradicts the sense.
- **G-R2 (identity basis):** the TYPE basis for IDENTITY must be SOURCE_DEFINITION, or LEXICON *together with* an F-R3 disambiguator. INFERRED(LLM/STATISTICAL) alone is never enough. Whether LEXICON with a disambiguator suffices is open question Q-1; this document assumes it does.
- **G-R3:** REPRESENTATION(P, rule) requires a registered representation rule applicable to the sense, and the rule's `asserts` must not contradict any STATED claim (AC-13). The rule's authority is either SOURCE_DIRECTIVE (the source says "we represent … as …") or PCS_CONVENTION.
- **G-R4:** otherwise REFUSED, with the most specific refusal code. **All** applicable codes are listed, not only the first one (this is the repository's own rule, from `primitive-test-rules.md` §5 and `pcs-figure-decision.js` "names every requirement that failed").

### G.3 What every successful decision must answer

```js
BindingDecision = {
  decision_id, referent_id, kind, primitive, refusal: [],
  authorized_by: { rule: "G-R1" | "G-R3", sense_id, type_claim_ids, basis },        // WHY is it authorized?
  evidence: [claim_id…],                                                           // WHAT source evidence supports it?
  parameters: [{ name, value, unit, origin, method, claim_id, span }],             // WHICH came from the source; WHICH were inferred
  assumptions: [{ what, value, method: "PCS_CONVENTION", why }],                   // PCS choices
  losses: [ "axis orientation not representable in the shared scene",             // WHAT is lost in the representation
            "celestial sphere radius is conventional; distances are not shown" ],
  buildability, placement,                                                         // §H
  gate_version,
}
```

---

## H. Buildability contract

### H.1 Ordering [PROP]

```
L3 semantic identity ──► L4 binding decision ──► (only if IDENTITY or REPRESENTATION) ──► L5 buildability ──► L6 placement
                               │
                               └─ REFUSED ──► buildability = NOT_EVALUATED, placement = NOT_EVALUATED
```

`NOT_EVALUATED` is a first-class value. It is never displayed as "missing parameters". For "light cone", PCS must never ask for a radius (brief §6).

### H.2 Codes [PROP]

- **Buildability:** `BUILDABLE`, or `NOT_BUILDABLE` with one or more of:
  - `MISSING_PARAMETER`: a required realization parameter has no STATED or DERIVED claim attached to the referent;
  - `CONFLICTING_PARAMETERS`: two STATED or DERIVED claims for the same referent and parameter disagree after unit normalisation. If the units are not comparable, the result is not a conflict: it is `UNIT_NOT_COMPARABLE`;
  - `INVALID_PARAMETERS`: the primitive's constructor refuses the values. This keeps the current `try { build } catch` behaviour;
  - `UNIT_NOT_COMPARABLE`.
- **Placement:**
  - `PLACED`: the reference point is STATED or DERIVED, and the orientation is representable;
  - `LOCAL_FRAME`: no position stated, *or* a stated orientation that the shared scene cannot represent. The loss is recorded;
  - `REFERENCE_AMBIGUOUS`: the existing `AMBIGUOUS_REFERENCE_POINT` for a bare "centered at" on a cone.

### H.3 Required parameters come from the realization, not from the reader

The realization in the sense registry names the parameters (radius, height; semi-axes; sides). The existing `READERS` stay useful as *attachment recognisers* for those names. They no longer decide what the object is.

---

## I. Parameter / unit provenance

### I.1 Parameter record [PROP]

```js
Parameter = {
  referent_id, name,                     // "radius"
  value,                                 // number, or symbolic (e.g. "r") if only a symbol is given
  unit_text,                             // verbatim, e.g. "AU", "pc", "km", "mm"; null only if no unit token follows
  unit,                                  // normalized id (m, km, au, pc, …) or "UNRECOGNIZED" or "NOT_STATED"
  quantity,                              // LENGTH | ANGLE | DIMENSIONLESS | UNKNOWN (from the realization's parameter declaration)
  origin, method, claim_id,
  span: { page, start, end, text }, attachment_span,
}
```

### I.2 Attachment (AC-06) [PROP]

A value is STATED for referent R only through one of:
- a *prepositional or possessive attachment* in the same noun phrase or clause: "X of radius v", "X with radius v", "X whose radius is v", "the radius of X is v", "X has radius v";
- a *symbolic chain*: X is named by symbol s ("a sphere S") and a STATED equation or relation assigns the parameter of s ("S has radius 2"; "r_S = 2"), within the referent's scope.

"`r = 3`" floating in the sentence is a STATED EQUATION about the symbol `r`. It is a PARAMETER of R only if a STATED relation links `r` to R ("… of radius r"). Otherwise it is INFERRED(PROXIMITY), which cannot satisfy a required parameter (H.2).

### I.3 Minimum units architecture (what is necessary; no full units engine)

1. **Capture, don't filter.** Record the unit token that follows the number verbatim, using a generic token pattern rather than the closed list in `pcs-primitive-source-binding.js:85`. An unknown token is `UNRECOGNIZED`, never dropped. This fixes "AU → null".
2. **The fact key includes referent and unit.** `fact_key = (referent_id, parameter_name, value, unit_text_normalized)`. "5 m" and "5 mm" are then different facts even for the same referent. That would be a CONFLICT only if a units table proves them different lengths; without the table they are `UNIT_NOT_COMPARABLE`. That is acceptable, because it never *merges* them.
3. **Dedup by referent, not by value.** Two indefinite mentions ("A sphere of radius 1. Another sphere of radius 1.") are two referents, and therefore two figures. This contradicts an existing test; see Q-2.
4. **Shared-scene placement requires one unit.** This mirrors the point-cloud binder's `UNITS_INCONSISTENT` (`pcs-point-cloud-binding.js` header). Figures with different or unrecognized units are placed in separate local frames, and the loss is recorded. No conversion is performed.
5. An optional small length table (m, km, AU, pc, …) can be added later, only to decide CONFLICT versus UNIT_NOT_COMPARABLE and to allow a common frame. It is not required for correctness.

This matches the author's open decision in `HANDOFF-3d-primitives.md` ("把數值、單位、座標角色、來源分開存" — store value, unit, coordinate role and source separately). The record above keeps those four apart.

---

## J. Representation vs identity

### J.1 Two different statements [PROP]

| | IDENTITY | REPRESENTATION |
|---|---|---|
| Statement | "This object **is** an instance of primitive P" | "PCS **depicts** this object with primitive P, under rule ρ" |
| Authority | the source (definition), or the lexicon plus a stated disambiguator | SOURCE_DIRECTIVE (the source says it represents X as …) or PCS_CONVENTION |
| Parameters | must be STATED or DERIVED for this referent | may be ASSUMED (e.g. conventional radius 1), each listed |
| Writes back to L3? | — | **never** (R-J1) |
| Screen label | primitive name + parameter origins | "REPRESENTATION — rule ρ; not the object" + the losses |

### J.2 Representation record [PROP]

```js
Representation = {
  representation_id, subject_referent_id, primitive,
  rule: { rule_id, authority: "SOURCE_DIRECTIVE" | "PCS_CONVENTION", directive_claim_id },
  correspondence: [ "points on the sphere ↔ pure qubit states" ],          // what maps to what
  asserts: [ "the space is homeomorphic to S²" ],                         // what the picture claims (AC-13)
  does_not_assert: [ "a physical size", "a metric", "distances between states" ],
  assumed_parameters: [ { name: "radius", value: 1, why: "convention" } ],
  losses: [ … ],
}
```

The precedent is `pcs-licensed-figure.js`: its `asserts`, `limitations` and `NOT_FIXED_BY_SOURCES` are exactly this shape, for the eigenspace figure.

### J.3 Rules [PROP]

- **R-J1:** a representation never changes the semantic identity or the type claims of its subject. Downstream code may not read `Representation.primitive` as a type.
- **R-J2:** "CANONICAL" is not an identity. The adapter's CANONICAL unit sphere (`pcs-production-unification.js:198`) and canonical x/y/z axes (`:213-216`) become a REPRESENTATION with the rule `PCS_CONVENTION.CANONICAL_UNIT_SPHERE`. Its assumptions are radius 1 and ambient ℝ³, and it is admissible only when the sense's intrinsic dimension is 2 (AC-14).
- **R-J3:** the sketch-scene bindings in `pcs-representation-binding.js` (TRAJECTORY → GROUND_BOUNDARY, VECTOR_FIELD shear defaults, MANIFOLD contracting loop) are representation rules. Each must declare `asserts`. A contradicting STATED claim ("not simply connected") refuses the representation with `REPRESENTATION_CONTRADICTS_SOURCE`.
- **R-J4:** built-in author profiles (Kakeya, rain) are REPRESENTATIONs with authority SOURCE_DIRECTIVE by the author. They are not exempt from the record; they already carry `sourceReference`.

---

## K. Authoritative evidence gate

### K.1 Placement [PROP]

**One pure function, `decideBindings(proposals, claims, context)`, in one new module, called exactly once per artifact inside `buildUnifiedProductionGraph`.** Its output is stored as `graph.bindingDecisions`.

Traced constraints that shape this:
- Formula alignment currently runs *after* `buildUnifiedProductionGraph`, in the runtime (`research-workspace-runtime.js:44-50`). But `alignArtifactWithCorpus(artifact, corpus)` depends only on the artifact and the corpus, not on the graph. [PROP] The runtime therefore loads the corpus and aligns *first*, then passes the alignment into `buildUnifiedProductionGraph(artifact, buildBaseGraph, { formulaAlignment })`. The gate can then see every proposal in one call. Without this, the gate would need a second pass, and two passes can disagree.
- `figuresForProfile` currently runs in the runtime panel (`:1066`). [PROP] Its trace moves into the production graph as a proposer. The panel reads `graph.bindingDecisions` and draws only authorized sketches, shown separately from "capability" (AC-12).

### K.2 Proposers and evidence providers (nothing else emits a final status)

| Today's component | Role under the gate |
|---|---|
| `bindSourcePrimitives` | **Proposer:** referent + candidate primitive + attached parameters. Its BOUND and UNBOUND statuses are retired. |
| `adaptProductionMathematicalRepresentation` (CANONICAL sphere, axes) | **Proposer** of a REPRESENTATION. `canRender3D` asks the gate. |
| `traceRepresentation` / `figuresForProfile` | **Capability provider** (can PCS draw this kind?) + **proposer** of a sketch REPRESENTATION |
| `bindPointClouds` / contract validator (G4) | **Evidence provider.** Contract fields are STATED by the producing lane. Proposer of IDENTITY(06/07). |
| `buildStructuralScientificFiguresV1` (G2) | **Proposer.** `FIGURE_ELIGIBLE_SUPPORT` becomes a gate rule, applied to *all* S5 figures, including FUNCTION_EQUATION_SYSTEM. |
| `decideFigures` (G1) + `pcs-licensed-figure.js` | **Evidence provider** for formula-affordance figures. Its LICENSED output becomes an input claim. `buildLicensedFigure` is called only for gate-approved decisions. |
| `validateFigureEvidence` (G8) | **Post-condition check** on every approved decision: the gate refuses anything the validator rates below COMPLETE. |

### K.3 Enforcement [PROP]

- **K-R1:** every renderer entry point (`createPrimitiveScene`, `createRenderer` via `canRender3D`, `createStructuralScientificFiguresView`, the sketch panel, `buildLicensedFigure`) accepts only objects carrying a `decision_id` present in `graph.bindingDecisions` with kind IDENTITY or REPRESENTATION. The precedent is `renderSketchSvg`, which refuses a sketch without a limitation.
- **K-R2:** a static test, modelled on `renderer-capability-drift.test.mjs`, asserts that no module other than the gate emits `kind: IDENTITY | REPRESENTATION`, and that no renderer imports a proposer directly.
- **K-R3:** the `renderProductionMathematical` cascade decides *layout*, not *admission*. It orders the gate-approved objects and never admits an object the gate refused.
- **K-R4:** `PRODUCTION_PIPELINE_VERSION` is bumped, so stored graphs are rebuilt. The mechanism already exists at `research-workspace-runtime.js:20-22` and `pcs-production-unification.js:34`.

---

## L. UNKNOWN / AMBIGUOUS handling

- **L-R1:** UNKNOWN and AMBIGUOUS are terminal *for binding*. They yield `REFUSED(SEMANTIC_UNKNOWN | SEMANTIC_AMBIGUOUS)` and buildability `NOT_EVALUATED`. They are displayed with their candidates and the claims that would resolve them: "a definition of C", "a stated radius attached to C". This follows `decideFigures`' practice of saying what the paper would have to say.
- **L-R2:** no default sense. There is no "most common meaning", no document-domain prior that promotes a sense to KNOWN, and no fallback to the head noun. A domain hint (e.g. arXiv category) can only add or rank candidates in AMBIGUOUS. This is consistent with `research-workspace.js` "Provider or user metadata is a routing hint only".
- **L-R3 (scope markers):** the referent layer records NEGATED ("is not a solid here"), COUNTERFACTUAL ("cannot both be true"), SUPPOSITION ("suppose", "assume", "let … be" inside a proof) and QUOTED/CITED ("in [12] a cone …"). These extend `CONTEXT_SCOPE`. By default, none is licensable for IDENTITY (open question Q-4).
- **L-R4:** repeated confidence is not evidence (E-R3). Re-running a model or detector and getting the same answer does not change status.
- **L-R5:** the user can resolve an ambiguity. That creates a claim with origin STATED, `source_kind: USER` (the existing detection method `USER_PROVIDED` / `HUMAN_REVIEW`). It is displayed as the user's statement, never as the source's.

Worked example for "The cone C has property P.":

```
L1 TERM("cone", span)                          STATED
L2 referent C; mentions: "the cone C"; no DEFINITION; scope GLOBAL
L3 status AMBIGUOUS; candidates GEOM.CONE…, ALG.NILPOTENT_CONE, CONVEX.CONE, PHYS.LIGHT_CONE, DG.TANGENT_CONE, …
   (from the registry's surface form "cone"); basis LEXICON; no disambiguator (F-R3)
L4 REFUSED(SEMANTIC_AMBIGUOUS)    L5 NOT_EVALUATED    primitive NONE
UI: "C — ambiguous 'cone'. Would bind as 05 Cone if the paper defines C as a solid cone or gives C a radius and a height."
```

---

## M. Adversarial regression corpus

### M.1 How to read it

- The expected values are derived from **the rules in §E–§L and the brief**, not from any implementation. Where current code happens to agree, that is noted in M.3; it is never used as the source of an expectation.
- **Invariant columns** (*Binding*, *Build*, *Primitive*) must hold regardless of how complete the sense registry is. **Sense** entries are [INF], reviewed by a human, and may legitimately read "KNOWN non-geometric" or "UNKNOWN" depending on registry coverage. Their test assertion is therefore "≠ KNOWN geometric" unless stated otherwise.
- Abbreviations:
  - **Sense:** `KG(x)` KNOWN geometric; `KN(x)` KNOWN non-geometric; `U` UNKNOWN; `A(…)` AMBIGUOUS; `¬KG` = KN or U (both acceptable).
  - **Type evidence** (the TYPE claim's basis): `DEF` source definition; `LEX+P` lexicon + attached parameter; `NOT` notation; `—` none.
  - **Binding:** `ID(P)`; `REP(P,ρ)`; `REF(code)`. `REP|REF` means the outcome depends on whether a representation rule is registered (Q-3). The invariant is then "not ID".
  - **Build:** `B` buildable; `NB(code)`; `NE` not evaluated.
  - **Primitive:** `01`–`07` or `NONE`.

### M.2 Cases

Group 1 — brief-mandated.

| ID | Source text | Expected term | Sense | Type evidence | Binding | Build | Primitive | Reason |
|---|---|---|---|---|---|---|---|---|
| SC-01 | The nilpotent cone of the Lie algebra g∨ is studied. | "nilpotent cone" | ¬KG | — | REF(SEMANTIC_UNKNOWN or NO_GEOMETRIC_REALIZATION) | NE | NONE | F-R1: the modifier changes the term; no head-noun fallback |
| SC-02 | The nilpotent cone has dimension 2 and r = 3 and h = 4. | "nilpotent cone"; EQUATIONs r = 3, h = 4 | ¬KG | — | REF(…) | NE | NONE | F-R1; I.2: r, h are not attached to the referent; semantics precede numbers |
| SC-03 | Consider the light cone at the event, with h = 1 and radius 2. | "light cone" | ¬KG | — | REF\|REP (never ID) | NE if REF | NONE (if REF) | F-R1. A spacetime-diagram depiction would be a REPRESENTATION with a rule, never an identity. |
| SC-04 | A convex cone in R^n is closed under positive scaling. | "convex cone" | ¬KG | — | REF | NE | NONE | F-R1; an unbounded set has no radius or height |
| SC-05 | The tangent cone at the singular point. | "tangent cone" | ¬KG | — | REF | NE | NONE | F-R1 |
| SC-06 | The Hilbert cube has side 1. | "Hilbert cube" | ¬KG (if known: infinite-dimensional) | — | REF (SEMANTIC_UNKNOWN or DIMENSION_MISMATCH) | NE | NONE | F-R1 / AC-14; "side 1" is never read as a cuboid side |
| SC-07 | A cylinder set in the path space with r = 2 and h = 3. | "cylinder set" | ¬KG | — | REF | NE | NONE | F-R1 (post-modifier noun) |
| SC-08 | The Riemann sphere of radius 1 centered at (0, 0, 0). | "Riemann sphere"; radius 1 attached; centre attached | ¬KG as identity (if known: a complex manifold) | — | REP(01, stereographic model)\|REF — **never ID** | B if REP (radius STATED) | 01 only as REP | F-R1; J: the stated radius describes a model, not the object's identity |
| SC-09 | The celestial sphere of radius 1. | "celestial sphere" | ¬KG as identity | — | REP(01, direction sphere)\|REF — never ID | B if REP; radius flagged conventional | 01 only as REP | Losses must include "distances are not represented" |
| SC-10 | The unit sphere S^2 bounds the unit ball. *(repo test-paper sentence 22)* | "unit sphere", "S^2" | KG(EUCLIDEAN_ROUND) with k = 2 | NOT + "unit" | ID(01) | B; radius 1 DERIVED(UNIT_MEANS_RADIUS_1); ambient ℝ³ INFERRED(NOTATION) | 01 | Dimensions compatible; "unit" is an allowed modifier |
| SC-11 | Let X be homeomorphic to S^2. | "S^2" | KN(TOP.SPHERE.2) | NOT | REP(01, round representative)\|REF — never ID | if REP: radius ASSUMED | 01 only as REP | A topological sphere has no metric, so a round sphere depicts it |
| SC-12 | The manifold is homeomorphic to the three-sphere S^3. | "three-sphere", "S^3" | KN(TOP.SPHERE.3) | NOT | REF(DIMENSION_MISMATCH) **in every module**, including the canonical-profile path | NE | NONE | AC-14; cross-module consistency invariant |
| SC-13 | Consider the n-dimensional sphere S^n embedded in R^(n+1). | "S^n" | KN(TOP.SPHERE.n), n symbolic | NOT | REF(DIMENSION_MISMATCH) | NE | NONE | F-R4: symbolic k is never resolved to 2 |
| SC-14 | A right circular cone with base radius 1 and height 2 has its base centered at (0, 0, −3). *(test-paper 17)* | "right circular cone" | KG(CONE) | LEX+P | ID(05) | B; placement PLACED; C DERIVED from B | 05 | Positive control |
| SC-15 | A sphere of radius 1 is centered at the origin. *(test-paper 1)* | "sphere" | KG(SPHERE) | LEX+P | ID(01) | B; PLACED; unit NOT_STATED | 01 | Positive control |
| SC-16 | A sphere of radius 1 m. | "sphere" | KG | LEX+P | ID(01) | B; radius {1, "m"} | 01 | |
| SC-17 | A sphere of radius 1 km. | "sphere" | KG | LEX+P | ID(01) | B; radius {1, "km"} | 01 | |
| SC-18 | A sphere of radius 1 m. A sphere of radius 1 km. *(one document)* | two "sphere" referents | KG, KG | LEX+P | two ID(01) decisions | B, B; shared scene only if the units reconcile, else two LOCAL_FRAMEs | 01 ×2 | I.3: never one fact |
| SC-19 | A sphere of radius 1 AU. | "sphere" | KG | LEX+P | ID(01) | B; unit_text "AU" preserved (never null) | 01 | I.3 (1) |
| SC-20 | A sphere of radius 1 pc. | "sphere" | KG | LEX+P | ID(01) | B; unit_text "pc" preserved | 01 | I.3 (1) |

Group 2 — found in the repository or by probes in this phase.

| ID | Source text | Expected term | Sense | Type evidence | Binding | Build | Primitive | Reason |
|---|---|---|---|---|---|---|---|---|
| SC-21 | The cone C has property P. | "cone" (bare), referent C | A(cone senses) | — | REF(SEMANTIC_AMBIGUOUS) | NE | NONE | F-R3 / L-R1 |
| SC-22 | Let C be the nilpotent cone. The cone C has radius 2 and height 3. | "nilpotent cone" (DEF of C); "cone C" corefers | A with conflict (DEF vs geometric parameters) | DEF | REF(SEMANTIC_CONFLICT) | NE | NONE | F-R2: the source definition dominates; conflicting STATED claims yield AMBIGUOUS, never a cone |
| SC-23 | Suppose K is a cone of radius 1 and height 2; we derive a contradiction. | "cone", referent K, scope SUPPOSITION | KG | LEX+P | REF(SCOPE_NOT_ASSERTED) (policy Q-4: or a scoped, labelled ID) | NE (if REF) | NONE (if REF) | AC-07 / L-R3 |
| SC-24 | A cone of radius 1 and height 2 with base centered at (0, 0, 0) and apex at (2, 0, 0). | "cone" | KG | LEX+P | ID(05) | **B** (\|V−B\| = 2 = h is consistent); placement LOCAL_FRAME, loss "axis +x not representable" (or PLACED if rotation is supported) | 05 | AC-09: orientation is not a conflict |
| SC-25 | A cone of radius 1 and height 2 with base centered at (0, 0, 0) and apex at (0, 0, 5). | "cone" | KG | LEX+P | ID(05) | NB(CONFLICTING_PARAMETERS): \|V−B\| = 5 ≠ h = 2 | 05 (not built) | Counterpart to SC-24: a real conflict must still trigger |
| SC-26 | A cone and a sphere of radius 0.3 appear here. *(cf. test-paper 9)* | "cone" (bare); "sphere" | cone A; sphere KG | sphere LEX+P | cone REF(SEMANTIC_AMBIGUOUS); sphere ID(01) | cone NE; sphere B, LOCAL_FRAME | 01 | I.2: the radius attaches to the sphere only |
| SC-27 | The domain is the ball of radius 1 bounded by a sphere. | "ball" (radius attached), "sphere" | sphere A or KG only via relation | — / DERIVED(BOUNDARY_OF_BALL) | ID(01) with radius DERIVED, or REF | if ID: radius DERIVED from the ball, **never STATED** | 01 or NONE | I.2: the ball's radius is not the sphere's STATED radius |
| SC-28 | The cube of x equals 8, where x has side 2. | "cube of x" | ¬KG (ARITH.CUBE_POWER) | — | REF | NE | NONE | F-R1 ("of x" post-modifier) |
| SC-29 | Sum of two cubes with a = 1, b = 2, c = 3. | "sum of two cubes" | ¬KG | — | REF | NE | NONE | F-R1; the refusal must not be CONFLICTING_PARAMETERS |
| SC-30 | The Bloch sphere represents a qubit state; its radius is 1. | "Bloch sphere"; a REPRESENTATION_DIRECTIVE ("represents") | ¬KG as identity | — | REP(01, SOURCE_DIRECTIVE) | B; radius STATED ("its radius is 1") | 01 as REP | J: the source itself states the representation |
| SC-31 | The sphere of influence has radius 0.01 AU. | "sphere of influence" | ¬KG as identity (an approximately spherical physical region) | — | REP\|REF — never ID | if REP: unit "AU" preserved | 01 only as REP | F-R1 (post-modifier); I.3 |
| SC-32 | The theorem explicitly concerns a unit sphere and its surface topology. *(repo test `pcs-production-unification.test.js:79-97`)* | "unit sphere" | A(metric unit sphere, ambient unstated / topological) | LEX | REP(01, CANONICAL_UNIT_SPHERE)\|REF — never ID with CANONICAL axes | if REP: ambient ℝ³ and radius ASSUMED, both listed | 01 as REP | R-J2 |
| SC-33 | We study a closed three-dimensional manifold and compare it with the unit sphere S^3 through a homeomorphism. *(repo test `mathematical-representation.test.js:33-39`)* | "three-dimensional manifold" (intrinsic dim 3 of M), "S^3" | S^3: KN(TOP.SPHERE.3) | NOT | REF(DIMENSION_MISMATCH) | NE | NONE | AC-14: the intrinsic dimension of M is **not** the document's ambient dimensionality |
| SC-34 | A spherical cow of radius 1. | adjective "spherical" | no shape referent | — | none proposed | — | NONE | F-R5 |
| SC-35 | The domain is roughly spherical and bounded by a cylindrical wall. *(test-paper 14)* | adjectives | none | — | none proposed | — | NONE | F-R5 (regression guard) |
| SC-36 | The atmosphere and the hemisphere of the model are not bound as shapes. *(test-paper 15)* | none (these are sub-word matches) | — | — | none | — | NONE | Tokenisation guard |
| SC-37 | The Poincaré conjecture concerns the 3-sphere. | "3-sphere" | KN(TOP.SPHERE.3) | NOT | REF(DIMENSION_MISMATCH) | NE | NONE | |
| SC-38 | The manifold is homeomorphic to the three-sphere S 3 . *(PDF-split notation; repo test)* | "three-sphere", "S 3" | KN(TOP.SPHERE.3) | NOT | REF(DIMENSION_MISMATCH) | NE | NONE | Extraction-noise robustness |
| SC-39 | A sphere of radius 2 and diameter 5 cannot both be true. *(test-paper 12)* | "sphere"; scope COUNTERFACTUAL | KG | LEX+P | REF(SCOPE_NOT_ASSERTED), or ID → NB(CONFLICTING_PARAMETERS) | NE or NB | NONE drawn | The invariant is only that nothing is drawn. Which code applies is Q-4. |
| SC-40 | A cylinder of radius −1 and height 2 is not a valid solid. *(test-paper 13)* | "cylinder"; scope NEGATED | KG | LEX+P | REF(SCOPE_NOT_ASSERTED) or ID → NB(INVALID_PARAMETERS) | NE or NB | NONE drawn | Same as SC-39 |
| SC-41 | A right circular cylinder with radius 1 and height 2 is centered at (0, −4, 0). *(test-paper 4)* | "right circular cylinder" | KG | LEX+P | ID(04) | B; PLACED | 04 | Positive control |
| SC-42 | 一個球體，直徑 3 m，中心在 (1, 2, 3)。 *(repo test)* | "球體" | KG | LEX+P | ID(01) | B; radius 1.5 m DERIVED(DIAMETER_HALF); PLACED | 01 | Multilingual positive control |
| SC-43 | 光錐的高度為 1，半徑為 2。 ("the light cone's height is 1, radius 2") | "光錐" | ¬KG | — | REF | NE | NONE | Multilingual F-R1 |
| SC-44 | A sphere S of radius 1. Later, S has radius 2. | referent S across sentences | KG | LEX+P | ID(01) | NB(CONFLICTING_PARAMETERS) | 01 (not built) | AC-03: one referent, two STATED values |
| SC-45 | A sphere of radius 1. Another sphere of radius 1. | two referents | KG, KG | LEX+P | two ID(01) | B, B | 01 ×2 | I.3 (3); conflicts with the current test (Q-2) |
| SC-46 | Let M be a compact manifold with nontrivial fundamental group; M is not simply connected. *(sketch layer)* | "compact manifold"; RELATION "not simply connected" | KN(TOP.MANIFOLD) | DEF | REF(REPRESENTATION_CONTRADICTS_SOURCE) for the contracting-loop rule | NE | NONE (no sketch) | AC-13 / R-J3 |
| SC-47 | The orbit of x under G is a homogeneous space. *(sketch layer)* | "orbit of x under G" | KN(GROUP_ORBIT) | — | REF for the CLOSED_ORBIT rule (it applies to dynamical orbits only) | NE | NONE | F-R1 applied to sketch senses |
| SC-48 | Let R be a rotation matrix in SO(3). *(phenomenon layer; outside the first gate scope)* | "rotation matrix" | KN(LINEAR_MAP) | — | no physical ROTATION phenomenon identity | — | NONE | The same E/F rules applied to `pcs-phenomenon-profile.js` (Phase 1 SB-05) |

### M.3 Current behaviour on selected cases (for migration only — not a source of expectations)

[RUN] Observed with the probes described in §Q. `≠` marks a divergence from M.2.

| Case | `bindSourcePrimitives` today | Analyser / adapter today | Diverges |
|---|---|---|---|
| SC-01 | CONE UNBOUND PARAMETERS_NOT_IN_SOURCE | — | ≠ (typed CONE; the refusal is at the wrong layer) |
| SC-02 | CONE BOUND_LOCAL_FRAME r 3, h 4 | — | ≠ |
| SC-03 | CONE BOUND_LOCAL_FRAME | — | ≠ |
| SC-06 | CUBOID BOUND_LOCAL_FRAME 1×1×1 | — | ≠ |
| SC-07 | CYLINDER BOUND_LOCAL_FRAME | — | ≠ |
| SC-08 | SPHERE BOUND | — | ≠ (ID instead of REP/REF) |
| SC-09 | SPHERE BOUND_LOCAL_FRAME | — | ≠ |
| SC-12 | SPHERE UNBOUND DIMENSION_MISMATCH | SPHERE CANONICAL, `canRender3D = true` | ≠ (the adapter path) |
| SC-18 | one figure, mentions 2, unit m (5 m / 5 mm probe: the same) | — | ≠ |
| SC-19/20 | unit null | — | ≠ |
| SC-22 | CONE BOUND_LOCAL_FRAME r 2, h 3 (+ one UNBOUND) | — | ≠ |
| SC-23 | CONE BOUND_LOCAL_FRAME | — | ≠ |
| SC-24 | CONE UNBOUND CONFLICTING_PARAMETERS "not h apart along +z" | — | ≠ |
| SC-25 | CONE UNBOUND CONFLICTING_PARAMETERS | — | = (right outcome, wrong layer label) |
| SC-26 | SPHERE BOUND_LOCAL_FRAME r 0.3; CONE UNBOUND PARAMETERS_NOT_IN_SOURCE | — | partly ≠ (cone typed CONE) |
| SC-27 | SPHERE BOUND_LOCAL_FRAME r 1 (source `EXPLICIT`) | — | ≠ (STATED instead of DERIVED) |
| SC-28 | CUBOID BOUND_LOCAL_FRAME 2×2×2 | — | ≠ |
| SC-29 | CUBOID UNBOUND CONFLICTING_PARAMETERS | — | ≠ (wrong layer) |
| SC-34 | nothing | — | = |
| SC-37 / SC-38 | SPHERE UNBOUND DIMENSION_MISMATCH | analyser SPHERE:EXPLICIT → CANONICAL | binder =, adapter ≠ |
| SC-45 | one figure, mentions 2 | — | ≠ (Q-2) |
| SC-46 | — | MANIFOLD AVAILABLE → sketch DRAWN | ≠ |
| SC-47 | — | ORBIT AVAILABLE → sketch DRAWN | ≠ |
| SC-48 | — | phenomenon ROTATION | ≠ |

### M.4 Corpus test design [PROP, for Phase 3]

1. The corpus becomes a JSON fixture with the columns of M.2. Expected values are hand-written and reviewed, never generated from code. That is the repository's own independent-evidence rule (`primitive-test-rules.md` §4).
2. Each case is one `node:test` case. Cases that currently diverge are registered with the `todo` option, so the suite stays green until the implementation lands. A `todo` that starts passing is reported, and is then promoted to a normal test.
3. **Trigger / non-trigger pairs** (rule 8, "要能觸發，也要能不觸發" — must be seen to trigger and not to trigger): SC-24/SC-25 (orientation vs real conflict), SC-15/SC-01 (bare geometric vs modified), SC-10/SC-12 (k = 2 vs k = 3), SC-44/SC-45 (same referent vs two referents), SC-16/SC-17/SC-18 (unit facts).
4. **Guard ablation** in the code-level sense of `primitive-test-rules.md` §1, which Phase 1 J-02 found missing. Each gate rule (F-R1, F-R2, F-R3, G-R1 dimension, AC-07 scope, I.2 attachment) must be switchable in a test-only configuration. The paired specimen must then flip from REF to ID *with the same input*. Designing the gate as a pure function over rule flags makes this possible.
5. **Cross-module consistency test:** for SC-10…SC-13, SC-32, SC-33 and SC-37…SC-38, every producer (binder, adapter, sketch trace) must yield decisions of the same kind for the same referent (FM-7).

---

## N. Migration map

### N.1 Modules

| Module | Change | Lane (per `scripts/lane-guard.mjs`) |
|---|---|---|
| *(new)* claim / evidence schema | AC-02 | figures (name to be chosen under the `pcs-` prefix rules) |
| *(new)* term + referent extractor | AC-01, AC-03, AC-06, AC-07 | figures |
| *(new)* sense registry (data) + identity | AC-04, F | figures |
| *(new)* binding gate `decideBindings` | AC-05, AC-11, G, H, K | figures |
| `pcs-primitive-source-binding.js` | Becomes a proposer / attachment recogniser; BOUND and UNBOUND statuses retired; units (AC-08); +z check moved to placement (AC-09) | figures |
| `research-workspace.js` (`objectRules`, dimensionality, `add`) | Emits TERM claims instead of `EXPLICIT` objects; dimensionality attached to referents (AC-14); regenerated capability table becomes `capability` only (AC-12) | **shared file**; not in either lane's patterns. Coordinate with the owner. |
| `pcs-production-unification.js` | Calls the gate once; the adapter proposes REPRESENTATION instead of CANONICAL identity; accepts `formulaAlignment` | not in either lane's patterns (shared) |
| `research-workspace-runtime.js` | Align before building the graph; the sketch panel reads decisions; status strings | shared |
| `pcs-generic-model-space.js` | The cascade orders decisions only (K-R3); status strings | shared |
| `pcs-math-profile.js` (`canRender3D`) | Asks the gate | figures |
| `pcs-math-renderer-3d.js` | Label "CANONICAL MATHEMATICAL REPRESENTATION" becomes a REPRESENTATION label with rule and losses. **Only the label changes.** The projection is untouched (see Q-8). | figures |
| `pcs-representation-binding.js` | Entries gain `asserts` (AC-13) | figures |
| `pcs-figure-pipeline.js` | Capability vs authorization split | figures |
| `pcs-structural-scientific-figures.js` | Gate applies to all S5 figures | figures |
| `pcs-figure-decision.js`, `pcs-licensed-figure.js`, `pcs-figure-evidence-validator.js` | No logic change; become evidence providers or post-conditions, called by the gate | figures |
| `pcs-primitive-scene.js` | Consumes decisions; cards show parameter origins, units and losses | figures |
| `pcs-phenomenon-profile.js` | Same claim rules (later stage) | shared |
| `pcs-primitive-*.js` 01–14, `pcs-primitive-registry.js` | **No change** | — |
| Deep Space files | **No change.** The contract path's STATED semantics are compatible. | deep-space |

### N.2 Schemas

- `graph.primitiveFigures` (`schema_version: pcs-primitive-source-binding-v1`) is replaced by `graph.bindingDecisions` (new schema) plus `graph.claims`. [PROP] Keep a read-only compatibility projection for one version, so that export consumers don't break.
- `MATHEMATICAL_SCHEMA` `pcs-mathematical-representation-profile-v1`: object `status: EXPLICIT` becomes a claim reference (kind TERM). This is a version bump.
- `EXPORT_SCHEMA` `pcs-research-export-v1` (`research-workspace.js:1336`) needs a version bump. Exports already written stay readable but are labelled "pre-claim schema".
- `PRODUCTION_PIPELINE_VERSION` goes from `pcs-production-s3-s5-v4` to `v5`. Stored graphs are rebuilt (K-R4).

### N.3 Runtime call paths affected

`buildUnifiedGraph` (order of alignment); `renderPipelineFigures`; `renderProductionMathematical` (all three branches); `createPrimitiveScene`; `canRender3D` → `createRenderer`; `createStructuralScientificFiguresView`.

### N.4 Tests

**Would need replacement or re-specification (they encode current semantics):**

| Test | Why |
|---|---|
| `pcs-primitive-source-binding.test.mjs:139-154` ("light cone" asserted as `CONE / PARAMETERS_NOT_IN_SOURCE`) | FM-2 / SC-03 |
| `pcs-primitive-source-binding.test.mjs:124-130` ("repeated mentions collapse") | Q-2 / SC-45 |
| `pcs-primitive-source-binding.test.mjs:156-161` (the +z conflict premise; expected values stay, the reason changes) | AC-09 / SC-24 / SC-25 |
| `pcs-primitive-source-binding.test.mjs:23-98` (the test paper's 12 / 7 counts; the status names change; sentences 12 and 13 now carry scope) | status vocabulary + SC-39 / SC-40 |
| `mathematical-representation.test.js:33-39` (asserts dimensionality "3D" for a 3-manifold with S^3) | SC-33 |
| `pcs-production-unification.test.js:79-97` (canonical sphere asserted CANONICAL and rendered) | SC-32 / R-J2 |
| `pcs-figure-pipeline.test.mjs:183-188` | Stays as a capability test; a new authorization test is added (SC-46) |
| `pipeline-figures-panel.test.mjs` | The panel reads decisions |
| `pcs-primitive-scene.test.mjs:35-54, 84, 107` | Status and card strings |
| `primitive-acceptance-sheet.md` L.8 (a document, not a test) | "CONE（light cone）沒參數" (CONE with no parameters) becomes a semantic refusal |

**Can remain unchanged:** all 01–14 primitive suites (`pcs-primitive-*.test.mjs`); `pcs-point-cloud-binding.test.mjs` and `pcs-ordered-curve-binding.test.mjs` (declared data); `pcs-scientific-artifact-contract.test.mjs`; `pcs-figure-decision.test.mjs`; `pcs-licensed-figure.test.mjs`; `pcs-math-structure-*.test.mjs`; `projection-decoupling.test.mjs`; `renderer-capability-drift.test.mjs` (the semantics are renamed, but its mechanics stay); all Deep Space and Earth tests.

### N.5 Data migration and compatibility risks

- IndexedDB graphs are rebuilt on version change (the mechanism exists). The risk is low, but analysis results previously shown to users will change: fewer drawn figures.
- Exported JSON under `pcs-research-export-v1` carries `EXPLICIT` term hits. External readers of those exports may treat them as source statements. A note in the next export schema is needed; old files can't be fixed retroactively.
- The runtime capability table is GENERATED (`scripts/generate-renderer-capabilities.mjs`). The generator and the drift test must change together.
- The cache tags (`?v=…`) in module imports must be updated, per the handoff's practice.

### N.6 UI status changes

| Location | Today | Proposed |
|---|---|---|
| Math status bar | "SOURCE PRIMITIVES · n DRAWN FROM SOURCE PARAMETERS · m NOT BUILDABLE" | "n IDENTITY · r REPRESENTATION · k REFUSED (by reason) · b NOT BUILDABLE" |
| Primitive cards | UNBOUND + buildability reason | Semantic refusal ("'light cone' is not a geometric cone"), or NOT_EVALUATED, or missing parameters; parameter origins and units shown |
| 3D renderer HUD | "CANONICAL MATHEMATICAL REPRESENTATION" | "REPRESENTATION · PCS convention · radius and ℝ³ assumed · metric not claimed" |
| Sketch panel | "x of y detected representations can be drawn" | "x authorized · y capable, not authorized (reasons)" |
| Math inspector | Object `EXPLICIT` | "term stated" / "defined in source" / "inferred (lexicon)" |

---

## O. Minimal implementation sequence (for Phase 3; not implemented)

Every step is independently mergeable and keeps the suite green.

| Step | Content | Production behaviour change | Exit criterion |
|---|---|---|---|
| S0 | The corpus (§M) as a hand-written JSON fixture + test file; divergent cases marked `todo` | none | The corpus runs; the `todo` list equals M.3's divergences |
| S1 | Claim / evidence schema module (pure) + tests, including E-R1/E-R2 | none | Schema tests pass |
| S2 | Term + referent extractor for the 01–05 shape vocabulary and S^k notation, including units (I.1–I.3) — **shadow only** | none | The corpus L1/L2 columns match |
| S3 | Sense registry (01–05 senses + TOP.SPHERE.k) + identity function (F-R1…F-R5) — shadow | none | The corpus Sense column matches |
| S4 | The gate `decideBindings` (G, H) as a pure function with rule flags (for ablation); computed in `buildUnifiedProductionGraph` as `graph.bindingDecisions`, **not yet consumed** | none visible | Corpus Binding/Build/Primitive match; ablation pairs flip; a diff report against `primitiveFigures` |
| S5 | `createPrimitiveScene` consumes decisions (the first consumer); pipeline version v5; source-binding tests re-specified per Q-2 and Q-4 | fewer or different primitive figures | SC-01…SC-31 non-`todo` |
| S6 | Adapter CANONICAL → REPRESENTATION; `canRender3D` asks the gate | S^3 no longer drawn as S² | SC-12, SC-32, SC-33, SC-37, SC-38 |
| S7 | Sketch panel: capability vs authorization; representation `asserts` (AC-13) | fewer sketches | SC-46, SC-47 |
| S8 | S5 figures and formula decisions routed through the gate; alignment before graph construction | S5 FUNCTION figure gated | K-R1 test |
| S9 | Analyser `EXPLICIT` → TERM claims; export schema bump | inspector labels | Schema tests |
| S10 | K-R2 static enforcement test; retire the compatibility projection | none | The static test passes |
| (later) | Phenomenon layer (SC-48) | | |

The smallest *safe* subset that removes the observed false drawings is **S0–S6**. S0–S4 carry no user-visible risk because the gate runs in shadow.

---

## P. Risks / open questions (author decisions)

| ID | Question | Why it is not decidable from the repository | Default assumed in this document |
|---|---|---|---|
| Q-1 | Is a lexicon (PCS knowledge) plus a stated attached parameter enough for IDENTITY, or must the source define the type? | This is a policy choice. The repo has no rule on the evidential status of PCS vocabularies. | Lexicon + disambiguator suffices, and the basis is shown |
| Q-2 | Dedup by value (the current test) or by referent (§I.3)? | `pcs-primitive-source-binding.test.mjs:124` asserts value collapse, and its intent is not documented | By referent |
| Q-3 | Should PCS produce REPRESENTATIONs automatically (Riemann, celestial, topological S², light cone), or only when the source directs or the user requests? | Representation policy is the author's | Only for rules registered by the author; never automatically for unregistered senses |
| Q-4 | Suppositions, negations, counterfactuals: refuse, or draw scoped and labelled? | `decideFigures` refuses hypotheses (`LICENSABLE_SCOPES`); the binder does not; the author has not ruled | Refuse |
| Q-5 | Who owns the sense registry, and how is it reviewed? It is model-authored knowledge (D-06 in Phase 1). | Governance | Author-reviewed data file, versioned, every entry INFERRED(LEXICON) |
| Q-6 | May an LLM ever act as a disambiguator? | Policy; the repo currently makes 0 AI calls | Only as INFERRED(LLM) that can at most reach AMBIGUOUS |
| Q-7 | Does "unit sphere" without a stated ambient space bind as IDENTITY (ambient assumed ℝ³) or as REPRESENTATION? | Mathematical-policy choice | REPRESENTATION (SC-32), but IDENTITY when S^2 or ℝ³ is stated (SC-10) |
| Q-8 | Should placement support rotation, so that SC-24 can be PLACED? | That touches the primitive scene's similarity-only fit, and possibly the frozen primitives' frames | LOCAL_FRAME with the loss recorded; no primitive change |
| Q-9 | `research-workspace.js`, `pcs-production-unification.js`, `pcs-phenomenon-profile.js`, the runtime and generic-model-space are in neither lane's patterns in `lane-guard.mjs`. Who owns them? | Two-lane governance | Treat as shared: coordinate before Phase 3 |
| Q-10 | Should noun-phrase extraction be rule-based (deterministic) or use an NLP parser? | Tooling choice; no NLP library is in the repo | Deterministic rules scoped to the shape vocabulary + notation |

**Additional risks:**
- **Coverage risk.** Default deny means fewer figures. A real geometric shape written with an unlisted modifier ("oblique cone") becomes UNKNOWN. [INF] This is the intended failure direction (false refusal instead of false drawing), and it must be visible, not silent.
- **PDF noise.** Hyphenation, ligatures and split superscripts ("S 3") affect L1. The binder already handles some of this; the extractor must carry it over (SC-38).
- **Multilingual.** The current patterns include Chinese. Noun-phrase rules must exist per language, or unsupported languages yield UNKNOWN (SC-42, SC-43).
- **Two-model shared premise.** The sense labels and corpus expectations were written by a model (this document). The rules in §E–§L are designed so the invariant columns don't depend on those labels. The labels still need human review before they become fixtures (`primitive-test-rules.md` §2).

---

## Q. What this phase did

- **Read and traced (in addition to Phase 1):**
  - `pcs-figure-decision.js` (full), `pcs-licensed-figure.js` (lines 1-150), `pcs-figure-evidence-validator.js` (full);
  - `pcs-formula-wiring.js` (header, exports);
  - `research-workspace-runtime.js:18-56`;
  - `pcs-generic-model-space.js` (imports, outline, `renderProductionMathematical`, `renderMathView`);
  - `pcs-math-profile.js#canRender3D`, `pcs-math-renderer-3d.js` (sphere path);
  - `pcs-structural-scientific-figures.js` (gate, builder), `pcs-math-structure-schema.js` (support, scope, predicates);
  - `pcs-math-relation-extraction.js` (scope, definitions), `pcs-scientific-artifact-contract.js` (label rule);
  - test names and assertions in 7 binding-related test files.
- **Probes run** (scratch scripts outside the repo; not committed):
  - `p2-cone.mjs`: 15 sentences through `bindSourcePrimitives`, giving the SC-22…SC-29 and SC-44/45 observations;
  - `p2-render3d.mjs`: analyser → adapter → `canRender3D` on 3 sphere sentences, all `true`.
  - Phase 1 probes are reused in M.3.
- **Not done:** no production code or test was changed; no implementation; no browser run.

*End of Phase 2. Awaiting human review before implementation.*
