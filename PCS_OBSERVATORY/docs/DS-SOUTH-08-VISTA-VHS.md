# DS-SOUTH-08A/B — VISTA Hemisphere Survey DR5 v3
Date: 2027-01-02 Asia/Taipei. Candidate source baseline 44e752b6b4e2fa3801b9d67e90ce718077a83479.

## Bounded release
VHS DR5 v3 from ESO Science Archive Facility, table safcat.VHS_CAT_V3: 1,374,207,485 native records, 151 columns in the release; PCS does **not** locally ingest the entire catalogue. 08A fixed snapshot contains 7,366 merged detection IDs and 26 selected original columns, four circular queries including one zero-result control. Three populated counts 6,605 / 653 / 108, verified by independent COUNT queries; raw queries, response headers, and SHA-256 receipt in module source/ and data/manifest.json. Four-band magnitude counts: Y 4,900; J 5,072; H 87; Ks 3,802; not additive. No physical-object or cross-catalogue association, distance, or calibration claim.

08B adds an on-demand, browser-direct, anonymous ESO TAP CSV query. Cone by RA/Dec and radius 0.000001–0.5°, exact native SOURCEID or full VHS name. Optional original band magnitude-presence and primary flags. At most 25/50/100 records per page plus one lookahead; ascending original ID keyset, never numeric JS coercion for IDs. Each response checks pinned 26-column header, row count, strictly increasing identifiers, query bounds, finite numeric measurements, original flag/range constraints. Empty CSV fields remain null; native zero bit flags don't imply observation. Query results are historical release records fetched on demand, not new telescope exposures. Source response UTC is displayed; no total for arbitrary cones, no silent fallback. Timeouts, failed source or invalid response clear live rows; local snapshot is a distinct view. No source credentials or PCS backend change. Sources issued under CC BY 4.0; raw query CSV headers preserved; modified by selection of fields and blank-to-null representation only.

## Sources
- ESO catalogue: https://www.eso.org/qi/catalog/show/290
- ESO TAP: https://archive.eso.org/tap_cat/sync
- ESO DR5 release description: https://www.eso.org/rm/api/v1/public/releaseDescriptions/144
- ESO data policy: https://archive.eso.org/cms/eso-data-access-policy.html
- Based on data obtained from the ESO Science Archive Facility with DOI: https://doi.org/10.18727/archive/57. ESO programme 179.A-2010. © ESO, https://creativecommons.org/licenses/by/4.0/.

## Evidence and protection
- Real ESO HTTP 200 and CORS header; real browser first 2 pages, 50 non-repeating IDs, previous page, exact ID/name, zero-return control, H band filter; four languages, mobile 390px, HTTP failure with no fallback, no JS errors. Extra cone (30.2°, −50°, radius 0.05°) independently returned 25 IDs absent from 08A.
- Node unit and original snapshot receipt integration tests in vista-vhs-live.test.cjs. Parent telescope-room change adds one link; no change to Earth, Cartography, residuals, other Deep Space observations, or backend. Production deployment and acceptance are separately gated, not asserted by this document.
