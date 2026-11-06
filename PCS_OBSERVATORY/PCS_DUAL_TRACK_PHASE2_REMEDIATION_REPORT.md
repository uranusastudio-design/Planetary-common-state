# PCS Dual-Track Phase 2 Remediation Report

Date: 2026-10-22 (Asia/Taipei)
Mode: dual-track audit + bounded local implementation. No commit, push, deploy, formal freeze, or frozen registry modification.

## Actual base and safety

- Dirty primary checkout: `41d99dcb967302bb153fda5f5c892e115d5259e3`, branch `main`, ahead 3 / behind 475 after fetch. Existing modified/untracked files were inventoried and not touched.
- Current `origin/main`: `87b41257b789566c4358c9bad4d486d73316f9fb` (unchanged from the last audit after fresh fetch).
- Isolated worktrees created:
  - Track A: `dual-track-phase2-track-a-20261022`, detached clean baseline `87b41257…`.
  - Track B: `dual-track-phase2-track-b-20261022`, detached clean baseline `87b41257…`.
- Production record (read-only): Cloudflare Pages deployment `1b22da32-e0a0-4ad4-ba71-78b8913f6109`, source `87b4125`, production branch `main`.

## Frozen boundary

| registry | count | SHA-256 | status |
|---|---:|---|---|
| `scientific-cartography/product-gallery-registry.json` | 114 | `eb57f556796a841772a3074b7ba5b986556c2a65776a39c7e5dba1c7948167e7` | unchanged; no diff from `origin/main` |
| `scientific-cartography/output/temporal-4d-v1/registry.json` | 68 | `ec716a5ea68fd4cf9fb3c2ef19a0d40caee2a75957780d942b8302bee5c13b24` | unchanged; no diff from `origin/main` |

No frozen scientific contract, source catalog, coordinate transform, product identity, or acceptance state was edited.

## Findings

### Track A

- All 18 physical-scale hierarchy items are reachable; no scale is greyed because of incorrect logic.
- Four items remain `CONDITIONAL` because their independent catalog/product coverage is incomplete: Galactic Center, Magellanic System, Local Group, Nearby Galaxy Groups.
- Cosmic Web and Observable Universe remain intentional `HOLD`; their existing source-supported scope is not expanded.
- Previously accepted Virgo, Laniakea, Local Cosmic Web, Milky Way, and lower scales were preserved.

### Track B

- Ten visible object/event filters were audited in UI order.
- Two unique source/product gaps: general Neutron Star and TDE.
- One unique renderer gap: GW HEALPix/localization probability geometry. Metadata, distance context, search, and non-point localization semantics exist; exact focus remains prohibited.
- No missing temporal information was converted into animation.
- No source-backed pairing was found incorrectly disabled; therefore no production gating was changed.

## Bounded local remediation

The existing browser acceptance gate searched `GW170817` and required the legacy string `SKY_PROBABILITY`. Canonical records now expose the more precise `POSITION_LOCALIZATION_REGION`, while the UI still correctly disables physical focus. This was a stale test assertion, not a product regression.

Changes made only to `deep-space-routing.acceptance.mjs`:

1. Accept either `SKY_PROBABILITY` or `POSITION_LOCALIZATION_REGION`, while still requiring `focusDisabled === true`.
2. Add the required 768×1024 tablet viewport to the existing responsive gate.
3. Add `en`, `zh-TW`, `ja`, and `ko` language-switch survival checks.
4. Record all ten class filter states for each of the ten routing-bearing scales on the first pass, making disabled-state counts deterministic and reviewable.

No UI, renderer, data, asset reference, source label, or frozen file was changed.

## Validation

### Deterministic tests

- Relevant routing, integration, compact spatial, unified card, HMSFR Phase 5, frozen registry and nearby-star product tests: **49/49 PASS**.
- Frozen 114/68 count and SHA checks: **PASS**.

### Real-browser local QA

- Chrome 156 through CDP against the isolated local worktree.
- Scale transitions: **30/30** across ten routing scales (three complete rounds).
- One Cesium viewer and one canvas retained across every transition.
- Viewports: 1920×1080, 1440×900, 768×1024, 390×844: **4/4 PASS**, no document horizontal overflow.
- Languages: en, zh-TW, ja, ko: **4/4 PASS** for routing-panel persistence and ten-filter integrity.
- Canonical GW170817 search: localization semantics visible; physical focus disabled; **PASS**.
- Relevant console errors: **0**.
- Required routing/compact-asset network failures: **0**.
- Evidence: `test-results/dual-track-phase2-local/acceptance-report.json` and eight viewport/language screenshots.

The first browser attempt failed before product navigation because no CDP listener remained at `127.0.0.1:18800`; this was classified as QA infrastructure failure. The isolated headless Chrome rerun completed successfully and supersedes it.

## Counts and disposition

| measure | result |
|---|---:|
| disabled PHYSICAL_3D scale×class pairings | 48 / 100 |
| unique source-gap classes | 2 |
| incorrect UI gating | 0 |
| unique renderer-gap classes | 1 |
| safe local feature activations | 0 |
| production/runtime behavior changes | 0 |
| test/QA harness files changed | 1 |
| reports added | 4 |

## Remaining HOLD items

- General Neutron Star and TDE require selected, versioned source ingestion and a scientific product contract.
- GW probability/localization geometry requires a bounded HEALPix product and renderer task; distance alone is insufficient.
- Complete Galactic Center/Magellanic member catalogs and dynamics remain prerequisites for independent scale completeness.
- Cosmic Web walls, Local Cosmic Web missing boundaries, and any continuous 4D field require authoritative machine-readable products; primitives or interpolation cannot substitute.
- Observable Universe must remain sparse/model-separated; no synthetic matter fill or expansion animation.

## Next priorities

- **Track A:** source-backed independent completeness plan for Galactic Center or Magellanic System; do not reopen accepted Virgo/Laniakea/Local Cosmic Web without a demonstrated regression.
- **Track B:** select and audit a versioned TDE or general neutron-star source before designing renderer/gating changes; alternatively scope a GW HEALPix localization renderer as a separate product task.
- HUMAN acceptance for the new test/QA changes: **PENDING**.
- Formal freeze: **NO**.
- Commit / push / deploy: **NO / NO / NO**.
