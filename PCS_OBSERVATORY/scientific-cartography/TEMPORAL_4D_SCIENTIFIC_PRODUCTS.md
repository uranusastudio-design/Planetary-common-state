# Temporal / 4D Scientific Products — Phase 1

Status: **PRODUCTION / VERIFIED / HUMAN ACCEPTED / FROZEN**

Human acceptance was recorded on 2026-10-07 after cross-track parity, reversibility,
fail-closed behavior, product identity, production delivery, and rendered trajectory
clearance were verified. The freeze applies to the Track B temporal product contract,
its 68 accepted scientific products, and their display-only projection boundary. It
does not promote object states or trajectories to Field products and does not freeze
unrelated Scientific Cartography candidates.

## Scientific position

- **Definition:** Track B consumes the frozen `PCSDeepSpaceTemporalEvolution` interface.
- **Software result:** deterministic `EPOCH_STATE`, `MULTI_EPOCH_STATE`, `TRAJECTORY`, and `STATE_VECTOR` products are generated from `stateAt(T)` or `trajectory(T0,T1)`.
- **Limitation:** these products are object states and trajectories, not spatial or spatiotemporal fields. No Field Layer admission is requested.
- **Validation boundary:** automated parity proves that exported numbers equal the accepted evaluator output. It does not independently validate the underlying ephemeris model.

## Deterministic epochs

- `T0 = 2026-06-01T00:00:00.000Z`
- `T1 = 2026-07-01T00:00:00.000Z`
- `T2 = 2026-08-01T00:00:00.000Z`
- trajectories use `T0 → T2`, 64 accepted evaluator samples.

Each multi-epoch state is evaluated independently through `stateAt`. No glyph displacement or rendered-position differencing is used. `STATE_VECTOR` is emitted only when the accepted state includes a source velocity vector.

## Eligibility audit

The machine-readable matrix is in `output/temporal-4d-v1/catalog.json`.

- audited objects: 5,383;
- epoch / multi-epoch / trajectory eligible: 5,382;
- state-vector eligible: 17;
- initial product objects: 17;
- generated products: 68;
- refusal: `interstellar:1I` at the fixed 2026 epochs — `OUTSIDE VALIDATED TEMPORAL DOMAIN`.

The audit covers Sun, Mercury, Venus, Earth, Moon, Mars, Jupiter, Saturn, Uranus, Neptune, five promoted dwarf planets, three interstellar objects, and the currently normalized SBDB main-belt records. The initial product set is intentionally bounded to the 17 objects with accepted state vectors at all three fixed epochs; audit eligibility does not force product instantiation.

## Coordinate integrity

`scientific.json` stores scientific coordinates and their SHA-256 identity. Display projection is stored separately under `display_coordinates`; plate rendering uses an XY orthographic transform and never replaces the source coordinates. JSON and CSV are the scientific exports; SVG is the reproducible plate.

## Registration and change control

The frozen `product-gallery-registry.json` remains byte-identical and retains 114 entries. Temporal products are registered separately in `output/temporal-4d-v1/registry.json`, then merged by the Scientific View client. Object, product type, epoch, or epoch range are exact selectors; there is no substitute product or stale-frame fallback.
