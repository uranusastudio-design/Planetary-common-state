# DEMO V1 data in the PCS 4D Viewer

Task started 2026-11-24 (Asia/Taipei). Source baseline: `5dd74726913265994c6a5d5fcfc2c46dca85665c`; isolated branch `codex/4d-demo-v1-data`.

## Task contract

Make every registered Scientific archive DEMO V1 product accessible inside the existing 4D Viewer, including its original numerical records, source information, limitations and exports. Native spatial data receives an interactive view in its declared coordinates; angular, photometric, spectral and parameter data retains its own scientific presentation. A three-dimensional camera does not create missing physical dimensions or missing observation times.

Allowed changes: the isolated `PCS_OBSERVATORY/experimental/pcs-4d-layered-viewer/` directory and this documentation. Scientific Cartography, Observation Body, source artifacts, provenance hashes, Phase 10 contracts and the repaired 314 return records remain unchanged. No new propagation, interpolation, resampling, time-system conversion, artificial radius or synthetic observation is admitted.

## Inventory and dependencies

The gallery merges 14 product registries into **218 entries**, **217 distinct product IDs**, **63 canonical product objects** and **34 classes**. Entry identity must include registry membership: a Halley sky-map product ID occurs in two registries. The 218 entries comprise 114 base products, 68 temporal products, four nearby-star products, one HMSFR product, five source-coverage products, two Phase 5 products, two Phase 6 products, one product each for Phases 7/8/9 and 19 DEMO catalog products.

The DEMO catalog products contain **44,608 source records**, including 2,306 filaments with 102,417 stored vertices and 1,228 void centers. These counts describe the frozen archive coverage, not a complete astronomical census. The unregistered Paper Analysis / Cartography composition contains 199 HMSFR records and is included as a related supplement rather than a fictitious additional registry product.

Some sequence products expose a view manifest while their numerical paths are in a sibling `scientific.json`. Fifty-five base products expose metadata whose `render-input.json` may contain only three diagnostic points; these cannot stand in for their full upstream source. Kepler-75's multi-quarter product references 17 separate shards containing 69,302 measurements. The connector must preserve these dependencies instead of presenting metadata as complete data.

## Scientific admission boundaries

- Native AU, pc, kpc, Mpc/h and Mpc products retain their source units and frames. Independent product views do not imply cross-frame or cross-unit comparability. This work does not certify the unresolved Level 14/15 or purple-bubble scaling.
- Static catalog epochs, camera-view sequences, orbit geometry, quarter-coverage masks and BJD_TDB photometry are distinct from UTC orbital time samples. They are never placed on one inferred timeline.
- The 68 temporal products cover 17 objects with 64 stored trajectory samples each. Eight planets and five dwarf planets use the existing admission checks. The Sun requires a verified origin-by-definition branch. Two interstellar objects require additional pinned frame/time evidence and explicit unknown acquisition metadata.
- **Moon FRAME_CONFLICT:** frozen temporal output declares a heliocentric frame while its upstream source center is Earth (`500@399`); the frozen evaluator does not add Earth's position. Preserve the original product, disclose the conflict and exclude it from heliocentric comparison. Do not silently repair a frozen artifact.
- The 2I/Borisov and 3I/ATLAS samples are model-derived and lie outside their observational arcs. A source generation timestamp is not an acquisition timestamp. Missing acquisition time remains null with an explicit reason.
- Void markers remain constant-size centers. No source-supported radius, uncertainty volume or collision conclusion is inferred.

## Execution and acceptance

1. Pin all 14 registries and necessary product dependencies without rewriting source data; retain both memberships of duplicate product IDs.
2. Load numerical products on selection, verify fetched bytes, expose complete records through search and pagination, and load large quarter/map collections explicitly.
3. Provide native coordinate interaction where supported, original figures and data tables elsewhere, and clear failure or incompatibility states. Selecting a new product must clear stale content; failed loads cannot silently keep another product's view.
4. Extend sample-only orbital admission from five to 16 compatible objects; expose the Moon conflict. Preserve the existing Earth/Mars numerical results and Phase 10 rejection of Kepler/Earth.
5. Check all 218 product entries and related data paths, source-row counts, nulls, hash failures, native coordinate invariance, complete export provenance and responsive browser interaction. Run the frozen-tree checker, existing release guards and Phase 10 regressions.
6. Publish the scoped change through a reviewable PR, then verify the actual production URL and its source hashes. Build success alone is not deployed-visible acceptance.

