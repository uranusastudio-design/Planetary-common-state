# Deep Space 4D Phase 2 — Trajectory / Evolution Field

Status: **PRODUCTION / VERIFIED / HUMAN ACCEPTED / FROZEN**

Human acceptance: **PASS — Alvin Lin, 2026-10-05 (Asia/Taipei)**

Accepted implementation: `ba3cd70304a9cbe1bb709188e5f1b908280cc28d`

## Scientific chain

`SOURCE → CANONICAL → TEMPORAL STATE X(T) → DERIVED TRAJECTORY Γ[T0,T1]`

Phase 2 never writes a derived state or trajectory back into source or canonical records. A trajectory is a sampled view of independently evaluated physical/model states; frame-by-frame screen motion is not a scientific integrator.

## Evolution classes

Every request resolves to exactly one closed class:

- `EPHEMERIS_PROPAGATED` — Sun, Mercury, Venus, Earth, Moon, Mars, Jupiter, Saturn, Uranus, Neptune inside the promoted Horizons DE441 domain; the five promoted dwarf-planet Horizons records; and selected cached Horizons interstellar objects where their own sample domain supports the epoch.
- `MEASURED_KINEMATIC` — reserved for records whose complete measured kinematic contract is connected; no current product is promoted merely from visual continuity.
- `MODEL_EVOLVED` — selected SBDB small-body osculating-element states, explicitly model-derived and not relabelled as numerical ephemeris.
- `STATIC_REFERENCE` — Milky Way reconstruction, Laniakea, and Local Cosmic Web products without a validated evolution product.
- `PAST_LIGHT_CONE_ONLY` — Cosmic Web, Planck, and Observable Universe observational products.
- `INSUFFICIENT_TEMPORAL_DATA` — nearby-star and galaxy-family products lacking a complete connected temporal state for this interface.
- `UNKNOWN` — unrecognized products. Unknown never becomes motion.

## Validated authoritative domain

The Phase 2 Solar System scrubber exposes only the promoted JPL/Horizons DE441 domain recorded in `PCSSolarSystemMajorBodyDataset.coverage`: `2025-01-01T00:00:00.000Z` through `2028-01-01T00:00:00.000Z`.

Existing separately-labelled long-horizon PCS/JPL controls remain available under their own provider and model contracts. They are not presented as Phase 2 authoritative ephemeris trajectories.

## Temporal modes

- `OBSERVED` — Phase 1 past-light-cone arrival semantics.
- `SYNCHRONIZED` — Phase 1 common-reference-epoch geometric state.
- `EVOLVED` — Phase 2 supported physical/model state evaluated at another scientific epoch.

The displayed scientific clock is the epoch used to reconstruct body state. Camera state, display motion, and physical velocity remain separate.

## Failure behavior

- Outside an authoritative product domain: `OUTSIDE VALIDATED TEMPORAL DOMAIN`.
- Static or insufficient products: `TEMPORAL EVOLUTION UNAVAILABLE`, `PAST LIGHT CONE ONLY`, or `INSUFFICIENT TEMPORAL DATA` with `geometryMotion: false`.
- No generic circular orbit, mesh rotation, pixel-derived velocity, fabricated galaxy motion, or synthetic cosmic expansion is added.

## Acceptance state

Automated and local browser evidence passed before release. Alvin explicitly accepted
and froze the deployed Phase 2 implementation on 2026-10-05. This freeze records that
human decision; it does not reinterpret any source, state, trajectory, or temporal mode.

## Change control

The Phase 2 implementation and the meanings of `OBSERVED`, `SYNCHRONIZED`, and
`EVOLVED` are frozen. Any incompatible change requires an explicit unfreeze decision,
documented scope and risk, rollback path, and complete Phase 1 and Phase 2 revalidation.
