# Prioritized Deep Space Next Phases

Baseline: `705fffed374feaf2a24b5334b4e151de9cf31e82`
These are proposals only. No phase was implemented, scheduled, committed, pushed, or deployed.

## Priority 1 — Human acceptance closure for already-built large scales

- **Scope:** Human scientific/visual review for Laniakea, Local Cosmic Web, Cosmic Web, and Observable Universe in both Track A and existing Track B products where present.
- **Prerequisites:** Exact baseline artifacts, documented camera/viewports, current source/canonical hashes, acceptance checklist separating catalog observation, reconstruction, model and representative layers.
- **Evidence:** Runtime/data tests pass; existing acceptance files explicitly say human acceptance is pending or NOT FROZEN.
- **Dependencies:** No new data ingest. Existing browser/visual QA environment only.
- **Risks:** Treating machine PASS as human acceptance; freezing a renderer while known coverage labels are unreadable; conflating two lanes.
- **Acceptance criteria:** Explicit human verdict per lane and per scale; required desktop/mobile views; zero runtime exceptions/required network failures; no source/hash changes; limitations remain visible.
- **Frozen boundaries:** Track A Phase 1/2 temporal contracts, Semantic Adapter, 114-product registry, 68 temporal products, canonical coordinates, Field rules.

## Priority 2 — Source freshness metadata closure

- **Scope:** Add a review-only inventory process for source version, `lastRetrieved`, `lastChecked`, and source-specific update policy; this phase defines metadata, not automatic downloading.
- **Prerequisites:** Source owner/authority map, legal/licensing review, existing checksums and immutable staging policy.
- **Evidence:** No audited family has an explicit `lastChecked`; several lack consolidated retrieval/version metadata; no cadence is documented.
- **Dependencies:** Human decision on whether each historic catalog is intentionally pinned or should be periodically reviewed.
- **Risks:** Mistaking historic stable catalogs for stale data; silently replacing accepted snapshots; introducing unsupported cadence.
- **Acceptance criteria:** Every source family has explicit version/solution, retrieval date or `UNKNOWN`, check date or `UNKNOWN`, and a human-approved review policy; no source bytes change in the metadata phase.
- **Frozen boundaries:** Existing source snapshots, checksums, coordinates, transforms and scientific products remain immutable.

## Priority 3 — Track B coverage for Nearby Stars and Milky Way

- **Scope:** Audit/design candidate static scientific plates from already canonical Gaia GCNS, HMSFR, frame anchors and source-separated Milky Way layers.
- **Prerequisites:** Product-level admission review, source/canonical hash inventory, separation of observation/reconstruction/representative marks, explicit null-velocity rules.
- **Evidence:** Track A has accepted data/renderers; no dedicated Track B product exists for Nearby Stars or Milky Way.
- **Dependencies:** Priority 1 acceptance decisions where visual semantics overlap; no need to reopen temporal products.
- **Risks:** Turning representative tracers into catalog observations; implying full-Galaxy coverage; drawing velocity for records with incomplete 6D state.
- **Acceptance criteria:** Deterministic reproducible outputs; exact canonical-coordinate hashes; source class shown per mark/layer; no synthetic geometry/motion; independent human Track B acceptance.
- **Frozen boundaries:** Milky Way accepted model contract and Phase 2 Gaia contracts are inputs, not rewritten definitions.

## Priority 4 — Independent Galactic Center and Magellanic scale admission

- **Scope:** Determine whether existing sources are sufficient for independent scale products beyond navigation anchors; if not, issue a source-blocked specification.
- **Prerequisites:** Explicit scientific question, object/member admission rules, source selection and coordinate/epoch contract.
- **Evidence:** Both routes exist, but acceptance evidence says neither was accepted as an independent scale; current dedicated canonical content is sparse.
- **Dependencies:** Authoritative member catalogs and, for dynamics, source-supported velocity/time semantics.
- **Risks:** Expanding two anchors into an invented system; inheriting Milky Way model motion; overclaiming compact-object membership.
- **Acceptance criteria:** Either (a) a source-backed inventory and independent renderer/acceptance plan, or (b) a documented `BLOCKED — SOURCE` / `BLOCKED — SCIENTIFIC SEMANTICS` verdict. UNKNOWN must remain UNKNOWN.
- **Frozen boundaries:** Existing Milky Way freeze and anchor coordinates remain unchanged.

## Priority 5 — Field readiness evidence program (not Field implementation)

- **Scope:** Evaluate whether any authoritative source supplies the missing continuous spatiotemporal field semantics required by the frozen Semantic Adapter. This phase may conclude that admission remains blocked.
- **Prerequisites:** Frozen field admission checklist, declared domain/codomain, coordinate frame, units, epoch/time standard, sampling/reconstruction operator, uncertainty and provenance.
- **Evidence:** Current CF2 radial arrows, CF4 512 vectors, object trajectories and state vectors are explicitly non-field products.
- **Dependencies:** Authoritative scientific source and expert review; none may be manufactured by interpolation alone.
- **Risks:** Promoting discrete vectors to a continuous field; hiding reconstruction assumptions; weakening the Semantic Adapter to obtain a PASS.
- **Acceptance criteria:** Evidence packet maps every field-admission requirement to authoritative source semantics or marks it missing. `FIELD IMPLEMENTATION = NO` unless a later separately authorized implementation phase passes admission.
- **Frozen boundaries:** `OBJECT_STATE ≠ FIELD`, `TRAJECTORY ≠ FIELD`, `DISCRETE_VECTOR_SAMPLES ≠ FIELD`; no change to Entry 20 or existing Field contracts.

## Deferred until prerequisites exist

- Complete Cosmic Web wall geometry and Local Cosmic Web wall/void boundaries: `BLOCKED — SOURCE`.
- Universal Local Group/Virgo galaxy trajectories: `BLOCKED — SCIENTIFIC SEMANTICS` and incomplete per-object kinematics.
- Synthetic Observable Universe expansion animation: `NOT IMPLEMENTED` by design; current products are past-light-cone/model context.
- Automated source download scheduler: outside this audit and requires separate authorization, source policy and rollback design.
