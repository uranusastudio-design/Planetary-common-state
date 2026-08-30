# Kepler Archive Manifest
*Date: 2026-08-30 | Status: Phase 1 inventory — no downloads initiated*
*Primary archives: MAST/STScI (FITS products) + NASA Exoplanet Archive / NExScI (catalog tables)*

---

## Product Families

| Product | Archive | Release | Est. Files | Est. Size | Format | Scientific Role | Priority | Runtime |
|---------|---------|---------|------------|-----------|--------|-----------------|----------|---------|
| Long-cadence Light Curves | MAST | DR25 | ~2.0–2.5M | ~30–50 GB | FITS (`*_llc.fits`) | Pipeline photometry (SAP+PDCSAP) per target per quarter | P0 | On-demand |
| Short-cadence Light Curves | MAST | DR25 | ~400–600k | ~15–20 GB | FITS (`*_slc.fits`) | 1-min cadence; asteroseismology, flares | P1 | On-demand |
| Long-cadence TPF | MAST | DR25 | ~2.0–2.5M | **~2.5 TB** | FITS (`*_lpd-targ.fits`) | Pixel-level photometry + aperture mask + WCS | P1 | On-demand |
| Short-cadence TPF | MAST | DR25 | ~400–600k | **~600 GB** | FITS (`*_spd-targ.fits`) | Short-cadence pixel data | P2 | On-demand |
| Full Frame Images | MAST | all Q | ~4,500 | ~100 GB | FITS (`*_ffi.fits`) | Full focal plane; no target selection | P1 | Tiled tiles + on-demand FITS |
| Data Validation (DVT) | MAST | DR25 | ~100k | ~50 GB | FITS (`*_dvt.fits`) | Per-TCE time series + centroid + diagnostic | P1 | On-demand |
| Ancillary Engineering | MAST | 2009–2013 | ~thousands | ~50 GB | FITS | Spacecraft telemetry, background, calibration | P3 | Archive only |
| Background Pixels (BKG) | MAST | all Q | ~thousands | ~few GB | FITS | Background pixel frames | P3 | Archive only |
| Collateral Pixels (COL) | MAST | all Q | ~thousands | ~few GB | FITS | Smear + black correction pixels | P3 | Archive only |
| KIC — Full Catalog | MAST / VizieR | final | 1 file | ~2 GB | CSV / IPAC | 13.1M target catalog for FOV context | P0 | Indexed (LOD tiles) |
| DR25 Stellar Properties | NExScI | DR25 | 1 file | ~50 MB | CSV via TAP | 200,038 observed targets; Teff, logg, radius, mass, completeness metrics | P0 | Bundled JSON |
| DR25 Supp. Stellar | NExScI | DR25 | 1 file | ~1 MB | CSV via TAP | 779 corrected metallicity targets | P0 | Bundle alongside DR25 |
| KOI Cumulative | NExScI | Live | 1 file | ~5 MB | CSV via TAP | ~9,564 KOI dispositions (CANDIDATE / CONFIRMED / FALSE POSITIVE) | P0 | Bundled JSON |
| DR25 TCE Table | NExScI | DR25 | 1 file | ~50 MB | CSV via TAP | ~34,000 Threshold Crossing Events; period, epoch, MES, duration, depth | P0 | Bundled JSON |
| Confirmed Planets (PS) | NExScI | Live | 1 file | ~5 MB | CSV via TAP | 2,787 Kepler-confirmed planets with characterization | P0 | Bundled JSON (already partially in stellar) |
| DR25 Robovetter | NExScI | DR25 | 1 file | ~20 MB | CSV via TAP | Vetting metrics + disposition per TCE | P1 | Bundled JSON |
| Injection/Recovery TCE | NExScI | DR25 | 3 files | ~500 MB | FITS / CSV | Detection efficiency; 3 injection groups | P2 | On-demand |
| Window Function | NExScI | DR25 | per target | varies | FITS | Per-target observational coverage characterization | P2 | On-demand |
| Detection Efficiency | NExScI | DR25 | varies | varies | FITS/CSV | Required for occurrence-rate calculations | P2 | On-demand |

---

## Storage Summary

