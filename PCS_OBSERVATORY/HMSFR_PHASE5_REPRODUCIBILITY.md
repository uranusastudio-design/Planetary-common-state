# HMSFR Phase 5 Reproducibility

Date: 2026-10-26 (Asia/Taipei)  
Result: **REPRODUCIBLE WITH VERSIONED CONTRACT PIN**

## Reproduced failure

The accepted Phase 5 test reproduced as 7/8 PASS. Rebuild changed `scientific.json` from accepted SHA-256 `1485a3ba…173d` to `643ca88d…0105`.

## Root cause

- Historical accepted source contract: commit `4e6e662a…`, SHA-256 `87664ede…afa`.
- Current shared source contract: SHA-256 `71fef33b…115`.
- Drift commit: `62f9f5da…` added Sgr A* provenance/capability metadata.
- HMSFR source snapshot SHA-256 remains `b70628f9…20ed`; 199 records, order, numerical values, coordinates and CSV are unchanged.
- Phase 5 builder used the whole mutable shared contract hash even though it consumes only the unchanged `coordinateFrame`.

Classification: **changed source metadata + unpinned contract dependency**. Not source-data, normalization, ordering, serialization, or expected-hash drift.

## Repair

`hmsfr-phase5-contract-pin.json` records the historical accepted contract hash, release commit, frame ID, reason and no-rewrite policy. The builder validates that the current consumed frame ID still matches, then uses the accepted contract identity for this historical product only. The current shared source contract remains untouched.

No expected hash was changed. No accepted output was manually overwritten. Rebuild now reproduces all accepted Phase 5 files and the deterministic test passes 8/8.

Formal freeze: **NO**; the accepted historical artifact remains preserved.
