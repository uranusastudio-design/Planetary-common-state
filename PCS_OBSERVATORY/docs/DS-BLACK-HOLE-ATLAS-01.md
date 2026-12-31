# DS-BLACK-HOLE-ATLAS-01 — independent evidence-separated sky atlas

Snapshot date: 2027-01-01 (Asia/Taipei). Alvin Lin authorized atomic publication after acceptance. Base and rollback point: `40abe0bd0ea3004af62253b7e303fb6edf3af347`.

## Admitted sources and scientific scope

- BlackCAT (Corral-Santana et al. 2016, A&A 587 A61; https://www.astro.puc.cl/BlackCAT/transients.php): 75 source systems and their individual detail pages. 20 explicitly dynamically confirmed, 55 differently supported candidates (5 mass-suggested, 4 X-ray-suggested, 1 optical-suggested, 45 unspecified). Original coordinate text, source URL and source hashes retained. Independent ICRS to Galactic comparison maximum discrepancy 0.000208 degrees. Credit BlackCAT and its authors, not PCS. No source HTML redistributed.
- Remco van den Bosch, black-hole mass compilation (https://github.com/remco-space/Black-Hole-Mass-compilation), 294 FITS rows, MIT license and original FITS bundled. 175 dynamical compilation, 69 upper limits, 49 reverberation estimates, 1 globular-cluster candidate; 30 records without valid angular direction remain text-only. Selection flags retained.
- Sgr A*, M87*, Gaia BH1/BH2/BH3: five individual measured anchors or astrometric dynamical systems. Landmark and compilation records may overlap; 374 source records, 344 angular records, NOT a count of distinct black holes. Do not place missing coordinates at the origin.
- Quaia: Storey-Fisher et al. 2024, ApJ 964 69, https://doi.org/10.5281/zenodo.10403370 ; NASA/IPAC IRSA TAP `quaia`, CC BY 4.0. All 1,295,502 unique catalogue source IDs, RA, Dec, redshift, redshift error, G magnitude (7,773,012 fields). Full original IRSA response SHA-256 `aba41cd84481d214bfbea83fb9341320e3878a56f33cad7e543087e85f4313ff`. 72 gzip-packed 5-degree RA shards; manifest records exact sizes, hashes, source precision, and integer encoding; independent full decode matched all values and 2,448 occupied 5-by-5-degree cells. One original server bin assignment independently verified because displayed RA rounds to 140 degrees. Every cell's individual rows available on demand, with exact 64-bit source IDs. Quasars are catalogue objects, not a catalogue of individually proven black holes; redshift is not a Cartesian distance.
- GWOSC: reuse existing PCS 391-event snapshot dated 2026-08-30, explicitly live-refresh HOLD (official catalog API calls HTTP 500); no false individual sky points, no inference that every event is a BH merger. This is not a complete current gravitational-wave catalogue.

See data/provenance.json, data/quaia-full/manifest.json, source links in the atlas, raw source-query checks and source-specific record files. No known/unknown cosmic population completeness claim, no 3D coordinates inferred from angular positions, no cross-catalogue deduplication claim. Other AGN catalogues and currently inaccessible GWOSC updates remain out of scope.

## Acceptance

- Independent full-row comparison: 1,295,502 IDs, 7,773,012 values, 72 shard hashes, all 2,448 occupied cell counts. Zero mismatch.
- Local Node atlas suite: 5/5. Real Chromium atlas suite: 10/10; fail-closed primary JSON and corrupted shard paths, four locales, classifications, data drilldown, mobile.
- Integrated Chromium/Cesium suite: 12/12: actual existing viewer, new locale-aware atlas link, ALMA 16, MeerKAT 89, VLT 28 products / 18 observations / 14 labels / 6 sky labels, fail-closed VLT, four locales, mobile and close. No page errors, missing fixtures or unexpected HTTP failures. Browser uses pinned existing source archive and candidate bytes, not live backend.
- Full project regression initially 3,740 tests, 3,711 pass, 7 fail, 22 skip. One additional failure (rebaseline-record required fields) corrected; complete deployment closure suite rerun 12/12. Full project regression rerun after correction: 3,740 tests, 3,712 pass, 6 fail, 22 skip. Six failures already existed in the baseline full project regression (3,735 tests, 3,707 pass, 6 fail, 22 skip); no unrelated fixes or weakened tests.
- Frozen Scientific Cartography tree verified unchanged (`a4254c01ccc19fce2d6e67eb9d69bba973b9ac9b`); 12/12 pinned hashes matched. Standalone atlas, scoped Deep Space navigation and cache token only; no backend changes.

Release validation must separately verify the deployed public bytes; local acceptance alone does not establish live deployment.
