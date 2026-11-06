# Deep Space Source Freshness Inventory

Baseline: `705fffed374feaf2a24b5334b4e151de9cf31e82`
Audit mode: inventory only. No network retrieval, scheduler, update, or source replacement was performed.

## Rules

- `lastRetrieved` below is copied from committed metadata (`retrievedAt`, `queryDate`, `retrievalDate`, `buildTimestamp`, or `generatedAt`). It is not inferred from file mtime.
- `lastChecked` is `UNKNOWN` unless an explicit field records it. A checksum test on this audit date verifies repository integrity, not upstream freshness.
- Cadence is stated only where the repository explicitly defines one. No source below has a recurring expected-check cadence field; therefore cadence is `UNKNOWN / NOT DOCUMENTED` throughout.
- A historic catalog release is not automatically stale. Freshness risk means the repository cannot prove whether a newer admissible source snapshot was reviewed.

## Inventory

| Source / authority | Committed version / solution | lastRetrieved | lastChecked | Explicit cadence | Missing metadata / freshness gap | Affected products / scales |
|---|---|---|---|---|---|---|
| NASA/JPL Horizons | DE441 promoted state cache; 2025-01-01–2028-01-01 accepted temporal domain | Retrieval-specific cache metadata exists per vectors, but no single inventory-level date | **UNKNOWN** | **UNKNOWN / NOT DOCUMENTED** | No inventory-wide upstream review timestamp or cadence | Levels 0–3; Track A/B temporal products |
| JPL approximate planet elements | 1800–2050 approximate model fallback | **UNKNOWN** | **UNKNOWN** | **UNKNOWN / NOT DOCUMENTED** | Source edition/review date not consolidated in freshness metadata | Solar System fallback only |
| JPL SBDB | Deployed orbital-element snapshots / solution IDs per record | Record-specific; not consolidated | **UNKNOWN** | **UNKNOWN / NOT DOCUMENTED** | No single snapshot review date/cadence | Dwarf/small-body state and orbit products |
| Gaia EDR3 GCNS / ESA Gaia DPAC | GCNS v1, reference epoch J2016.0 | `2026-08-01T12:05:41+00:00` | **UNKNOWN** | **UNKNOWN / NOT DOCUMENTED** | No explicit upstream freshness check after retrieval; Gaia DR4 not integrated | Levels 4–7; Milky Way Gaia bridge |
| Reid et al. 2019 HMSFR / VizieR `J/ApJ/885/131` | 199 rows; raw SHA-256 locked | `2026-08-01T16:16:37` | **UNKNOWN** | **UNKNOWN / NOT DOCUMENTED** | No explicit later VizieR review timestamp | Milky Way catalog/reconstruction |
| McConnachie 2012 / VizieR `J/AJ/144/4` | 102 rows; raw SHA-256 locked | `2026-08-01T16:16:39` | **UNKNOWN** | **UNKNOWN / NOT DOCUMENTED** | Published compilation is historic; no documented replacement review | Local Group; LMC/SMC anchors; 5 Track B products |
| GRAVITY Galactic-center distance | 2019 A&A 625 L10; `R0=8.178 kpc` contract | `2026-08-11` | **UNKNOWN** | **UNKNOWN / NOT DOCUMENTED** | No explicit upstream re-evaluation date | Milky Way frame; Galactic Center anchor |
| Eilers Milky Way rotation curve | 2019 ApJ model, accepted PCS bounded implementation | Contract assembled 2026-08 | **UNKNOWN** | **UNKNOWN / NOT DOCUMENTED** | Retrieval/review timestamp not represented as a dedicated source field | Milky Way model evolution |
| NASA Exoplanet Archive Kepler | Q1–Q17 DR25 stellar/TCE and cumulative KOI snapshots | Snapshot date not consolidated in audited source registry | **UNKNOWN** | **UNKNOWN / NOT DOCUMENTED** | Explicit archive query/retrieval/check fields absent from scale contract | Milky Way Kepler layers/search/card |
| Kourkchi & Tully 2017 / VizieR `J/ApJ/843/16` | Electronic table release 2018-02-02; checksums locked | `2026-08-09` | **UNKNOWN** | **UNKNOWN / NOT DOCUMENTED** | `updatePolicy` defines review gates, not a check cadence | Nearby Galaxy Groups; 6 Track B products |
| EVCC / VizieR `J/ApJS/215/22` | 1,589 rows; table release 2015-02-16 | `2026-08-09` | **UNKNOWN** | **UNKNOWN / NOT DOCUMENTED** | No later catalog check recorded | Virgo; 5 Track B products |
| Cosmicflows-2 / VizieR `J/AJ/146/86` | CF2, 5,224 source groups | `2026-08-09` | **UNKNOWN** | **UNKNOWN / NOT DOCUMENTED** | Contract notes newer CF4 may revise relationships; no cadence/check date | Laniakea CF2 context products |
| Tully et al. 2014 Laniakea reference | Nature 513; no machine boundary ingested | `2026-08-09` | **UNKNOWN** | **UNKNOWN / NOT DOCUMENTED** | New reconstruction review policy exists, but no last review timestamp | Laniakea interpretation and limitations |
| Cosmicflows-4 / CF4 tables and fields | CF4 tables; 128³ watershed field; 64³ velocity/density fields; checksums locked | Metadata does not expose one retrieval date | **UNKNOWN** | **UNKNOWN / NOT DOCUMENTED** | Retrieval timestamp absent; no upstream version/check cadence field beyond filenames/checksums | Laniakea CF4 basin; Local Cosmic Web; 512 vectors |
| 2MRS / VizieR `J/ApJS/199/26` | 44,599-source catalog; deterministic deployed sample | Metadata does not expose one retrieval date | **UNKNOWN** | **UNKNOWN / NOT DOCUMENTED** | Retrieval/check dates absent in source contract | Local Cosmic Web 2MRS context |
| SDSS DR8 group catalog / VizieR `J/A+A/540/A106` | Electronic catalog release 2012-04-05 | `2026-08-09` | **UNKNOWN** | **UNKNOWN / NOT DOCUMENTED** | Review-gated update policy exists; no check cadence | Cosmic Web rich groups |
| SDSS DR8 filament/galaxy catalogs / VizieR `J/MNRAS/438/3465` | Electronic snapshot 2014-03-07 | `2026-08-09` | **UNKNOWN** | **UNKNOWN / NOT DOCUMENTED** | No later source review timestamp | Cosmic Web galaxies/density/filaments |
| BOSS DR12 ZOBOV / VizieR `J/ApJ/835/161` | Quality-cut catalog inserted 2017-09-15; 1,228 centres | `2026-08-09` | **UNKNOWN** | **UNKNOWN / NOT DOCUMENTED** | No later source review timestamp | Cosmic Web void-centre map; Level 15 inner survey |
| Planck18 cosmology / Astropy | Planck 2018, Astropy 6.0.1 calculation snapshot | `2026-08-11` | **UNKNOWN** | **UNKNOWN / NOT DOCUMENTED** | Model-version gate documented; no periodic review timestamp | Observable Universe epoch/horizon markers |
| JADES z≈14 landmarks | Two literature records; 2024/2025 papers | `2026-08-11` | **UNKNOWN** | **UNKNOWN / NOT DOCUMENTED** | No later literature review timestamp; not a complete high-z catalog | Observable Universe landmarks |
| ESA Planck Legacy Archive maps | Runtime Track B uses PR3 frequency/SMICA assets; PR4/NPIPE manifest entries largely header-audit pending | Derived assets exist; raw retrieval date not consistently exposed | **UNKNOWN** | **UNKNOWN / NOT DOCUMENTED** | PR4 entries have null expected hashes / pending header audits; some component products unavailable | 19 Observable Universe products and Planck runtime controls |
| ATNF Pulsar Catalogue | v2.8.1 snapshot, 4,393 records incl. 25 magnetar subset | 2026-08-30/31 compact snapshot window | **UNKNOWN** | **UNKNOWN / NOT DOCUMENTED** | No upstream revision check date/cadence | Multi-scale compact routing, primarily Milky Way/Magellanic |
| HEASARC HMXB/LMXB | 301 deployed rows | `2026-08-30T15:43:24.367Z` | **UNKNOWN** | **UNKNOWN / NOT DOCUMENTED** | No later upstream check timestamp | Multi-scale XRB routing |
| SIMBAD supernova query snapshot | 21,596 rows; explicitly not TNS-complete | 2026-08-30 compact snapshot window | **UNKNOWN** | **UNKNOWN / NOT DOCUMENTED** | Query snapshot/version/check cadence not explicit; completeness intentionally limited | Multi-scale supernova routing |
| Swift/BAT + Fermi/GBM GRB | 872 + 4,365 deployed rows | `2026-08-30T15:43:24.367Z` snapshot family | **UNKNOWN** | **UNKNOWN / NOT DOCUMENTED** | Catalog solution/version and later check date not consolidated | GRB routing across extragalactic scales |
| CHIME/FRB Catalog 1 | 600 rows | `2026-08-31T03:00:35.477Z` | **UNKNOWN** | **UNKNOWN / NOT DOCUMENTED** | Static Catalog 1 snapshot; no newer release review timestamp | FRB routing |
| GWOSC GWTC | 391 event metadata records | `2026-08-30T15:38:57.465Z` | **UNKNOWN** | **UNKNOWN / NOT DOCUMENTED** | GWTC version not consolidated in top-level inventory; sky-probability assets absent | GW metadata routing; no HEALPix renderer |

## Freshness gap summary

1. **Explicit `lastChecked` fields:** none found for the audited source families.
2. **Explicit recurring cadence:** none found. Repository `updatePolicy` strings describe admission/review gates, not a schedule.
3. **Missing consolidated retrieval metadata:** JPL approximate elements, SBDB family, Kepler snapshots, CF4/2MRS, and parts of Planck raw/derived assets.
4. **Version ambiguity:** SIMBAD query snapshot, GWOSC GWTC family, Swift/Fermi snapshot family, and some Planck PR3/PR4 distinctions require a consolidated source-version field.
5. **Affected products:** every scale has at least one source whose upstream freshness has not been explicitly checked in metadata. This is a provenance/freshness gap, not evidence that the committed data is corrupt.

## Integrity observed in this audit

Focused tests revalidated committed checksums and deterministic transforms for Gaia/nearby, Local Cosmic Web, SDSS/BOSS Cosmic Web, Observable Universe, Virgo, the 114-product registry, and all 68 temporal products. This proves repository identity at the baseline; it does **not** prove that upstream catalogs have no newer release.
