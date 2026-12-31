# DS-SOUTH-OBSERVATORY-04 — VLT / MUSE public observation archive

**Status:** AUTHORIZED BOUNDED RELEASE / production verification follows promotion. Scope is public ESO ObsCore metadata only; not the full VLT archive or VLTI observations. Baseline main: `7306f6e3106b8d58ea71f47af70d7a87e0798d6b` (includes authorized 2027 New Year overlay update).
Retrieved 2026-12-31 (Asia/Taipei).

## Source and admission
- ESO public TAP: https://archive.eso.org/tap_obs/sync, table `ivoa.ObsCore`. Original schema query returned HTTP 200; attempted ALMA-style `data_rights` filter correctly returned HTTP 400 (column absent). Actual schema defines `obs_release_date` as date the dataset becomes public; the three successful anonymous ADQL queries constrain `ESO-VLT-U4`, `MUSE`, MUSE collection, cube products, calibration level 2 and public release before 2026-12-31T13:12:37Z. Order by release date DESC then product ID. Query texts, full original CSV replies, checksums, explicit HTTP receipts and source schema retained. No full science cube/FITS download, no private data, no fabricated row.
- ESO archive policy: https://archive.eso.org/cms/eso-data-access-policy.html (2022-11-07; CC BY 4.0 for archive data; credit provenance and retain original headers when distributing data files). This release reproduces adapted index metadata only, not the files or their original FITS headers. Credit ESO Science Archive Facility; ESO VLT UT4 / MUSE. Official MUSE product description v1.9 (2026-09-28): https://www.eso.org/rm/api/v1/public/releaseDescriptions/78. Documentation identifies cube data with two spatial and one wavelength coordinate, but this integration does NOT fetch those pixels, wavelength samples or uncertainty extension.
- ESO publisher IDs are preserved as returned, not replaced by guessed DOI links. Bibliographic reference and title are blank in these rows and are normalized to null.

## Scientific checks
| Query | Products |
| --- | ---: |
| Recently released public products, no target-name filter (TOP 12) | 12 |
| M87 name aliases (TOP 8) | 8 |
| NGC 253 name aliases (TOP 8) | 8 |
| Total distinct product IDs | 28 |

18 distinct source observation IDs and 14 distinct target-name labels across the 28 rows. 6 products carry source target labels beginning `SKY_for_`; these reflect source naming only, are explicitly separated and are not additional astrophysical objects. Do not report observation ID count as unique visits or labels as unique verified astrophysical objects. Exact-name M87 and NGC 253 samples enable inspection alongside ALMA, but no physical cross-match or joint flux inference is made. Latest source release time among the three bounded samples is 2026-12-29T08:40:43Z. Not a comprehensive latest VLT catalogue or live endpoint.
- Independent JS CSV parser checked all 616 original source fields (28 × 22) against normalized records, no difference. Deterministic Python builder enforces source hashes, original units, public release cutoff, identities, query order and scope, bounds, and explicit nulls.
- RA/Dec FK5/J2000 pointing in degrees; MJD interval in days, per-pixel integration in seconds, angular FOV degrees, vacuum wavelength limits meters (display converted to nm), resolving power as provided. No assumed time-scale conversion; no measured source flux, spectrum samples, inferred distance, temperature or PCS scalar. All 28 valid angular pointings and positive wavelength ranges.
- Actual first row: ADP.2026-01-05T12:41:05.101 / LEDA 995990; 204.414967°, -9.041534°, 1089.656 s per pixel, 475.044–935.169 nm. Source release date and product ID timestamp have different meanings. M87's first pointing 187.705781°, 12.39121°; NGC 253's first pointing 11.873222°, -25.281464°. No invented error bounds.

## Interface
Deep Space → independent VLT/MUSE archive panel after MeerKAT. Lazy snapshot load on expand, reject failed or malformed payload, visible retry, 28 selectors, source labels, pointing graph and numeric metadata in four languages. No new viewer, no scene/routing changes, no Earth or frozen Cartography modification; preserve New Year decoration and previous three telescopes. Only Deep Space manager and its content-derived cache/rebaseline, own source & tests, and documentation changed.

## Reproduction
From PCS_OBSERVATORY:
```sh
python3 scripts/deep-space/build-vlt-muse.py
node --check deep-space.js
node --test vlt-muse-public-obscore.test.mjs
```
Seven VLT-specific tests passed on pinned scoped source. Global regression, full browser and production deployment are distinct gates; this document does not assume their success. No push or deployment without fresh authorization. The next VLT stage may separately admit a specific released science cube or VLTI product, with original payload, calibration, uncertainty and data policy independently checked.

## Final local acceptance (retrieval 2026-12-31; review 2027-01-01 Asia/Taipei)
- Full exact pinned source archive retrieved and scoped patch applied. Existing modified source files and AGENTS.md match the remote baseline blob IDs. Targeted VLT/prior-telescope/routing/deploy-closure tests **113/113 PASS**. Original baseline top-level JS/MJS suite 3,722 tests: 3,694 pass, 6 fail, 22 skip. Final candidate JS/MJS plus existing New Year CJS suite 3,735 tests: 3,707 pass, 6 fail, 22 skip. Same six failure names; zero new failures. Separate New Year CJS 6/6 PASS. The first candidate test run identified a nonconforming diffstat string in the new freeze record; fixed by recording the actual diff (73 insertions, 2 deletions), without changing the guards. No runtime changes after the successful browser test.
- Isolated real Chromium 159 / Cesium 1.120.0 browser: **11/11 PASS**, actual VLT counts, M87 + NGC 253, coordinate plot, acquisition failure and invalid snapshot retry, four locales, 390×844 mobile and one Viewer, unchanged ALMA 16 products and MeerKAT 89 selectors. Zero page exceptions, missing fixtures and unexpected HTTP errors. The browser used exact local source and pinned assets, blocked all outside dispatch, and did not verify a live backend.
- Cartography historical and remote main tree plus full archived local Git tree all match `a4254c01ccc19fce2d6e67eb9d69bba973b9ac9b`. All 12 external pins matched byte hashes and lengths. Official historical Git guard attempted; source archive lacks commit objects, so equivalent independent tree and pin checks were run instead; no baseline was changed.
- Publication gate remains NOT AUTHORIZED. No remote writes, deploys or live VLT claim in this stage. Full VLT/VLTI observational data, calibrated FITS/scientific cubes and independent cross-instrument calibration remain separate future scopes.

## 2027-01-01 release authorization
Alvin explicitly authorized push and deployment of the verified 28-product VLT/MUSE archive metadata scope, then the separate MWA stage. Full calibrated cubes and VLTI remain outside this release. The preceding local-only statements describe the pre-authorization work; the production gate must be verified against actual published assets after promotion.
