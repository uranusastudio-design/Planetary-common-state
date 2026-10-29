# PCS Observatory — Phase 10 Cross-Object Temporal Comparison Report

## Scope and state

- Date: 2026-10-29 (Asia/Taipei)
- Worktree: `/Users/alvin/Projects/PCS/worktrees/phase10-cross-object-temporal-comparison-20261029`
- Branch: `codex/phase10-cross-object-temporal-comparison-20261029`
- Starting / current source commit: `eb5cf6aeb5e97bcd6fc557b06e0e1782e0e40f6b`
- Remote checked: `origin/main` was `eb5cf6aeb5e97bcd6fc557b06e0e1782e0e40f6b` before local implementation.
- Deployment: **NOT DEPLOYED**. No push, commit, or Cloudflare action was performed.
- Human acceptance: **PENDING**. Formal freeze: **NO**.

## Backbone placement and scientific status

This is a PCS Observatory UI / analysis-contract feature at the final
`analysis/evidence → PCS Observatory UI` backbone layer. It consumes declared,
immutable source-product metadata; it does not modify observations, `S(t)`,
`R(t)`, `Λ(t)`, `vec{L}(t)`, or an optional scalar `L(t)`.

The implemented comparison verdict is **software functionality**, not a
scientific conclusion. All comparison output is labelled as raw descriptive
comparison. It makes no causal, orbital, transit, stellar-activity, or physical
equivalence claim.

## Audit and frozen baseline

| Artifact | Observed result |
|---|---|
| Phase 9 source worktree | Clean at `eb5cf6ae`; Phase 9 report and implementation present |
| Scientific gallery registry | 114 products; SHA-256 `eb57f556796a841772a3074b7ba5b986556c2a65776a39c7e5dba1c7948167e7` |
| Temporal registry | 68 products; SHA-256 `ec716a5ea68fd4cf9fb3c2ef19a0d40caee2a75957780d942b8302bee5c13b24` |
| HMSFR normalized source | Not modified by Phase 10; its expected source checksum remains recorded as `b70628f9785553a9953b73e8f330811d4978de71a36153168a983db6b09920ed` |
| Phase 7 Q2 source snapshot | Regression fixture SHA-256 `eae0d2885dc63107792ad0472b27b4193e6dc36693f20c1b11da972230797ea5` |
| Phase 8 catalog | Regression fixture SHA-256 `e6701e98793c8f2070f1ebec06cd703f32e4f0d2f758b783d4773871e145944c` |

The existing `/api/domain-readiness` HTTP 500 condition remains outside this
workspace and was neither used as scientific input nor retested as a Phase 10
result.

## Changes

| File | Reason |
|---|---|
| `scientific-cartography/cross-object-temporal-comparison-engine.mjs` | Deterministic, fail-closed product-contract validation and pairwise verdicts. |
| `scientific-cartography/cross-object-temporal-comparison.test.mjs` | Positive, negative, incomplete-data, sampling, and multi-pair rule tests. |
| `scientific-cartography/temporal-analysis-workspace.mjs` | Loads the separate frozen temporal registry, renders selected product contracts, verdict reasons, raw-artifact links, and reproducible JSON export. |
| `scientific-cartography/index.html` | Adds the Phase 10 workspace controls and responsive presentation. |
| `scientific-cartography/phase10-cross-object-comparison.acceptance.mjs` | Browser acceptance across viewports/locales and both comparable / non-comparable cases. |
| `scientific-cartography/phase9-temporal-analysis.test.mjs` and `.acceptance.mjs` | Preserves Phase 9 regression assertions while accounting for the cache token and separate Phase 10 comparison table. |

## Comparison contract

Each selected product requires: product ID, canonical object identity, quantity,
unit, measurement definition, time coordinate, time system, sampling statement,
source and provenance hash. Missing fields result in `INSUFFICIENT_DATA`.

`NOT_COMPARABLE` is returned for a quantity, unit, measurement-definition,
time-coordinate or time-system mismatch. Different sampling produces
`COMPARABLE_WITH_LIMITATIONS` only when all core semantic fields match; it does
not permit resampling. No interpolation, gap filling, coordinate conversion,
unit conversion, baseline alignment, correlation calculation, or causal
interpretation is implemented.

The default Kepler-75 flux / BJD-TDB selection and Earth trajectory / UTC epoch
selection is deliberately `NOT_COMPARABLE`. Earth–Mars trajectories are
`COMPARABLE_WITH_LIMITATIONS`: they are model-derived temporal evaluator
products for different canonical objects, and the result is descriptive only.

## Verification actually executed

| Check | Result |
|---|---|
| Phase 10 contract unit tests | 5/5 PASS |
| Phase 9 numeric fixtures | 41/41 PASS |
| Phase 7, Phase 8, temporal-registry integration regression | 18/18 PASS |
| Cumulative executed deterministic assertions | 64/64 PASS |
| Frozen registry SHA-256 checks | 2/2 PASS |
| Phase 9 local browser regression | 3/3 viewports and 4/4 locales PASS; 0/0/0 console/HTTP/network failures |
| Phase 10 local browser acceptance | 3/3 viewports and 4/4 locales PASS; 0/0/0 console/HTTP/network failures |

Browser artifacts: `/tmp/pcs-phase10-browser/report.json` and
`/tmp/pcs-phase10-phase9-regression/report.json` (ephemeral local QA output;
not repository evidence).

## Limitations and unresolved work

1. The 68 frozen temporal products are evaluator/model-derived products; the
   workspace does not claim they are cross-calibrated observations.
2. Present source-backed cross-object examples are limited. The Kepler-75 vs
   solar-system selection correctly reports `NOT_COMPARABLE`; no invented
   cross-astronomical measurement is introduced to make a positive example.
3. Production asset parity, Cloudflare deployment record, live console/network
   validation, and `/api/domain-readiness` status are **unverified for Phase
   10** because nothing has been committed, pushed, or deployed.

## Reproduction / human acceptance

After an authorized deployment, open:

`/PCS_OBSERVATORY/scientific-cartography/?object=kepler-target%3A757450&product=temporal-analysis-workspace`

1. In **Phase 10 · Cross-Object Temporal Comparison**, confirm the default
   Kepler-75 + Earth trajectory verdict is `NOT_COMPARABLE` and that concrete
   quantity/unit/time reasons are printed.
2. Select Earth and Mars **TRAJECTORY** only; confirm
   `COMPARABLE_WITH_LIMITATIONS` and no claim of causality/equivalence.
3. Open each product's separate artifact link and export **COMPARISON
   CONTRACT**; verify product IDs, canonical identities, provenance hashes,
   rules, prohibitions, and raw-vs-derived data levels are present.

## Next action

Review the local changes and report. An explicit authorization is required
before committing, pushing, deploying, or conducting production QA.
