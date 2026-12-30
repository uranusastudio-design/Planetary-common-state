# DS-SOUTH-OBSERVATORY-01 / ASKAP CRAFT ICS bounded admission candidate

Date: 2026-12-30 (Asia/Taipei)
Base: main at 20373e5656b891bf643c66933b9a237a8102979b (read via GitHub connector).
Status: LOCAL_CANDIDATE_TEST_PASS / PRODUCTION_NOT_VERIFIED / NOT_PUSHED.

## Objective and boundary

Connect a first real southern-hemisphere telescope observation dataset to the existing Deep Space WHAT/FRB, HOW/observation-source, ANGULAR SKY, and Object Card path.
The site hemisphere is a facility attribute; it does not impose a declination or target-hemisphere cut.
Do not modify the Earth, planet, Moon, residual, regional, knowledge, Scientific Cartography, MVL, Kakeya or backend paths. No shared scene token remint. The root AGENTS.md pauses publication without new explicit authorization.

## Source and license

Shannon, R. M. et al. (2025), *The commensal real-time ASKAP fast transient incoherent-sum survey*, PASA 42 e036, https://doi.org/10.1017/pasa.2025.8.
Publication date 2025-01-24; original sample contains 43 sources through April 2024. Article CC BY 4.0: https://creativecommons.org/licenses/by/4.0/.
The original publisher's indexed PDF text (pp. 24–25, Tables A1 and A2) and article text were retrieved 2026-12-30; raw observational voltages/FITS and the full PDF were not downloaded. The raw TSV is an adapted numeric transcription of the first eleven complete table rows plus FRB20220610A. It is not a raw telescope file or complete catalog. No synthetic or guessed rows.
A1: measured DM/uncertainty, observation UTC, central frequency, fluence/uncertainty, reported detection width and S/N, antenna count; NE2001 Galactic disk DM is model-derived and is kept separate. A2: source-native J2000 direction, localization uncertainty and error-ellipse values; prefer interferometric and retain multibeam solution. DM units pc cm^-3, flux integral Jy ms, observing frequency MHz, t UTC and computed MJD.
Publisher PDF:
- A1 https://www.cambridge.org/core/services/aop-cambridge-core/content/view/3486D8F81134D00A43DACFAC9831FAA4/S1323358025000086a.pdf/div-class-title-the-commensal-real-time-askap-fast-transient-incoherent-sum-survey-div.pdf#page=24
- A2 https://www.cambridge.org/core/services/aop-cambridge-core/content/view/3486D8F81134D00A43DACFAC9831FAA4/S1323358025000086a.pdf/the-commensal-real-time-askap-fast-transient-incoherent-sum-survey.pdf#page=25

### Scientific acceptance

- 12/12 unique ASKAP source-record IDs; 12/12 valid sky directions; 11 interferometric localizations, 1 multi-beam only. 11 southern-declination, 1 northern-declination direction. Ground facility remains Australia.
- 12/12 have measured DM and uncertainty. 9 retained host-redshift values; 1 unavailable for arcminute localization; 1 disputed host association (FRB20190611B per source section 5.1); 1 inconsistent published z (FRB20220610A Table A1 1.015 vs A2 1.016). Both raw reported values retained, selected z null for both disputed/conflicting records. Neither DM nor z is used for 3D distance.
- 1 known repeating source FRB20190711A, 11 repetition states UNKNOWN; not asserted non-repeating.
- CHIME Catalog 1 on inspected main has 600 observation rows and no exact TNS-name overlap with these 12. The combined 612 count is observations/catalog entries, not a unique astrophysical event census.
- Source record is directly searchable via ASKAP: followed by official name, e.g. ASKAP:FRB20180924B. This bypasses old global canonical index. A full canonical-index rebuild/cross-catalog match is not part of this increment.
- Angular markers only. No physical distance, no exact physical Focus, no source-size or probability-region rendering claim; uncertainty is displayed numerically in the card and retained in JSON.
- ASKAP is opt-in, not a default change to CHIME. PHYSICAL 3D shows no matching ASKAP records; choose ANGULAR SKY and FRB, then enable ASKAP / CRAFT (Australia) in a supported extragalactic scale.
- Normalized file is fixed, not a live feed. Update policy: stage newer version, source-rights review, compare identities, verify complete source and measurements, then explicit admission.

