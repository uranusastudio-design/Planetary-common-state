# Deep Space Track A ↔ Track B Coverage Matrix

Baseline: `705fffed374feaf2a24b5334b4e151de9cf31e82`
Scope: coverage audit only; visual pixel parity is out of scope.

## Interpretation

- **Track A** is the interactive Deep Space Viewer/runtime.
- **Track B** is Scientific Cartography, consisting of the unchanged 114-product gallery plus the separate frozen 68-product temporal family.
- A blank Track B cell means **no dedicated product evidenced**, not that source data does not exist.
- A proposal for a missing Track B product is admissible only when canonical data already supports it. No missing geometry may be invented to fill a matrix cell.

## Coverage

| Scale / route | Track A runtime | Canonical scientific state | Track B scientific products | A↔B status / gap |
|---|---|---|---|---|
| Earth System | Shared Viewer; scientific epoch controls | Horizons DE441 promoted state | `EPOCH_STATE`, `MULTI_EPOCH_STATE`, `TRAJECTORY`, `STATE_VECTOR` | Exact state/vector/trajectory parity within audited epochs; frozen |
| Planetary System | Parent focus + representative satellite orbits | Major-body ephemeris plus bounded satellite mean-orbit semantics | Temporal products for promoted major objects; no blanket satellite family | Supported objects aligned; universal satellite parity is not claimed |
| Solar System | Major bodies, dwarf/small bodies, comets/interstellar and context | Source-specific ephemeris or model states | 68 temporal products for 17 objects; orbit/context products for eight comets and 1I/2I/3I | Eligible objects covered; `1I` temporal request refuses outside domain; no unsupported promotion |
| Outer Solar System Context | Camera/context route over Solar System registry | Same object-level state contracts | Object-level products only | No standalone outer-context product required by current canonical data |
| Nearby Stars 10/25/50/100 pc | Gaia GCNS catalog renderer and bounded motion comparison | Catalog-epoch positions; partial/null kinematics | None dedicated | **Gap:** Track B catalog-position plate could be scientifically supported from canonical coordinates; temporal trajectory/state-vector products are not supported for the family |
| Milky Way | Catalog + reconstruction + accepted bounded model evolution | Mixed observed, reconstructed and representative layers | None dedicated | **Gap:** static source-separated catalog/reconstruction plates are supportable; full galaxy trajectory or field is not |
| Galactic Center | Shared Milky Way renderer, two anchors | Adopted origin + Sgr A* literature anchor | None dedicated | **Gap:** anchor/context plate supportable; independent population/dynamics product blocked by source/acceptance |
| Magellanic System | Shared renderer, LMC/SMC anchors and sparse routed objects | McConnachie anchors; limited compact matches | None dedicated | **Gap:** anchor catalog plate supportable; independent dynamics/trajectory not supported |
| Local Group | 102 catalog rows + MW anchor, search/card/uncertainty | Heliocentric Galactic Cartesian; partial velocities | 5: catalog, member-distance, radial-velocity, subgroup, composite | Canonical data coverage exists; Track B does not add unsupported temporal evolution |
| Nearby Galaxy Groups | 77 groups + 456 galaxies | Published group membership and measured-distance semantics | 6: groups, members, distance, velocity and composites | Canonical data coverage exists; missing unified deduplication remains outside products |
| Virgo Cluster | 1,589 EVCC rows on representative shell | Angular/redshift catalog; M/P membership; partial radial velocity | 5: centre, members, membership, velocity/redshift, composite | Track B correctly remains catalog/scientific map, not 3D trajectory |
| Laniakea | CF2 groups/vectors + CF4 basin | Measured group context separated from reconstructed watershed | 11 total: 3 CF2 context + 8 CF4 basin products | Broad static/reconstruction coverage; no field/evolution admission |
| Local Cosmic Web | CF4/2MRS catalogs, six watersheds, 512 vectors | Discrete catalog/reconstruction samples | 15 products | Broad product coverage; no complete wall/void geometry and no 4D field |
| Cosmic Web | SDSS/BOSS catalogs and reconstructions | Catalog, density bins, filament spines, void centres; survey masks retained | 12 products | Same-data contract exists; Viewer and Cartography human acceptance pending; no walls product |
| Observable Universe | Planck/JADES/model landmarks + inner survey context | Past-light-cone maps/spectra and model-derived distances | 19 products | Scientific Cartography is broad; scale-level human freeze not evidenced; no object motion |

## Track B inventory evidence

- Frozen base gallery: **114 products / 19 objects**, SHA-256 `eb57f556796a841772a3074b7ba5b986556c2a65776a39c7e5dba1c7948167e7`.
- Frozen temporal family: **68 products / 17 objects**, exactly four product classes per object.
- Large-scale registered coverage: Local Group 5; Nearby Galaxy Groups 6; Virgo 5; Laniakea 11; Local Cosmic Web 15; Cosmic Web 12; Observable Universe 19.
- No dedicated Track B products were found for Nearby Stars, Milky Way, Galactic Center, or Magellanic System.

## Admissible A→B follow-up products

These are candidate audits/phases, not implemented products:

1. **Nearby Stars catalog-position plate:** use frozen GCNS coordinates, tier selection and null semantics; no trajectory arrows except source-supported bounded landmark proper motion.
2. **Milky Way source-separated plate family:** separate HMSFR/Gaia observations from reconstructed structure and representative tracers; do not flatten all layers into one fidelity claim.
3. **Galactic Center anchor plate:** only the adopted origin, Sgr A* anchor, uncertainties and frame chain; no inferred population.
4. **Magellanic anchor/context plate:** LMC/SMC and already-routed catalog objects only; no inferred system dynamics.
5. **Acceptance closure for existing large-scale products:** human scientific/visual review of already-generated Laniakea, Local Cosmic Web, Cosmic Web and Observable Universe products before any new geometry work.

## Explicitly inadmissible gap-filling

- No generic galaxy trajectory, universal expansion animation, inferred Virgo 3D member distance, fabricated Cosmic Web wall, closed void surface, synthetic Laniakea boundary, or continuous 4D field.
- No promotion of screen interpolation, camera motion, LOD, vector glyphs, or Milky Way representative particles to scientific state.
- No reopening of the frozen 114-product registry, 68 temporal products, Track A temporal contracts, or Semantic Adapter merely to make coverage symmetrical.
