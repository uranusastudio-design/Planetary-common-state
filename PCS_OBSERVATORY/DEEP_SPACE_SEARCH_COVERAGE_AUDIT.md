# Deep Space Search Coverage Audit

Audit date: 2026-09-05

## Architecture finding

There is no single global Deep Space canonical Search index. The UI has separate scale-local search paths:

1. Nearby Stars searches the currently loaded tier.
2. Milky Way / Local Group uses `searchPhase3`.
3. Nearby Groups → Observable Universe uses `searchPhase4`, which searches several catalogs sequentially and routes after the match.
4. Compact/transient Search is a separate class-filtered routing panel.
5. Kepler K1 lookup is a fallback relationship resolver, not a complete stellar Search index.

Therefore `SEARCHABLE` currently means “reachable through one of several active UI paths,” not “present in a unified index.” Multiple catalogs are searched first-match-wins; there is no result list or cross-catalog disambiguation.

## Exact coverage matrix

Counts below are deployed normalized records reachable by the relevant current search implementation after its catalog has loaded.

| Catalog / class | Normalized records | Searchable records | Excluded | Exclusion reason | Aliases / IDs | Coordinates indexed | Scale route |
|---|---:|---:|---:|---|---|---|---|
| Gaia 100 pc snapshot | 10,000 | 22 named landmarks reliably searchable | 9,978 | rows retain Gaia ID but no canonical/common name; current Nearby search is loaded-tier only | Gaia source ID + landmark aliases | RA/Dec, Cartesian pc | Nearby Stars / Milky Way bridge |
| Reid HMSFR | 199 | 199 | 0 | — | canonical/source IDs/aliases | RA/Dec, Galactic, Galactocentric | Milky Way |
| Milky Way structures/anchors | 14 | 14 | 0 | — | common aliases | Galactocentric | Milky Way / Galactic Center / Magellanic view |
| Kepler deployed stellar records | 12,719 | 12,719 | 0 within deployed subset | — | KIC, KOI where linked, Kepler designation, Gaia DR3 where present | RA/Dec + distance + Galactocentric | Milky Way |
| Kepler upstream stellar targets | 200,038 | 12,719 | 187,319 | deployment/3D subset not packaged as canonical focusable records | incomplete outside subset | source has footprint coordinates for 199,991 | Milky Way |
| Kepler TCE | 34,032 | conditional | up to 34,032 | fallback succeeds only when KIC maps to a deployed stellar record; TCE number itself is not a canonical result class | KIC relationship; no independent TCE result | inherited target position when resolvable | Milky Way |
| Kepler KOI | 9,564 | conditional | subset-dependent | same deployed-star dependency | KOI forms normalized by `searchK1` | inherited target position when resolvable | Milky Way |
| Local Group | 102 + Milky Way anchor | 103 | 0 | — | canonical/source ID/aliases | RA/Dec + distance + Galactocentric | Local Group |
| Nearby Groups | 77 groups + 456 galaxies | 533 | 0 | — | names/aliases/catalog IDs | groups: Supergalactic; galaxies: RA/Dec | Nearby Galaxy Groups |
| EVCC Virgo | 1,589 galaxies + cluster | 1,590 | 0 | — | EVCC/VCC/NGC/Messier aliases where present | RA/Dec; representative shell position | Virgo Cluster |
| CF2 Laniakea context | 2,387 groups + structure | 2,388 | 0 | — | names/aliases/catalog IDs | Supergalactic | Laniakea |
| Local Cosmic Web deployed records | 6,643 CF4 galaxies + 7,924 groups + 4,361 2MRS + 18 structures + context | 18,947 | 0 deployed | full source rows outside deterministic runtime sample are not packaged into Search | PGC/2MASS/structure aliases | RA/Dec and/or Supergalactic | Local Cosmic Web |
| Cosmic Web normalized runtime records | 48,041 galaxies + 2,686 groups + 2,306 filaments + 1,228 voids + context | 54,262 | 18,054 density cells | density cells intentionally are derived bins, not astronomical objects | generated canonical IDs + source catalog IDs | observer-centered comoving positions | Cosmic Web |
| Observable Universe | context + 2 JADES landmarks + 2 horizons + 6 epochs | 11 | 0 | — | aliases/catalog IDs | RA/Dec only for JADES; shells for model markers | Observable Universe |
| Pulsar / magnetar subset | 4,393 | 4,393 | 0 deployed | separate routing Search; not in general Phase 3 Search | canonical + ATNF aliases | RA/Dec; distance when present | class routing |
| XRB | 301 | 301 | 0 | separate routing Search | catalog aliases | RA/Dec | class routing |
| SNR | 310 | 310 | 0 | Search helper exists but SNR is not exposed in routing object-class filters | canonical/aliases | RA/Dec | missing integrated route |
| Supernova | 21,596 | 21,596 | 0 deployed | separate routing Search | canonical/aliases | RA/Dec; redshift 14,815 | class routing |
| GRB | 5,237 | 5,237 | 0 deployed | separate routing Search | Swift/Fermi aliases | RA/Dec; redshift only where available | class routing |
| FRB | 600 | 600 | 0 deployed | separate routing Search | CHIME aliases | RA/Dec; DM is not treated as exact distance | class routing |
| GW | 391 | 391 | 0 deployed | separate routing Search; no exact-point focus | GW names | sky map metadata, not a point | class routing |
| Open / globular clusters / associations | 0 | 0 | 0 | authoritative source exists; PCS ingest missing | none | none | none |
| General nebulae / galaxies / AGN / quasars | 0 unified | 0 unified | unknown | no selected, ingested, deduplicated PCS canonical catalog | none | none | none |
| Rubin | 0 | 0 | 0 | PCS ingest missing | none | none | observation source only; never a scale |

