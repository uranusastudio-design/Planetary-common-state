# DS-SOUTH-OBSERVATORY-02 · ALMA public archive metadata

**Status:** SCOPE ACCEPTANCE PASSED / NO NEW BASELINE FAILURES / PRODUCTION VERIFICATION PENDING
**Retrieved:** 2026-12-30. This is a bounded snapshot, not a current complete ALMA catalogue.
**Released base:** `ab21e595ba41ee49d7dfc2c9225e56a088c89bac` (ASKAP). The four edited existing files were independently checked against GitHub main blob IDs before editing.

## Scope and source evidence

The public ALMA Science Archive at ESO answered four TAP synchronous ADQL GET queries with HTTP 200. Each exact-name request was limited to TOP 6, ordered by archive observation product identifier then observation start, with `data_rights='Public'` and `scan_intent='TARGET'`. The original CSV and query text are stored unchanged under `assets/deep-space/alma-archive/raw/`. The original TAP schema response records units. Raw and query SHA-256 checksums, source URL, and all queries are in the generated JSON. The builder is deterministic and performs strict validation.

| exact target label | source rows |
|---|---:|
| HL Tau | 6 |
| M87 | 6 |
| NGC 253 | 4 |
| Sgr A* | 0 |
| total | 16 |

16 unique archive product IDs, 3 unique target names, 4 unique member OUS IDs; bands 3, 6, 9. Multiple spectral windows may share pointing, member OUS, and time. These are not 16 astrophysical objects or independent observations. Zero exact-target Sgr A* matches in this capped query does not demonstrate the absence of observations and no target row is manufactured. This sample is not sorted by recency.

The ALMA facility is located in Chile; facility hemisphere is distinct from source declination. RA/Dec are archive central coordinates in degrees, not physical positions or distances. Times are retained in original MJD days without inferring a time scale, exposures in seconds, angular field diameter in degrees. The unaltered frequency_support string is instrument spectral configuration and noise estimates, not measured source flux. No FITS, images, calibration data, physical 3D placement, redshift, source flux, velocities, or inference of new physics is included. Missing numeric or textual values stay null.

## Official sources and credit

- [ALMA Science Archive](https://almascience.eso.org/aq/) and TAP endpoint `https://almascience.eso.org/tap/sync`.
- [ALMA Science Archive Manual, Cycle 13](https://almascience.hq.eso.org/documents-and-tools/cycle13/science-archive-manual) explains public access and that observation metadata are not proprietary during the observation data embargo.
- [ESO Science Archive](https://www.eso.org/public/science/archive/) states that ESO's archive provides access to ALMA observations. [ESO data access policy](https://www.hq.eso.org/cms/eso-data-access-policy.html) specifies CC BY 4.0 for ESO archive data with provenance credit; do not infer coverage of every external ALMA product from this policy.
- [ALMA acknowledgment guidance](https://help.almascience.org/kb/articles/what-is-the-appropriate-acknowledgement-to-use-in-our-publication). Project identifiers in this dataset are ADS/JAO.ALMA#2011.0.00005.E, ADS/JAO.ALMA#2011.0.00061.S, ADS/JAO.ALMA#2013.1.00073.S, ADS/JAO.ALMA#2017.1.00608.S.
- Source credit: ALMA Science Archive (European copy hosted by ESO). ALMA partners include ESO, NSF, NINS, NRC, NSTC, ASIAA and KASI, working with Chile. The Joint ALMA Observatory is operated by ESO, AUI/NRAO and NAOJ. The UI shows the project identifier and links to official acknowledgment guidance. This integration reproduces factual public archive index fields only, not the original science files.

## Interface contract

Deep Space → ALMA public observation archive. Collapsed by default, version-dated data lazily fetched only on expansion; invalid or unavailable snapshot does not render a 0-count claim. Explicit retry. Select a product, view exact product and project IDs, Member OUS, coordinate pointing plot, MJD, exposure, field and frequency configuration. Essential copy in en / zh-TW / ja / ko. No new Cesium viewer, physical or event catalogue routing changes, or persistent background process. Source index and existing ASKAP/CHIME counts are kept separate.

## Validation and release gates

- Final source syntax check and 46/46 targeted Node tests: 7 ALMA (reproducibility, source receipts, grouping, values, rejection, translations, hashes) and 39 prior ASKAP/compact/routing tests.
- Staged integration browser before final cosmetic changes: 10/10 actual operation checks on production resources with only candidate index, manager and ALMA asset overridden; 612 existing CHIME+ASKAP records unchanged, actual Cesium and one viewer, error rejection, selection, four languages and mobile. Zero JS page errors, zero same-site unintended HTTP errors, zero failed network requests; intentional ALMA 503 and pre-existing external visitor registration HTTP 500 were observed. The production backend registration was not needed for QA. A subsequent integration re-run was blocked by safety review of that external registration request. No retry against the external site was attempted after the rejection.
- Final cosmetic changes verified by 8/8 isolated actual Chromium checks; all requests fulfilled locally or blocked, zero unexpected/external request and zero runtime error. Final manager SHA-256 is recorded in deploy-cache-tokens.json and the offline report.
- Complete pinned repository snapshot of ASKAP base ab21e595ba41ee49d7dfc2c9225e56a088c89bac, exact ALMA patch applied successfully. Targeted tests including deployment cache and closure/frozen-asset integrity: 62/62 passed. Full top-level Observatory Node regression: 3,713 tests, 3,685 pass, 6 fail, 22 skip. All 6 failures are independently reproduced by reversing the ALMA patch on the exact base (97 tests, 91 pass, 6 fail); same names and locations as the accepted ASKAP baseline. No test or frozen feature was changed to hide these failures.
- Official Cartography freeze verifier passed on the actual historical commit/tree and a locally hydrated scope index. Independent comparison of all 13,491 source-file blob IDs, modes, and 12 pinned external source lengths/SHA-256s passed. Baseline and main tree both a4254c01ccc19fce2d6e67eb9d69bba973b9ac9b.
- Final full-site isolated Chromium/Cesium browser verified 10/10 interactions on the complete pinned candidate: 199 local files and 313 Cesium files served, no missing fixture, no JavaScript page error, no unintended local HTTP error. CHIME+ASKAP 612 unchanged; genuine ALMA snapshot 16 product rows / 3 target names / 4 member OUS IDs, data-error tests, four locales, 390×844 mobile, one viewer, clean close. All external browser requests (including visitor registration) were blocked before dispatch. Historical/Evidence Explorer external fetches consequently unavailable by test design; this is not a live backend test.
- Production publish and exact public hash checks are separate gates, not claimed by this pre-promotion record. Release scope is ALMA only; MeerKAT and VLT remain separate unconnected candidates.

## Other Southern Hemisphere candidates

MeerKAT source portal metadata identified a publicly licensed pulsar table (DOI 10.26185/6487ea315602c, portal reports CC-BY). The original CSV endpoint returned HTTP 503, so no rows have been ingested. VLT TAP also returned 503 at check time; not an absence of observations. Neither is marked connected. A later stage should retry official source availability and attribution, not substitute estimated measurements.

## Reproduce

From PCS_OBSERVATORY:
```sh
python3 scripts/deep-space/build-alma-archive.py
node --check deep-space.js
node --test alma-archive-metadata.test.mjs askap-craft-ics.test.mjs compact-object-spatial.test.js deep-space-routing.test.js deep-space-routing-integration.test.js
```