## Other Southern Hemisphere sources (read-only discovery, not admitted here)

- ESO/VLT, VLTI, APEX (Chile): public archive licensing CC BY 4.0 and TAP programmatic interface confirmed on documentation https://www.eso.org/cms/eso-data-access-policy.html and https://archive.eso.org/cms/eso-data/programmatic-access.html. Direct query returned HTTP 503 in this environment; no rows ingested, no zero-observation inference.
- ALMA (Chile): direct TAP request timed out in this environment. No rows ingested and no license assumption; use provider-specific acknowledgment/rights review.
- CSIRO official FRB collection https://data.csiro.au/collection/csiro%3A34437 returned HTTP 403 in this environment. The ASKAP admission candidate above uses the named published literature, not this archive; no silent fallback to a different release.
- MeerKAT (South Africa): identified MeerTime public data entry https://www.meertime.org/data.html and the 89 MSP flux-density dataset https://dmc.datacentral.org.au/dataset/meerkat-flux-density-monitoring, not fetched or rights-admitted yet.
- Rubin, Gemini South, SALT, South Pole Telescope: next separate source/rights/release checks; do not label connected.

## Acceptance and reproduction

From PCS_OBSERVATORY on full checkout:
```
python3 scripts/deep-space/build-askap-craft-ics.py
node --check deep-space.js
node --check deep-space-routing.js
node --test askap-craft-ics.test.mjs deep-space-routing.test.js deep-space-routing-integration.test.js compact-object-spatial.test.js
node --test deploy-cache-tokens.test.js deployment-closure-coverage.test.mjs
```
Observed from exact main-file isolated staging: 39/39 targeted tests. Test covers source checksum, reproducible normalized JSON, coordinate conversion, source filter, fetch failure (mock HTTP), actual compact-layer logic with mocked Cesium primitives, card data, and prefixed exact source lookup. Checks of modified-file hashes and token changes passed; git diff --check passed. No full repository checkout, all-asset closure regression, real WebGL browser/mobile, live source sync, production deployment, or post-deployment browser acceptance claimed.
Full-repository tests and online acceptance required before promotion. No push/deploy performed.

## Release gate — 2026-12-30 (Asia/Taipei)

The preceding paragraphs record the initial candidate; the following supersedes its pre-acceptance status. The exact runtime patch was subsequently applied and tested against the full pinned main snapshot `20373e5656b891bf643c66933b9a237a8102979b`.

- Full scoped regression and deployment-integrity suite: **55/55 PASS**.
- Real Chromium 151 / Cesium 1.120.0 / WebGL browser checks: **11/11 PASS**; 600 CHIME, 12 ASKAP, 612 combined; one Viewer, mobile 390×844, source card, four-language switch and physical-Focus refusal; no new page or local HTTP error.
- Observatory-wide Node tests: 3,706 total, 3,678 pass, 6 fail, 22 skip. The six failures reproduced on the unchanged baseline; none is newly introduced by this increment. The two pre-existing external browser issues (YouTube avatar blocked by ORB and visitor-register HTTP 500) also reproduced unchanged.
- Scientific Cartography freeze guard: PASS; frozen tree `a4254c01ccc19fce2d6e67eb9d69bba973b9ac9b` and 12 pinned inputs unchanged. Independently checked 13,491 frozen paths.
- Author explicitly confirmed release on the scoped complete-acceptance / no-new-regression gate. This is authorization for the bounded ASKAP increment only, not acceptance of the six existing failures or any other source.

Pre-deployment gate: **PASS / RELEASE AUTHORIZED**. Actual production availability must be checked after promotion; this note is not evidence of deployment by itself.
