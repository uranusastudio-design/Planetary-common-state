# DS-SOUTH-OBSERVATORY-03 — MeerKAT (South Africa)

**Authorized release scope — complete published Table 1, partial frequency coverage (3/8); original eight-band source HOLD.**
Baseline: ALMA production commit `5d3db9599a764e3b3f6dc271eaffe1e836fbcaaf`. Date: 2026-12-30 (Asia/Taipei).

## Original sources and retrieval gate

- Gitika et al., *Flux density monitoring of 89 millisecond pulsars with MeerKAT*, MNRAS DOI [10.1093/mnras/stad2841](https://doi.org/10.1093/mnras/stad2841).
- Actual public [arXiv v1 preprint](https://arxiv.org/abs/2309.07564v1), version 2023-09-14, Table 1 on pages 4–5, SHA256 `8926ba41cfc4bee6a54aa239183a94ed817f98ef29c4b9c9366a93810978835e`. This is the prior pinned PDF, not an assertion that it is byte-identical to the final peer-reviewed edition. Only numeric facts and source identifiers extracted, not the article or its typesetting.
- [Companion dataset DOI 10.26185/6487ea315602c](https://doi.org/10.26185/6487ea315602c). [DataCite record](https://api.datacite.org/dois/10.26185/6487ea315602c) HTTP 200 verified title, author, 89 MSPs, eight-channel content and public scientific use. DataCite rightsList is empty. Previously retrieved CKAN metadata identifies Creative Commons Attribution (cc-by, exact version unspecified); complete CSV is `doitable.csv`, reported size 36,640 bytes (not verified content size). Current direct CSV, API metadata and datastore all HTTP 503; primary DOI resolution HTTP 503, direct published dataset page in browser HTTP/2 protocol error. No full payload retrieved. Verify actual source terms/version and file contents before promotion.
- Author-designated [Pulsar Portal](https://pulsars.org.au/) accessible and displaying current observation directory, with [data policy](https://pulsars.org.au/data-usage/) and [disclaimer](https://pulsars.org.au/data-disclaimer/). Its public observation summaries are not the fixed 2019–2022 publication table; reprocessing may change outputs, and its decimated download is one channel. No replacement records ingested, no auth or bulk retrieval attempted.
- Prior independent TPA catalog access remained blocked/unavailable; it is a different study and not an approved substitution.

## Scientific verification

Two independent readers of the pinned PDF (Poppler layout and PyMuPDF spatial word rows) agree on all 1,157 fields of 89 unique source rows. The first 12 rows are identical to the already tested extract. 89 pulsars × 3 published sub-band summaries (944, 1429, 1625 MHz) = 267. The original 8-band expected matrix has 712 pulsar-band slots; 445 slots (5 bands for 89 pulsars) are not supplied by Table 1. Counts refer to summary slots, not observation epochs. Sum of source observation counts is 6,436, not unique epochs. No missing-band interpolation.
- Mean flux density mJy, modulation index, maximum/median flux ratio, source observation count, dispersion measure (pc cm^-3), and source's eight-band spectral-index fit. Preserve reported uncertainty notation and last-digit interpretation; never infer confidence level or equate standard deviation with reported uncertainty.
- Recompute descriptive statistics from rounded Table 1 values only: unweighted source spectral-index mean -1.8641573, SEM 0.0605007, agrees with paper -1.86(6). 1429 MHz max/median ratios mean 5.36854, median 2.8, maximum 32.1 (J2229+2643), consistent with source approximate prose. This verifies extraction/aggregation, not independent derivation of the original eight-band fits or raw flux calibration.
- No exact positions or physical distances supplied by Table 1; never construct a 3D location, invent epoch data, infer live measurements, or add a PCS residual/scalar.

## Scope and gates

Independent lazy-loaded four-language panel, 89 selectors, three discrete points with uncertainty, explicit coverage note (three published bands only), accessible text, error/retry, source links. Existing ALMA, ASKAP, CHIME, Earth and physical routing untouched. Deterministic raw TSV to JSON builder pins source bytes and rejects a malformed or wrong sample.
Full eight-band admission gate: obtain original published CSV, verify DOI/license and hash/header/units/quality/null rules; reconcile all 89 names and shared 3-band fields with verified Table 1 (account for reported rounding and revisions), inspect all 712 slots and report unavailable measurements without invention. Repeat unit, full scoped regression, actual browser and deployed-visible acceptance. Current candidate must not be promoted as complete; production remains on existing ALMA baseline or later user changes.

## Acceptance evidence (local candidate)

- Targeted integration: 65/65 passed. Full top-level Node suite: 3,721 total, 3,693 pass, 6 fail, 22 skip. Exact six failure names match the ALMA baseline; no added failures, not an all-green global suite.
- Cartography scoped historical tree guard passed (12 external pins).
- Actual isolated Chromium/Cesium browser: 12/12 passed, 89 selectors, actual 267 measurements, first/last check, existing ALMA 16 and ASKAP/CHIME 612, four languages, 390×844, errors/retry, one viewer. No page exceptions or unintended local errors or missing fixtures. All external requests were blocked by design (including visitor registration); not a live backend check.
- Read-only GitHub inspection: main is still `5d3db9599a764e3b3f6dc271eaffe1e836fbcaaf`. All six actual public static ALMA release assets independently fetched and match exact published bytes (HTTP 200). No push or production deployment performed in this stage.

## 2026-12-31 continuation — Version of Record verification

The publisher's public final article and CrossRef Version of Record metadata confirm CC BY 4.0 for the article and Table 1. The exact separate companion eight-band dataset license version remains unverified. Four repeated responsive publisher table views agree; all 89 rows, 13 fields per row, 1,157 fields total agree exactly with the previously verified preprint numerical extract after whitespace/Unicode dash normalization alone. This establishes numerical equivalence of the tables, not byte identity of the publications. The comparison receipt and verifier are included in the candidate; the UI links the publication DOI and identifies CC BY 4.0 with its limited scope. The 267 original three-band summaries remain unchanged. 445 of 712 expected band slots remain unavailable; no additional values were imputed.

Actual repeated GETs for CSV, CKAN and datastore returned HTTP 503; DataCite, CrossRef and publisher article returned HTTP 200; the attempted VizieR catalog endpoint returned 404 (not proof of universal absence). Full dataset access and exact companion rights remain blockers.

Current targeted integration: 66/66 passed. Full scoped test suite: 3,722 total, 3,694 pass, 6 fail, 22 skip; all six failing names match the previous baseline. Isolated real Chromium/Cesium: 13/13 passed, including published DOI, explicit attribution/partial coverage, four languages and mobile viewport. All exterior requests blocked intentionally; two unrelated historical/evidence backend failures and intentional 503 injection were logged; no live backend acceptance claimed. Prior Cartography guard result is historical; no new Cartography changes in this candidate. GitHub main remains the ALMA release SHA above; six online assets returned HTTP 200 and match exact ALMA production bytes. No push, no deployment. HOLD remains until full original data admission and full scientific and production acceptance.

## 2026-12-31 authorized bounded release

Alvin explicitly authorized push/deployment of the verified candidate after being informed that the full eight-band original dataset is unavailable. Scope is the complete 89-row Table 1 catalogue and 267 published band summaries only, not a complete original archive or eight-band dataset. The full-data admission gate above remains HOLD and requires the original dataset and independent verification. Production acceptance will be recorded from the actual deployed assets after promotion; no claim of deployment is made in this pre-promotion document.
