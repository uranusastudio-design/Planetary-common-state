# Kepler Archive — PCS Data Audit
*Date: 2026-08-30 | Status: Phase 1 Read-Only Audit*
*Branch: main | Auditor: direct code inspection + MAST/NExScI web retrieval*

---

## 1. Current PCS Implementation

### 1.1 UI Layers Present

The Milky Way scale (Level 8) already exposes four Kepler-specific Science Debug layers:

| Toggle | CSS Class | Renderer | Data |
|--------|-----------|----------|------|
| `kepler-field` | footprint polyline | `milky-way-layer.js` setKeplerField | Convex hull of 199,991 DR25 target coords |
| `kepler-targets` | point collection (cyan #76b8c8) | setKeplerTargets | 9,113 ordinary targets |
| `kepler-hosts` | point collection (gold #f1c56f) | setKeplerHosts | 1,978 confirmed-planet hosts |
| `kepler-candidates` | point collection (purple #bd91d8) | setKeplerCandidates | 1,628 candidate hosts |

All four are off by default, accessible via the Science Debug panel in Milky Way phase.

### 1.2 Backing Data File

**`PCS_OBSERVATORY/assets/deep-space/milky-way-kepler/kepler-observed-stars.json`**
- Size: 21.3 MB
- Schema version: 1, dataset ID: `pcs-mw-kepler-observed-stars-v1`
- Generated: 2026-08-13 from live TAP queries to NASA Exoplanet Archive + ESA Gaia DR3
- Sync script: `PCS_OBSERVATORY/scripts/sync-kepler-observed-stars.mjs`

**Deployed counts (per file `counts` field):**
| Metric | Value |
|--------|-------|
| Upstream DR25 stellar targets | 200,038 |
| Footprint coordinate count | 199,991 |
| Deployed records | 12,719 |
| — Ordinary targets | 9,113 |
| — Confirmed planet hosts | 1,978 |
| — Planet candidate hosts | 1,628 |
| Records with Gaia DR3 cross-match | 1,933 |
| Full 6D velocity state | 1,083 |
| Incomplete 6D state | 11,636 |
| Confirmed planets (total) | 2,778 |
| Planet candidates | 1,972 |
| False-positive KOIs (count only) | 4,736 |

**Sample policy:** All KOI/confirmed/false-positive hosts + deterministic `MOD(kepid,40)=0` field sample. Catalog identity is never synthesized.

### 1.3 Per-Record Fields

Each deployed record contains:
- `id`, `canonicalName`, `aliases` (KIC, Kepler name, host names, KOI names)
- `objectType` (3 types: ordinary target / confirmed host / candidate host)
- `scientificFidelityLevel` (B — observation-derived)
- `kepid`, `raDeg`, `decDeg`, `distancePc`, `distanceMethod`, distance errors
- `gaiaSourceId`, proper motions, parallax, radial velocity (where available)
- `kepmag`, `stellarParameters` (Teff, logg, radius, mass with errors)
- `keplerQuarters` (bitmask string — e.g. `"11111111111111111"` for 17 quarters)
- `confirmedPlanets[]` (per-planet: name, period, radius, mass, discovery year, reference)
- `candidatePlanets[]` (per-KOI: name, status, score, period, radius, delivery, disposition provenance)
- `falsePositives[]` (KOI names only — no detail records)
- `confirmedKois[]` (KOI names)
- `crossMatch` (Gaia method, separation arcsec where used)
- `knownLimitations[]`

### 1.4 Sources Used

| Source | Table | Release |
|--------|-------|---------|
| NASA Exoplanet Archive Kepler Stellar | `q1_q17_dr25_ks` | Q1-Q17 DR25 / SOC 9.3 |
| NASA Exoplanet Archive KOI Cumulative | `cumulative` | Live cumulative |
| NASA Exoplanet Archive Planetary Systems | `ps` | Live snapshot |
| ESA Gaia DR3 | `gaiadr3.gaia_source` | Gaia DR3 |

### 1.5 Search Support

`milky-way-catalog.js` `search()` delegates to `PCSMilkyWayKepler.search()` which matches:
- `canonicalName` (e.g. "Kepler-186")
- `kepid` (e.g. "8120608")
- `gaiaSourceId`
- `aliases[]` (KIC, KOI names, host names)

Tested: Kepler-10, Kepler-11, Kepler-22, Kepler-62, Kepler-90, Kepler-186, Kepler-452 — all present.

### 1.6 Object Card (Deep Space)

Current Object Card is the generic Deep Space card. No Kepler-specific card exists.  
Clicking a Kepler target resolves to the general Phase 3 structure card, which does NOT display:
- Confirmed planet list
- Quarter timeline
- Cadence type
- KOI disposition table
- False positive explanations
- Light curve access

### 1.7 Test Coverage

`PCS_OBSERVATORY/milky-way-kepler.test.js` — 4 tests:
1. Bundle is traceable DR25/Gaia scientific subset (counts, sources, footprint)
2. Priority Kepler systems (7 named systems) preserve KIC and Gaia identities
3. Missing radial velocity remains unavailable and prevents 3D propagation
4. Coordinate transform + deterministic render partitions

All 4 tests pass within the 886/886 global test run.

---

## 2. Official Archive Scope (DR25)

### 2.1 Mission Summary

- **Spacecraft:** Kepler
- **Launch:** 2009-03-06 | **Observing:** 2009-05-02 – 2013-05-11
- **Field:** ~100 sq. deg, Cygnus–Lyra region (RA ~290°–300°, Dec ~37°–52°)
- **Quarters:** Q0–Q17 (18 total; Q0 = 9-day commissioning)
- **Cadence modes:** Long cadence (LC, ~30 min), Short cadence (SC, ~1 min)
- **Targets per quarter:** ~160,000 LC + up to 512 SC (limited by bandwidth)
- **Detector:** 42 CCDs, 21 modules × 2 outputs each; module 3 failed 2010-01-07

### 2.2 MAST Product Families

**Light Curves (DR25):**
- Long cadence: `*_llc.fits` — per-target file covering all observed quarters per target
- Short cadence: `*_slc.fits`
- Columns: TIME, TIMECORR, CADENCENO, SAP_FLUX, SAP_FLUX_ERR, SAP_BKG, SAP_BKG_ERR, PDCSAP_FLUX, PDCSAP_FLUX_ERR, SAP_QUALITY, PSF_CENTR1/2, MOM_CENTR1/2, POS_CORR1/2
- Estimated file count: ~2.5M LC files (long + short, all quarters)
- Estimated size: ~30–50 GB compressed

**Target Pixel Files (TPF):**
- Long cadence: `*_lpd-targ.fits`
- Short cadence: `*_spd-targ.fits`
- Contain raw pixel arrays + aperture mask + WCS + quality + flux + background
- Estimated size: **~2.5 TB** (long cadence TPF is the dominant archive product)

**Full Frame Images (FFI):**
- `*_ffi.fits` — 54 FFIs total (roughly 1 per quarter, stored per-channel)
- Preserve full focal plane; all ~160k targets visible simultaneously
- Estimated size: ~100 GB

**Data Validation (DV) — DR25:**
- DVT FITS time series (`*_dvt.fits`): per TCE
- DV PDF reports
- DV summary products
- Estimated: ~34,000 TCE records → ~100k+ files, ~50 GB

**Engineering and Ancillary:**
- ANC-ENG, BKG, COL, CRCC, CRCT, LCS-TARG, RVC files
- Grouped by year 2009–2013
- Estimated size: ~50 GB
- Contains: background pixels, collateral, cosmic ray, reverse clock, target apertures

### 2.3 NASA Exoplanet Archive Tables

| Table | Rows (est.) | Description |
|-------|-------------|-------------|
| `q1_q17_dr25_ks` | 200,038 | DR25 stellar properties per observed target |
| `q1_q17_dr25_supp_stellar` | 779 | Corrected metallicities for 779 DR25 targets |
| `cumulative` (KOI) | ~9,564 | Cumulative KOI dispositions (live; includes DR25) |
| `q1_q17_dr25_tce` | ~34,000 | DR25 Threshold Crossing Events |
| `q1_q17_dr25_koi` | ~9,000 | DR25 KOI disposition subset |
| `q1_q17_dr25_robovetter` | ~34,000 | DR25 Robovetter metrics and dispositions |
| `q1_q17_dr25_inj_tce` | ~hundreds of thousands | Injection/recovery TCE products |
| `q1_q17_dr25_inj1` – `inj3` | varies | 3 injection groups |
| PS (confirmed, Kepler) | 2,787 | Confirmed Kepler planets (live archive snapshot) |

**KIC (Kepler Input Catalog):**
- Full catalog: ~13.1–13.2 million rows
- Photometric: griz photometry + physical parameters
- Machine-readable via MAST CasJobs and VizieR
- Estimated size: ~2 GB CSV

### 2.4 Key Counts (Official / Verified)

| Object | Count | Source | Date |
|--------|-------|--------|------|
| Confirmed planets (Kepler) | 2,787 | NExScI PS table | 2026-08-30 |
| Planet candidates (KOI) | 1,977 | NExScI cumulative | 2026-08-30 |
| Upstream stellar targets (DR25) | 200,038 | NExScI q1_q17_dr25_ks | kepler-observed-stars.json |
| TCE (DR25) | ~34,000 | NExScI q1_q17_dr25_tce | estimate from published papers |
| Total KIC rows | ~13.1M | KIC at MAST | published documentation |
| K2 confirmed planets | 549 | NExScI | 2026-08-30 |
| K2 candidates | 976 | NExScI | 2026-08-30 |

### 2.5 K2 (Separate Mission — Inventory Only)

- Campaigns C0–C19 (2014–2018), different pointing strategy
- Not mixed with Kepler Q0–Q17
- NExScI: `k2_pandc` table for K2 candidates
- MAST: separate K2 data collection
- **Status in PCS: not started; tracked as future task**

---

## 3. Implementation Gap Analysis

### 3.1 P0 — Critical Gaps (block core Kepler science UX)

| Gap | Current State | Required |
|-----|---------------|----------|
| Kepler-specific Object Card | None — uses generic Deep Space card | Star card: KIC, quarters, stellar params, planet list, KOI table, false positive list |
| Planet / KOI / TCE distinct cards | Not separated | Planet card, KOI card, TCE card — never collapsed |
| False positive detail | FP KOI names stored, no disposition info | Why was this signal rejected? (FP flags, centroid offset, secondary eclipse, etc.) |
| Quarter timeline | Quarter bitmask stored as string; not rendered | UI: Q0–Q17 observation coverage, which quarters have data |
| Cadence type per record | Not stored | Long cadence / Short cadence flag per target |
| TCE as object class | TCE count (`ntce`) stored per star; no TCE records | Distinct TCE: period, epoch, MES, duration, depth, DV metrics, status |
| Search: KOI names / TCE IDs | KOI aliases partially in `aliases[]` | "KOI-3158", "KOI-7016.01" etc. should resolve |

### 3.2 P1 — Science Gaps (light curve and pixel access)

| Gap | Description |
|-----|-------------|
| Light curve viewer | SAP + PDCSAP separate, quality filter, quarter selector, zoom/pan, transit markers |
| SAP vs PDCSAP distinction | Currently not visible to user; must be displayed as separate provenance levels |
| Quarter-stitched view | On-demand fetch from MAST API; not stored locally |
| On-demand FITS fetch | Need MAST API integration for per-target, per-quarter LC/TPF loading |
| TPF pixel viewer | Cadence slider, pixel image, aperture mask, numerical readout from FITS |
| FFI viewer | Tiled/downsampled display; full FITS for numerical extraction |
| DR25 stellar completeness values | Duty cycle, data span, CDPP, MES threshold — needed for completeness analysis |
| DR25 Robovetter metrics | Stored per TCE in NExScI; needed for disposition transparency |

### 3.3 P2 — Advanced Gaps

| Gap | Description |
|-----|-------------|
| Complete KIC (13.1M rows) | Only 200k observed targets currently used; full KIC needed for selection bias context |
| Injection/recovery products | Essential for scientifically honest occurrence rates |
| Detection efficiency products | Needed alongside injection/recovery |
| Window function per target | Per-target observational coverage characterization |
| Focal plane geometry | Module/output/channel mapping; dead module 3; quarter-dependent orientation |
| Occurrence-rate support architecture | Requires all of: target sample + efficiency + window + vetting completeness + reliability |
| Engineering/telemetry layer | P3 — diagnostic, not runtime |
| K2 campaigns | Separate architecture required; not authorized yet |

---

## 4. Recommended Architecture

### 4.1 Git vs Object Storage

**Stay in Git (current pattern):**
- `kepler-observed-stars.json` (21 MB) — stellar catalog subset ✓
- Sync scripts (`scripts/sync-kepler-observed-stars.mjs`) ✓
- JSON manifests and checksums
- Small catalog tables: KOI cumulative (~5 MB), TCE (~50 MB), DR25 stellar subset (~50 MB)
- Footprint geometry

**Do NOT commit to Git:**
- Raw FITS files (TPFs, LCs, FFIs) — would exceed GitHub LFS quotas
- Full 13.1M-row KIC CSV
- Robovetter / injection-recovery FITS products

**Object storage / CDN (future):**
- FITS files served on-demand from MAST or mirrored CDN
- Full KIC indexed in browser-queryable format (e.g., HEALPix-tiled parquet)

### 4.2 Runtime Strategy

| Data | Strategy |
|------|----------|
| Stellar catalog (12,719 records) | Bundled in JSON at load time (current) ✓ |
| KOI cumulative | Bundle at sync time (~5 MB, 9,564 rows) |
| TCE table | Bundle at sync time (~50 MB → compressed ~5 MB indexed) |
| DR25 stellar completeness | Bundle at sync time (subset, 200k rows → ~20 MB) |
| Light curve FITS | On-demand fetch from MAST API per user request |
| TPF FITS | On-demand fetch, cache per KIC + quarter |
| FFI | Tiled downsampled tiles for display; FITS for numerical access |

### 4.3 Phase-1 Stop Gate Summary

**Before any FITS download or large catalog download begins, Alvin must see:**

| Product | Est. Files | Est. Size | Decision needed |
|---------|------------|-----------|-----------------|
| Long-cadence LC FITS | ~2.5M | ~30–50 GB | On-demand only OR local mirror? |
| Short-cadence LC FITS | ~500k | ~15–20 GB | On-demand only? |
| Long-cadence TPF FITS | ~2.5M | ~2.5 TB | On-demand only — do NOT mirror |
| Short-cadence TPF FITS | ~500k | ~600 GB | On-demand only — do NOT mirror |
| FFI FITS | ~4,500 | ~100 GB | Tile for display; FITS on-demand |
| DV FITS products | ~100k | ~50 GB | On-demand only |
| Engineering/ancillary | ~thousands | ~50 GB | P3 — skip |
| KIC full CSV | 1 file | ~2 GB | Yes — bundle |
| DR25 stellar | 1 file | ~50 MB | Yes — bundle |
| KOI cumulative | 1 file | ~5 MB | Yes — bundle (already partially done) |
| TCE table | 1 file | ~50 MB | Yes — bundle |
| Robovetter | 1 file | ~20 MB | Yes — bundle |

**Total raw archive (FITS):** ~3–4 TB  
**Metadata-only (catalogs, no FITS):** ~200–300 MB  
**Current deployed footprint (bundled JSON):** ~21 MB

**Recommendation: Do NOT mirror raw FITS. Use MAST on-demand API for LC/TPF/FFI access.**

---

## 5. Proposed Implementation Phases

### Phase K1 — Object Card + TCE Architecture (P0)
1. Add `sync-kepler-koi-tce.mjs` script to fetch and bundle:
   - Full KOI cumulative table (~9,564 rows)
   - DR25 TCE table (~34,000 rows, key fields only)
   - DR25 Robovetter dispositions
2. Create `kepler-object-card.js` rendering engine for star / planet / KOI / TCE
3. Extend search to resolve KOI IDs, TCE numbers, Kepler planet names
4. Quarter timeline UI in Object Card
5. Tests: KOI/TCE/planet card separation; false-positive detail; search regression

### Phase K2 — Light Curve On-Demand (P1)
1. Integrate MAST API / astroquery-style fetch for `*_llc.fits` per KIC
2. SAP / PDCSAP viewer with quality flag toggle
3. Quarter stitching with gap annotation
4. Provenance label: "PIPELINE-EXTRACTED PHOTOMETRY" vs "SYSTEMATICS-CORRECTED"
5. Cache by `{kic, quarter, cadence, release}`
6. Tests: SAP/PDCSAP separation; quality filter; cache identity; no duplicate loads

### Phase K3 — TPF Pixel Viewer (P1/P2)
1. On-demand MAST TPF fetch per KIC + quarter
2. Pixel image with aperture mask overlay
3. Cadence slider with quality state
4. Numerical readout from FITS pixels (not inferred from display RGB)
5. Tests: pixel value integrity; aperture mask rendering

### Phase K4 — FFI + Focal Plane (P2)
1. Tiled FFI display (downsampled tiles in object storage)
2. Focal plane geometry: 42 CCDs, dead module 3
3. Sky target → module → output → pixel chain
4. Tests: tile load; WCS accuracy; dead-module labeling

### Phase K5 — Completeness + Injection/Recovery (P2)
1. DR25 stellar completeness (duty cycle, CDPP, MES threshold)
2. Injection/recovery products from NExScI
3. Window function per target
4. Architecture for scientifically honest occurrence-rate support
5. Tests: completeness data does not mix with planet detections

---

## 6. Known Constraints

- MAST FITS downloads are rate-limited; bulk access requires `wget`/`curl` scripts or astroquery
- Light curve per-target files at MAST can be fetched via: `https://archive.stsci.edu/missions/kepler/lightcurves/{kic_prefix}/{kic}/`
- AWS Open Data Registry also hosts Kepler data (s3://stpubdata/kepler/) — faster, no rate limit
- KIC coordinates are ICRS/J2000; current sync script correctly preserves original epoch alongside Gaia J2016.0
- Module 3 failure 2010-01-07: affects targets on channels 5 and 6 from Q5 onward; must be preserved as quality event, not silently removed
- BKJD time convention: BKJD = BJD − 2454833.0; must be stored alongside BJD/UTC
- SAP/PDCSAP: PDCSAP is NOT raw observation; must always be labeled as systematics-corrected pipeline output
- K2 data is separate and must never be mixed with Kepler Q0–Q17 data

---

*Phase-1 stop gate: KEPLER_DATA_AUDIT.md and KEPLER_ARCHIVE_MANIFEST.md complete.*  
*Do not begin FITS download without Alvin's explicit approval.*