| Category | Est. Size | Decision |
|----------|-----------|----------|
| **Metadata-only (catalogs, JSON — no FITS)** | **~200–300 MB** | ✅ Bundle in repo (continue current pattern) |
| Currently deployed (`kepler-observed-stars.json`) | 21 MB | ✅ Already in repo |
| Incremental catalog additions (KOI+TCE+Robovetter) | ~80–130 MB raw → ~10–20 MB bundled | ✅ Add to repo |
| Full KIC (13.1M rows) | ~2 GB | ⚠ HEALPix tiles in object storage; not raw CSV in Git |
| **Light curve FITS (LC only)** | **~50 GB** | ⚠ On-demand via MAST API or AWS Open Data; no local mirror |
| **TPF FITS (long cadence)** | **~2.5 TB** | 🚫 Do NOT mirror — on-demand only |
| **TPF FITS (short cadence)** | **~600 GB** | 🚫 Do NOT mirror — on-demand only |
| **FFI FITS** | **~100 GB** | ⚠ Generate display tiles; FITS on-demand |
| **DV / DVT FITS** | **~50 GB** | ⚠ On-demand per TCE |
| Engineering/ancillary FITS | ~100 GB | 🚫 P3 — do not ingest |
| **Total raw FITS archive** | **~3.5–4 TB** | 🚫 Do NOT mirror without explicit authorization |

**Metadata-only footprint:** ~200–300 MB → fits comfortably in repo  
**Full FITS archive:** ~3.5–4 TB → on-demand access only (MAST or AWS)

---

## Machine-Readable Access

### MAST (FITS products)
- **MAST Portal:** https://mast.stsci.edu/portal/
- **Astroquery:** `from astroquery.mast import Observations; Observations.query_criteria(obs_collection='Kepler', ...)`
- **Bulk download scripts (curl):** https://archive.stsci.edu/missions-and-data/kepler/kepler-bulk-downloads
  - Light curves: `kepler_llc_YYYY.sh` (per year)
  - TPFs: `kepler_ltp_YYYY.sh`
  - FFIs: `kepler_ffi.sh`
  - DV: `kepler_dv_YYYY.sh`
- **AWS Open Data (no rate limit):** `s3://stpubdata/kepler/`
  - LC path pattern: `s3://stpubdata/kepler/lightcurves/{KICPREFIX}/{KIC}/{filename}`
  - Preferred for bulk access; free egress in same AWS region as us-east-1
- **MAST direct URL:** `https://archive.stsci.edu/missions/kepler/lightcurves/{kic_prefix}/{kic_padded}/`
- **Data Validation:** `https://archive.stsci.edu/missions/kepler/dv/`

### NASA Exoplanet Archive TAP (catalog tables)
- **TAP endpoint:** `https://exoplanetarchive.ipac.caltech.edu/TAP/sync`
- **ADQL format:** `?query=select+*+from+q1_q17_dr25_ks&format=json`
- **Key tables:**
  - `q1_q17_dr25_ks` — DR25 stellar properties
  - `q1_q17_dr25_supp_stellar` — supplemental metallicities
  - `cumulative` — KOI cumulative dispositions
  - `q1_q17_dr25_tce` — DR25 TCE catalog
  - `q1_q17_dr25_koi` — DR25 KOI subset
  - `q1_q17_dr25_robovetter` — Robovetter output
  - `q1_q17_dr25_inj1`, `inj2`, `inj3` — injection/recovery groups
  - `ps` — Planetary Systems (confirmed planets)

### Existing PCS sync infrastructure
- `PCS_OBSERVATORY/scripts/sync-kepler-observed-stars.mjs` already implements:
  - TAP queries for stellar, KOI, confirmed planets
  - Gaia DR3 batch cross-match
  - Convex hull footprint computation
  - Deterministic subset sampling
  - Checksum tracking
  - Output to JSON bundle

---

## Phase-1 Stop Gate

**⛔ STOP: Human must approve before any FITS download begins.**

### Storage decision required

| Question | Options |
|----------|---------|
| FITS access strategy | A) On-demand from MAST API only (no local mirror) — **recommended** |
| | B) Mirror LC FITS only (~50 GB) to object storage |
| | C) Mirror LC + TPF (~3+ TB) — do NOT recommend without dedicated storage |
| Full KIC integration | A) HEALPix-tiled in object storage — **recommended** |
| | B) Browser-queryable ADQL API call per search — simpler to start |
| AWS Open Data usage | Free for compute in same region; requires AWS account for high-volume access |

### Recommended immediate next steps (no FITS, no large downloads)

1. **Phase K1 first:** Add TCE + KOI + Robovetter catalog bundle via TAP (extend existing sync script)
2. **Build Kepler Object Card** using existing 21 MB JSON + new TCE/KOI JSON
3. **Wire search** for KOI IDs and TCE numbers
4. **Quarter timeline** in Object Card (bitmask already in data)
5. **False-positive detail** from KOI cumulative disposition flags

Total additional Git footprint for Phase K1: ~20–30 MB  
No FITS access required for Phase K1.

---

*Do not begin FITS download or large KIC mirror without Alvin's explicit approval.*  
*See KEPLER_DATA_AUDIT.md for full implementation gap analysis and phase plan.*
