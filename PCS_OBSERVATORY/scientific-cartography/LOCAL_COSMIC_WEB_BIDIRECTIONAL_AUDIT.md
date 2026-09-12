# LOCAL COSMIC WEB — BIDIRECTIONAL DATA / SEMANTICS AUDIT

## Failure layer

The current limitation is not source absence. It is **mixed scientific semantics plus incomplete Cartography product specification**. The interactive Viewer combines catalog, derived-distance, velocity-reconstruction, watershed, repeller and reference-context layers. These must not be flattened into one product.

## Inventory

| Layer | Source / exact local count | Frame / unit | Fidelity | Canonical / Viewer state | Cartography readiness |
|---|---|---|---|---|---|
| CF4 galaxies | 55,877 source and accepted; 6,643 deterministic render LOD | ICRS + Galactic + Supergalactic Cartesian; Mpc | OBSERVED / DISTANCE-INDICATOR DERIVED | Runtime-local IDs `pcs:cf4:galaxy:*`; Viewer exists | PARTIAL — scientific CSV/map spec possible, unified canonical-search coverage incomplete |
| CF4 groups | 38,053 source and accepted; 7,924 render LOD | Supergalactic Cartesian; Mpc | PECULIAR-VELOCITY DERIVED | Runtime-local IDs `pcs:cf4:group:*`; Viewer exists | PARTIAL — group/velocity map needs separate encoding spec |
| 2MRS galaxies | 44,599 source; 43,533 accepted; 1,066 rejected; 4,361 render LOD | sky + representative Supergalactic context; Mpc derived from `cz/74.6` only for display | OBSERVED SPECTROSCOPIC REDSHIFT + REPRESENTATIVE DISTANCE CONTEXT | Runtime-local IDs `pcs:2mrs:galaxy:*`; Viewer exists | PARTIAL — must not label display coordinate as direct distance |
| Velocity field | 512 runtime vectors | Supergalactic; source grid values × published factor 52; display arrow capped at 12 Mpc | OBSERVATION-DERIVED RECONSTRUCTION | Viewer exists | PARTIAL — arrow length is encoding, not distance; formal Cartography spec absent |
| Watersheds | Full source grid 2,097,152 voxels; 6 named basins; normalized boundary samples 490/1352/671/977/673/1143 | Supergalactic Cartesian; Mpc/h; 7.8125 Mpc/h grid | WATERSHED RECONSTRUCTION | Canonical structure IDs exist; Viewer samples exist | Laniakea PASS; other five BLOCKED for full-volume product because only boundary samples are normalized |
| Repellers | Full source grid 2,097,152; 3 named regions; boundary samples 248/826/7281 | Supergalactic Cartesian; Mpc/h | OBSERVATION-DERIVED RECONSTRUCTION | Canonical structure IDs and Viewer samples exist | PARTIAL — repeller ≠ void; product semantics not accepted |
| Walls / filaments | 3 reference anchors | Supergalactic context | CATALOG-DERIVED or OBSERVATION-DERIVED RECONSTRUCTION | Reference anchors only | BLOCKED — no validated machine-readable wall/spine geometry for complete maps |
| Voids | 3 reference anchors | Supergalactic context | RECONSTRUCTED REFERENCE CONTEXT | Reference anchors only; no spherical holes | BLOCKED — no validated boundary geometry in this bundle |
| Clusters | Virgo and Coma anchors | Supergalactic context | CATALOG-DERIVED | Reference anchors; authoritative scale records live elsewhere | REFERENCE CONTEXT only |
| Unknown / coverage | 91% 2MRS sky within selection; Zone of Avoidance unfilled | N/A | UNOBSERVED / UNKNOWN | Viewer notice exists | Must remain unfilled |

## Identity counts

- CF4↔2MRS cross-match: 11,687 resolved, 8 ambiguous, 44,182 unmatched.
- `CONNECTED SOURCE`, `LOCAL RECORD`, `CANONICAL OBJECT`, `SEARCHABLE OBJECT`, `RENDERABLE OBJECT`, and `CARTOGRAPHY-CAPABLE OBJECT` are not equivalent.
- The unified Deep Space canonical-search manifest does not currently include the full CF4/2MRS local-cosmic-web population. Runtime-local IDs therefore must not be reported as complete global canonical Search coverage.

## Structure safety

The six basins are unequal: Laniakea 4,079 voxels; Apus 19,972; Hercules 6,595; Lepus 16,959; Perseus–Pisces 10,067; Shapley 16,589. Any future comparative Cartography must preserve common Supergalactic units, relative physical scale, centroid, extent and orientation. Independent auto-fit/equal-size normalization is forbidden.

## Decision

No new Local Cosmic Web graphical product is promoted in this iteration. Capability metadata is connected, but final Cartography products remain deferred until full normalized geometry and human semantic acceptance exist.