Stop the affected admission path if provenance, frame, time semantics or source bytes cannot be verified. Keep the original data accessible with its limitation; do not substitute another product. HA-03/HA-04, FORMAL_FREEZE and Phase 11 are not advanced by software acceptance.

## Verification record

Local acceptance completed 2026-11-25 (Asia/Taipei):

- **40/40** archive, source-admission and scientific-analysis tests passed. All 218 entries load; all 44,608 DEMO records and all 69,302 Kepler quarter rows match their original products. Planck frequency chunks and numerical SMICA fields remain independently accessible.
- **12/12** existing Cartography integration, return-contract and Phase 10 compatibility tests passed, including preservation of the 314 repaired return records. The frozen Cartography tree and all 12 pinned external inputs passed verification.
- The existing orbital browser suite passed nine acceptance groups, including camera/layer invariance, exact stored-time controls, seven exports, partial/total source failure and mobile layout.
- The archive browser suite passed eleven acceptance groups, including complete registry membership, raw-coordinate invariance, full-record pagination/search, original figures, lazy-quarter export provenance, Moon conflict, failed/hash-tampered source isolation, selection races and 390px layout. There were zero uncaught page exceptions in either suite.
- The original five complete orbital contracts retain SHA-256 `b30b11b1b1d307213c8384a16853c8a9158ae379070a091bee614dceaa6a3511`. Earth/Mars numeric comparison results are unchanged. All 1,024 admitted trajectory samples reproduce from the pinned original evaluator in tests only.
- Manifest reproduction verifies **1,320 pinned source files**; the isolated release manifest covers ten page/runtime/data-index assets. A bounded product cache prevents accumulation when browsing the full library. Evicted collections are re-fetched and verified instead of being substituted.

Evidence: [archive browser report](evidence/pcs-4d-demo-v1/archive-browser-report.json), [orbital browser report](evidence/pcs-4d-demo-v1/orbital-browser-report.json). Full logs and screenshots are retained in `/workspace/pcs-4d-demo-v1-verification/`.

Main advanced during implementation to `8b80aa9bf9ca146b83c5d319f84967d7afd2d783`. Its two research-workspace fixes were preserved by fast-forward integration. Their pre-existing two-file integrity mismatch is resolved by [documented metadata-only reconciliation](PCS_RESEARCH_RELEASE_READMISSION_20261126.md), backed by identical local, remote and production bytes. The 30 existing release/cache/dependency guards are retained without modification. No source rollback or test relaxation is part of this integration.

Reproduce the data and source checks from the repository root:

```sh
node --test PCS_OBSERVATORY/experimental/pcs-4d-layered-viewer/*.test.mjs
node PCS_OBSERVATORY/experimental/pcs-4d-layered-viewer/build-archive-manifest.mjs --check
node PCS_OBSERVATORY/experimental/pcs-4d-layered-viewer/verify-release.mjs
python scripts/verify-cartography-freeze.py
```

Both browser scripts in the isolated directory accept `PCS_4D_ORIGIN` for verification of the actual deployed site. The archive suite uses `PCS_4D_ARCHIVE_EVIDENCE` and the orbital suite uses `PCS_4D_EVIDENCE` to retain their reports and downloads.

The later main commit `9a3bad71` and its [2026-11-25 five-body data acceptance](../PCS_OBSERVATORY/docs/DEEP_SPACE_4D_VIEWER_DATA_ACCEPTANCE_2026-11-25.md) are preserved. That record applies to viewer `31852de4`; it is not silently extended to the additional products or new version. Expanded-source admission, software tests and publication checks here are separate from independent scientific/human acceptance.
