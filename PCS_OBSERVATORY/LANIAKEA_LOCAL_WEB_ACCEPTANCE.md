# Laniakea + Local Cosmic Web Acceptance

## Automated and rendered validation

- Focused renderer/data tests: 20/20 PASS.
- Full suite: 1309/1312 PASS; two failures are pre-existing Event feed evidence and Population/Daily Brief CSS contracts. No new regression.
- Laniakea: CF2 catalog, CF4 basin, velocity-off default, search/card, mobile, and resource lifecycle rendered.
- Local Cosmic Web: individual watershed searches; velocity, watershed, wall/reference, void, repeller, unknown coverage, combined, 1440×900, 1920×1080, and 390×844 scenes rendered.
- 20× Laniakea→Local Web: Viewer 1, Canvas 1, primitives 4→4, dataSources 4→4, moveEnd listeners 4→4.
- Required console exceptions: 0. Required network failures: 0.

## Root-cause verdict

| Candidate | Verdict |
|---|---|
| A source distribution | CONTRIBUTING: radial limits and all-sky selection create coverage envelopes |
| B coordinate transform | SOURCE XYZ PASS; display-radius mapping failed |
| C renderer normalization | ROOT CAUSE: logarithmic radial compression |
| D fixed-radius sphere | NOT PRESENT |
| E sampling/LOD | CONTRIBUTING: sparse deterministic samples and all-on point saturation |
| F reconstruction hidden/weak | ROOT CAUSE for Laniakea: basin absent from that scale |
| G wrong scale extent | ROOT CAUSE: camera far plane clipped linear extents |
| H catalog/reconstruction mixing | CONTRIBUTING; repaired with explicit layers/defaults |
| I camera projection | CONTRIBUTING; camera extent repaired without moving data |

## Visual evidence

- Laniakea: `artifacts/laniakea-local-web-reaudit/laniakea-camera2/`
- Local Cosmic Web: `artifacts/laniakea-local-web-reaudit/local-cosmic-web-final/`

## Remaining limitations

- Human scientific/visual acceptance remains pending.
- CF2 vectors are radial only, not full reconstructed 3D flow.
- Catalog LOD is deterministic but not density/filament weighted.
- Reference-only walls/filaments have no fabricated full geometry.
- Headless performance is not a physical-GPU guarantee.

**READY FOR HUMAN VISUAL + SCIENTIFIC ACCEPTANCE. NOT FROZEN.**
