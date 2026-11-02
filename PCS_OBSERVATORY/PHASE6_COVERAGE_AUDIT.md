# Phase 6 Scientific Coverage Audit

## Scope

**Fact:** The current matrix contains 276 scale×class combinations: 22 enabled and 254 disabled. Every disabled row is preserved in `scientific-cartography/output/phase6-products-v1/disabled-combination-audit.json` with an explicit Phase 6 disposition.

## Ranked gaps

1. **12 `RENDERER_GAP` rows — HOLD.** All represent `VOID` across different scales. The verified registry has center markers and reconstructed structures, but no admitted source-backed void-boundary geometry. A new renderer alone cannot turn centers into volumes.
2. **11 `CONTRACT_GAP` rows — HOLD.** These are EXOPLANET rows outside the already-supported Milky Way host-position product. Kepler host positions cannot be copied to unrelated physical scales, and angular host coordinates are not resolved planet positions.
3. **24 `HOLD` rows — preserve.** Existing SIMBAD supernova and CHIME/FRB snapshots do not yet have sufficient explicit redistribution/derived-export evidence for a new Cartography release.
4. **195 `NO_MATCHING_PRODUCT` rows — preserve.** No compatible product/source pair exists in the current verified registry.
5. **12 `NOT_APPLICABLE` rows — preserve.** These are scientifically inapplicable and are not counted as missing data.

## Four-way audit classification

- Existing verified source can directly enable a disabled combination: **0**.
- Source exists but requires a new rights/scientific contract: **24**.
- No compatible product or source: **218** (`195 NO_MATCHING_PRODUCT + 11 CONTRACT_GAP + 12 geometry-dependent RENDERER_GAP`).
- Scientifically not applicable: **12**.

## Prioritized implementation plan

1. Reuse the Phase 5 Human-PASS Kepler source inside already eligible `MILKY_WAY × STAR` and `MILKY_WAY × EXOPLANET` combinations.
2. Add a reusable observation-coverage sequence renderer driven only by exact Q1–Q17 source masks.
3. Add versioned study contracts and a fail-closed compatibility engine.
4. Do not enable new matrix rows until authoritative geometry, rights, frame/epoch/unit contracts, and renderer validation are all present.

## Limitation

This audit is a registry/source-contract result, not evidence that no suitable astronomical source exists in the world. It states only what the currently verified PCS corpus can support without new evidence.
