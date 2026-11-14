# Deep Space data expansion — 2026-11-06 (Asia/Taipei)

Status: **PARTIAL — local implementation verified; new remote sources blocked by environment network policy. Production deployment unverified.**

## Scope and acceptance

User authorized implementation of the nine remaining Deep Space data items. Preserve the root AGENTS.md Observation Body freeze. Existing Sun/planet/Moon application logic, Worker backend, scientific computations and Scientific Cartography products remain unchanged. New source records must retain provenance, source-native units and missing values; searchability must not imply rendered geometry.

Acceptance for the local work: actual source-backed markers and optional contours load, class controls change membership, catalog IDs resolve to the correct source identity, resident records focus correctly, nonresident records do not focus a different object, mobile has no horizontal panel overflow, closing removes layer resources, and existing frozen-feature regression tests pass.

## Nine requested items

| Item | Implemented now | Remaining / blocker |
| --- | --- | --- |
| Globular/open clusters | Persistent class-controlled sky layer; source-distance Galactic markers. Canonical IDs and click/search cards preserved. | No new upstream member-star catalog; entries without distances remain angular. |
| Nebulae / H II | Full admitted CORE_P0 sky markers; published angular axes retained; 379 OpenNGC reference-outline files containing 102,239 original vertices admitted with version, file checksums and CC BY-SA 4.0 notice. | Contours are manually traced DSS2 reference contours, not calibrated isophotes, measured physical boundaries, images, or 3D meshes. Not every nebula has an outline. |
| NGC / IC galaxies | All valid admitted core galaxy sky positions appear in the sky panel. No distance inferred from redshift. | Individual distances and calibrated imagery remain source-dependent. No invented 3D positions. |
| Associations / AGN / QSO | 64 source-labelled OpenNGC `*Ass` records (62 main catalog + 2 addendum) classified and added to the sky layer, rather than hidden in Other. | Dedicated stellar-membership catalogs and AGN/QSO ingestion blocked by access to SIMBAD/VizieR. `*Ass` does not establish gravitational binding, common motion, or individual member identities. |
| Full SIMBAD / NED integration | Existing explicit aliases/cross-IDs remain intact; no positional/proximity identity joins introduced. | Neither service is reachable through current policy; no new rows obtained. Full-service coverage cannot be claimed from OpenNGC. |
| Rubin | No fabricated rows or authentication. | Official product/rights discovery endpoint blocked; selection, ingestion and source authorization remain outstanding. |
| Roman | Discovery follows all declared MAST pages, checks identities/repeated rows, records response hashes and rejects incomplete/error responses rather than treating them as zero observations. | Live MAST access blocked. The 2026-08-31 snapshot has NOT been refreshed and is NOT evidence of present-day zero availability. |
| Galactic Center / Magellanic System | Existing reference anchors and source-assigned records preserved (canonical manifest: 1 Galactic Center and 50 Magellanic records). | New independent member catalogs, membership evidence and motions require reachable authoritative sources; not implemented by proximity or inheritance of anchor distances. |
| Cosmic Web full search | All existing 54,261 resident galaxy/group/filament/void IDs integrated into canonical search; full pinned raw galaxy/group/filament catalogs additionally exposed by exact catalog-ID lookup in bounded shards. | This is the full locally pinned catalog release, not the entire SDSS universe or an all-sky survey. Resident rendering remains intentionally sampled. |

## Counts and representations

- Main canonical manifest: 169,943 identities; the new resident Cosmic Web segment contains 48,041 galaxies + 2,686 groups + 2,306 filaments + 1,228 voids.
- Full source archive: 576,493 galaxies + 77,858 groups + 15,421 filaments = 669,772 source rows. These overlap the resident segment; **do not add these totals together**.
- Including the existing 1,228 void records, the cosmic source coverage is 671,000 source IDs. This does not assert astrophysical cross-catalog uniqueness.
- Exact IDs such as `SDSS DR8 Galaxy 1`, `SDSS DR8 Group 1`, `SDSS Filament 1` and their correct source-catalog aliases retrieve one <=10,000-row shard. They do not download all full-catalog rows. Resident IDs retain focus support; other IDs show their data card with focus disabled.
- 13,666 valid catalog sky markers and 2,022 additional Galactic 3D markers at default class selection. 11,532 markers lack an admitted distance and remain on the angular map.
- The reference contours are in source-labelled equatorial J2000 RA/Dec. Original vertices and segment breaks are retained without smoothing, distance assignment or inferred physical closure. Source file names can include adjacent objects and are not asserted to be unique membership IDs.
- Missing angular axes and position angles remain null. Source values are available when selecting a sky marker; an angular ellipse is not a 3D object model.
- Canonical cache requests revalidate assets; failed loads are retryable. Non-Cosmic queries do not load the Cosmic Web segment.

