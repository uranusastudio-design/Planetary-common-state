# semantic-core — ownership

This directory holds the semantic admission contract: claims, referents,
senses, and the binding decision between what a source says and what PCS may
draw. It sits between every producer (paper analysis, source primitives, the
canonical profile, sketches, S5 figures, formula decisions, declared data) and
every renderer. It therefore belongs to **no pipeline lane**. That is human
decision D9 of Phase 3A.

## Lane

`scripts/lane-guard.mjs` defines a `semantic-core` lane covering:

- `PCS_OBSERVATORY/semantic-core/**`
- `PCS_OBSERVATORY/pcs-semantic-*.test.mjs`
- `PCS_SEMANTIC_*.md`

A push from the `figures` or `deep-space` lane that touches these files is
reported as *foreign* and blocks. A change here has to be made on purpose, with
`--lane semantic-core`.

## Authority

| Artifact | Authority | Who may change it |
|---|---|---|
| `pcs-semantic-registry.js` (senses, representation rules) | Canonical PCS specification (D5) | A human. A model may **propose** an entry; every entry carries `review_status`, and the Phase 3A entries are all `PROPOSED`. |
| `fixtures/semantic-corpus-v1.json` | Independent evidence | A human, or a model under review. It is never regenerated from classifier output. Amendments are logged in the file's `amendments` array. |
| `fixtures/admission-witnesses-v1.json` (3A.2) | Independent evidence for the admission paths | As for the corpus; amendments in its `amendments` array. |
| `pcs-semantic-schema.js`, `-extract.js`, `-gate.js`, `-shadow.js`, `-observers.js`, `-producers.js` | Implementation | Semantic-core lane, with tests |
| `pcs-representation-admission.js` (3B) | Canonical admission boundary: PATH A / B / C decisions, admission tokens, the ADM.* rules (PROPOSED) | Semantic-core lane, with tests; a change to what it admits needs a human decision |
| `cutover-*.mjs`, `cutover-baseline-v4.json`, `cutover-browser-acceptance.cjs`, `report-3b.mjs` (3B) | Staged cutover census, the recorded pre-cutover baseline, browser acceptance, report tables | Semantic-core lane |
| `pcs-semantic-admission.js`, `pcs-semantic-declared.js`, `declared-sources.mjs` (3A.2) | Implementation: the PATH A / B / C envelope and the declared-data / PCS-internal observers. They read Earth and Deep Space declarations; they never call or change a calculation, and no page loads them. | Semantic-core lane, with tests |

A runtime process may not extend the registry. The registry is deep-frozen, and
nothing exports a way to add to it.

## Phase

**Phase 3B — AUTHORITY CUTOVER: FROZEN (human decision, 2026-09-26).** The frozen invariant is NO ADMISSION → NO DRAW, and the frozen boundaries and scope are recorded in `PCS_SEMANTIC_AUTHORITY_CUTOVER_3B_REPORT.md` ("Freeze Record"). The freeze covers the Workspace pipeline only; the Earth and Deep Space runtime renderers, the 24 skipped tests, and future registry entries and rules are excluded. Registry entries and admission rules stay individually PROPOSED until separately reviewed. New terms integrate through this boundary; they do not reopen it.

Status before the freeze: `pcs-representation-admission.js` is now the canonical representation admission boundary: the production pipeline (`pcs-production-unification.js`) admits every covered candidate through it, and `graph.representationAdmission` is the authoritative record. `graph.semanticShadow` stays a DIAGNOSTIC, NON_CANONICAL record. Every registry entry and every admission rule is still PROPOSED.

History: **Phase 3A / 3A.1 / 3A.2 — SHADOW.** Nothing in this directory controls what is drawn. The
runtime attaches `graph.semanticShadow` as a diagnostic only. Authority cutover
is a separate, human-approved step (Phase 3B).