## Canonical record-model audit

The requested target model is appropriate, but current catalogs use heterogeneous names. Coverage:

- Usually present: `id`, `canonicalName`, `aliases`, `objectType`, source ID/catalog, position fields, data/visualization status.
- Sometimes present: distance and uncertainty, distance method/type, redshift, membership/parent structure, observation sources, provenance/references.
- Missing as one enforced schema: `pcsObjectId`, `subclass`, `redshiftUncertainty`, `hostObjectId`, `parentStructureId`, `physicalScale`, `positionPrecision`, `positionFidelity`, `provenance[]`, `references[]`.
- Null must remain valid. A schema migration must adapt source records without inventing fields.

## Alias validation

| Query | Current result |
|---|---|
| M31 / Andromeda | present in Local Group catalog |
| M87 / Virgo A / NGC 4486 | present in EVCC aliases/catalog IDs |
| Sgr A* / Sagittarius A* | present as Galactic Center anchor |
| Cyg X-1 / Cygnus X-1 | deployed XRB catalog requires runtime verification |
| Kepler-10, -11, -22, -62, -90, -186, -452 | exact aliases present in deployed Kepler records |
| M13 / M3 / M5 / M15 / M92 / Omega Centauri / 47 Tuc | missing: cluster catalog not ingested |
| Pleiades / Hyades / Praesepe | missing: open-cluster catalog not ingested |
| M42 / Orion Nebula / NGC 1976 | missing: nebula catalog not ingested |

## Disambiguation failure

Current results return one record. They do not display a result list containing name, class, parent, distance/redshift and catalog. First-match-wins can conceal duplicate identities across Local Group, nearby groups, EVCC, NED/SIMBAD-style names and survey catalogs. No authoritative cross-catalog merge table currently prevents duplication across the whole system.

## Search → focus failure modes

- Phase 3 focuses after synchronous record resolution; catalog is already loaded.
- Phase 4 loads the target catalog before selection and then focuses, which is correct ordering.
- GW events deliberately cannot focus to an invented exact point.
- Some Kepler K1 matches resolve a relationship but fail if the parent target is outside the 12,719 deployed stellar subset.
- Search cannot route M13/Pleiades/M42 because no normalized record exists.
- Search is not global from every scale; compact events use a separate panel.

## Required next ingestion decisions (not executed)

1. Select and license-review authoritative cluster releases (Harris 2010 and a modern/open-cluster choice; MWSC is a candidate, not automatically adopted).
2. Define a canonical cross-catalog identity/merge policy before adding Messier/NGC/IC/SIMBAD/NED data.
3. Decide whether Search indexes all 200,038 Kepler stellar targets separately from the render subset; recommended architecture is full lightweight Search index + on-demand/focus record, not full simultaneous rendering.
4. Create result disambiguation UI and preserve all contributing source records.
5. Keep `SEARCHABLE ≠ CURRENTLY RENDERED` explicit.