## Source evidence

- Existing raw SDSS/group/filament files are verified against `assets/deep-space/phase-4d/source-contract.json` checksums before generating full archive shards. No network retrieval, units conversion or coordinate recomputation is used for the archive adapter.
- OpenNGC fixed commit: `da90466031b0372c896588b85be6016c617e205b`. Official NGC guide and README were read from that same commit and stored alongside the existing raw catalog. `*Ass`, MajAx/MinAx (arcmin), and PosAng (north eastwards) follow those definitions.
- Official archive: `https://codeload.github.com/mattiaverga/OpenNGC/tar.gz/da90466031b0372c896588b85be6016c617e205b`. The builder verifies the pinned file-set digest before generating output. Its outline methodology and source copyright/license are retained in `assets/deep-space/openngc-outlines/`.
- MAST, SIMBAD, NED, Rubin and VizieR access attempts on 2026-11-06 returned proxy **HTTP 403 CONNECT tunnel failed**. This is an environment access failure, not evidence that the sources are empty or unavailable upstream.
- Required additions saved to the environment configuration draft: `mast.stsci.edu`, `simbad.cds.unistra.fr`, `ned.ipac.caltech.edu`, `rubinobservatory.org`, `vizier.cds.unistra.fr`. Existing draft domains were preserved. Runtime still reports an enforced policy with no custom allowed hosts. Draft save is not runtime application or publication.

## Verification and reproduction

From `PCS_OBSERVATORY/`:

```sh
node scripts/deep-space/build-canonical-search.mjs
node scripts/deep-space/build-cosmic-archive.mjs
# The exact pinned OpenNGC source checkout/archive is required for this command:
python scripts/deep-space/build-openngc-outlines.py /path/to/OpenNGC-da90466031b0372c896588b85be6016c617e205b
node canonical-object-search.test.js
node canonical-catalog-layer.test.js
node cosmic-search-archive.test.js
node roman-discovery.test.mjs
node roman-observation.test.js
```

Observed: canonical search 29 tests passed; layer/outline 7 tests passed; archive 7 tests passed; Roman pagination 3 tests passed and existing Roman behavior 13 tests passed. Thirteen relevant regression test files passed, including routing, coordinate transforms, solar-system and planetary-imagery freeze checks. Cache-token tests (4) and deployment asset coverage tests (12 after upstream integration) passed. Syntax and whitespace checks passed.

Release integrity: the four changed/new browser modules have individual content-derived tokens. The shared scene token remains unchanged. New modules are registered in `frozen-assets.json`; rebaseline events retain previous hashes, matching historical commits and diffstats. Pre-existing metadata drift for `app.js` and `milky-way-kepler.js` was reconciled against their existing source commits without modifying either source file. The history guard now checks consecutive hash transitions and the latest baseline, so multiple legitimate releases do not require overwriting historical evidence.

Browser reproduction: serve the repository root on `127.0.0.1:8769`, install/use Playwright and Chromium, and provide Cesium **1.120.0** `Build/Cesium` via `PCS_CESIUM_DIR`; run `node canonical-catalog-layer.acceptance.cjs`. The harness uses real local source data and deliberately blocks other network requests, so it does not validate external live integrations.

Real Chromium desktop (1440×1000) and mobile (390×844) checks passed: source counts, class toggling, outline loading, Cosmic Web resident focus, nonresident archive data card/focus disabled, no panel horizontal overflow, zero page exceptions, and panel cleanup on close. Artifacts: `test-results/deep-space-data-expansion-20261106/`.

## Next prerequisite

Apply/save the environment network additions and publish the environment configuration, then retry the five official sources. Only after actual reads, source identity/rights review and scientific validation can the remaining external catalogs be admitted. The user previously authorized push/deployment. Repository publication is handled after local acceptance; the environment currently has no Cloudflare credentials and blocks the production host, so production deployment and post-deployment visibility remain unverified.

## Upstream integration — 2026-11-07 (Asia/Taipei)

The remote main advanced during this work. Integrated `d4639274` with a merge, preserving its domain-status fixes, shared scene token and complete release-history records. Catalog modules retain their own content-derived tokens. The merged asset graph has 174 executed assets: 93 covered by the shared closure and 81 individually tracked. All six targeted merge regression files passed, including the upstream domain-map and import-token guards. No force push was used.

After the merge, the real Chromium desktop/mobile acceptance harness passed again: catalog/outline counts, resident focus, nonresident focus disabled, no panel overflow, no page exceptions and cleanup. Stored screenshots and browser evidence were refreshed.
