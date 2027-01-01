# DS-BLACK-HOLE-ATLAS-02 — GWTC-6 and hard X-ray AGN increment

Local source retrieval: 2027-01-01 (Asia/Taipei). Previous accepted production release: `574c23be7b1ef4864859f589a68213151bee7797`. New candidate is confined to the independent Black Hole Atlas, its source adapters, tests and documentation. No deployment is implied by this report.

## Source admission

| Layer | Source | Verified rows and boundaries |
| --- | --- | --- |
| GWTC | GWOSC cumulative [JSON](https://gwosc.org/eventapi/json/GWTC/) and [CSV](https://gwosc.org/eventapi/csv/GWTC/), [O4c release](https://gwosc.org/news/o4c-open-data-release/) | 492 unique canonical event names; all 391 previous events retained and 101 GWTC-6.0 events new. 20,664 overlapping JSON/CSV fields verified, all 23,616 preferred parameter values/offsets/units independently compared. |
| Swift/BAT | [105-month catalog](https://swift.gsfc.nasa.gov/results/bs105mon/), Oh et al. 2018 ApJS 235:4, [dated ASCII](https://swift.gsfc.nasa.gov/bat_survey/bs105mon/data/BAT_105m_catalog_07jul2019.txt) | 1,632 original rows, 1,105 AGN-classified rows (947 non-beamed, 158 beamed, including 10 explicitly tagged as candidate); 527 non-AGN or unclassified excluded. Full 22 source fields retained for the admitted rows. |
| BASS DR2 | Koss et al. 2022 ApJS 261:2 [paper](https://doi.org/10.3847/1538-4365/ac6c05); [CDS VizieR table 9](https://doi.org/10.26093/cds/vizier.22610002), full query from vizier.idia.ac.za | 858 component-aware records, 790 non-null log10 black hole mass estimates in the accessed table (paper abstract states 780; actual retrieved table count is reported rather than substituted), 857 non-null redshifts, all 858 coordinate pairs. Table 9 does not supply mass uncertainties. |

Source SHA-256 and exact query URL are in `black-hole-atlas/data/increment-02-receipt.json` and each data file. Reproduce with
`python scripts/deep-space/build-black-hole-atlas-increment-02.py SOURCE_DIR black-hole-atlas/data` after the original atlas generation. SOURCE_DIR contains archived files named gw-api1, gw-csv, bat-ascii, bat-original, bass-viz-idia. Python 3 and lxml required. Raw source evidence is preserved privately; no third-party HTML or raw VizieR TSV is served by PCS.

- GWTC published compact-binary event candidates: 492 is **not** a black-hole count. P_astro is astrophysical origin probability; P_BBH, P_NSBH, sky probability maps/areas are not supplied by the summary and remain null. Source-specific event version and URL, source-frame/detector-frame parameters and signed asymmetric offsets preserved without reinterpretation. GPS-to-UTC conversion uses the actual 2015 and 2017 GPS–UTC offsets of 17 and 18 seconds respectively (first event 2015-09-14T09:50:45.400Z).
- Swift: filter by source class codes 40/50/60/70/80. No black hole confirmation from X-ray detection, no classification assigned to excluded rows. Coordinates are original J2000 counterpart directions; flux in 10^-12 erg cm^-2 s^-1, 14–195 keV band, 90% source bounds. 11 source photon-index intervals exclude their own center: normalized bounds null, raw original fields retained, UI marks unavailable. For record 837 two representations differ (dated ASCII 252.8339°, -59.2348°; HTML 252.8456°, -59.2345°). Dated ASCII selected explicitly; alternative shown, no inferred correction.
- BASS: optical counterpart coordinates, source classifications, mass estimate methods, log bolometric luminosity, Eddington ratios and source distance retained. Nulls never filled. Exact shared Swift designation links for 836 rows; 796 within 5 arcsec, 823 within 30 arcsec, but these are link evidence only; no deduplication or claim of physical identity. Components distinguished using source ID + component code; 855 numerical IDs, 858 component-aware records.
- Rights: GWOSC [CC BY 4.0](https://gwosc.org/about/). Swift NASA scientific data, [NASA policy](https://science.data.nasa.gov/about/license), survey attribution and original paper; no protected website material. BASS paper and its published Table 9 CC BY 4.0 per [ETH repository record](https://doi.org/10.3929/ethz-b-000559668) and published article; reconstructed factual fields only, credit original authors and CDS VizieR. Mirror rights URI was not reachable; no raw mirror payload redistributed. Respect separate archive-specific terms on future datasets.

## Acceptance

- 11/11 targeted Node tests (5 original atlas including unchanged full Quaia decode, 6 increment tests).
- 17/17 actual isolated Chromium checks using exact candidate data; old layers, invalid primary data, corrupt Quaia shard, GWTC-6 event source and offsets, Swift fail-closed and retry, coordinate conflict, invalid interval, BASS source and no false mass error, four languages, mobile. No page errors.
- Independent source-to-output comparison: 23,616 GW fields; 1,105 × 22 Swift raw fields; 858 × 17 BASS facts, all matched. No old event name lost.
- Full repository regression: 3,746 tests, 3,718 passed, 6 failed, 22 skipped. Same six pre-existing failures as previous release; zero new failures. No unrelated tests weakened.
- All 87 existing atlas data files other than the versioned GW index, including 72 Quaia shards, exactly unchanged. Only independent atlas files and increment tests/docs changed. Deep Space navigation, ALMA, MeerKAT, VLT, frozen Scientific Cartography untouched.
- Formal deployment gate: require fresh explicit user authorization, atomically publish scoped files, verify main and Cloudflare deployment status, then HTTP 200 + SHA-256 parity and browser checks on fetched public production assets.

## Next source increment (not admitted)

eROSITA eFEDS paper catalog (Liu et al. 2022, A&A 661 A5, DOI 10.1051/0004-6361/202141643): CDS VizieR metadata for 22,079 AGN catalog rows discovered; original eROSITA download returned HTTP 503; actual full data/column definitions and licensing need to be acquired and verified before admission. Chandra ChaMP SDSS matched quasar catalog (Green et al. 2009, HEASARC SDSSCXOQSO, 1135), XMM-Newton SDSS DR5 QSO survey (Young et al. 2009, corrected table, 792), NuSTAR, additional mass catalogues and source-supplied GW sky probability products are separate future increments. No raw data for these are claimed admitted. No catalogue is a complete population or a census of all black holes.
