# Deep Space 4D State / Epoch — Phase 1 Temporal Contract

Status: **PRODUCTION / VERIFIED / HUMAN ACCEPTED / FROZEN**  
Human acceptance: **PASS — Alvin Lin, 2026-10-05 (Asia/Taipei)**

## Release evidence

- Feature commit: `bdb54834e2aef35f144e31dcd718ec54ce07dcef`
- Acceptance repair commit: `24ff99f18edc9fb689b79c2f043e41b1b01ffd59`
- Production deployment: `10bc24a4-642c-4bff-8421-c949cad58bda`
- Production host: `https://planetarycommonstate.org/PCS_OBSERVATORY/`
- Scientific Cartography frozen tree: `c40e25e146dbf4bff595b6b06fe7393824785a3e`

## Frozen contract

1. `OBSERVED` is a past-light-cone arrival state. Its source epoch and arrival epoch remain distinct.
2. `SYNCHRONIZED` is a supported geometric state evaluated at a common reference epoch.
3. Catalog epoch, observation epoch, source/emission epoch, arrival epoch, and reference epoch are distinct fields and must not be silently collapsed.
4. Solar System synchronization uses the deployed authoritative JPL/Horizons DE441 state-vector pipeline inside its promoted coverage.
5. Unsupported future requests fail closed. Phase 1 does not claim a universal prediction engine.
6. Source records and canonical coordinates are immutable inputs. Temporal states are derived products.
7. Missing temporal dimensions remain missing; visual continuity does not authorize inferred motion.
8. Larger-scale products remain classified by their actual temporal support and are not animated merely because a time control exists.
9. Object-card evidence groups preserve their expanded/collapsed state across periodic data refreshes.

## Change control

This contract may be extended by a later phase without changing the meanings above. Any incompatible change requires an explicit unfreeze decision, documented scope and risk, rollback path, and complete Phase 1 revalidation.
