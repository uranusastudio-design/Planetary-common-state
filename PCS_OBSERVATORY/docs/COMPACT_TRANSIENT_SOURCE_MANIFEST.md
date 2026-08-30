# Compact Objects + Transient Universe — Source Manifest
*Date: 2026-08-30 | Status: Phase 1 — Read-only audit; no ingestion initiated*
*All counts retrieved 2026-08-30 unless noted*

---

## Manifest Table

| # | Dataset | Provider | URL | Access | Count | Format | Update Cadence | PCS Priority | Notes |
|---|---------|----------|-----|--------|-------|--------|----------------|-------------|-------|
| 1 | ATNF Pulsar Catalogue v2.8.1 | CSIRO ATNF | https://www.atnf.csiro.au/research/pulsar/psrcat/ | Free; bulk download or `psrcat` CLI | ~3,600 pulsars | ASCII / psrcat internal DB | Major releases (irregular) | P0 | Includes MSPs, binary pulsars; DM-based distance |
| 2 | McGill Online Magnetar Catalog | McGill University | http://www.physics.mcgill.ca/~pulsar/magnetar/main.html | Free; HTML table (scrape) | ~30 confirmed + candidates | HTML (manual) | Irregular (maintained) | P0 | AXPs and SGRs; cross-linked to ATNF for pulsars |
| 3 | BlackCAT (BH X-ray binary catalog) | Corral-Santana et al. | https://www.ice.csic.es/personal/jcorral/BlackCAT/ | Free; web tables | ~107 BH XRBs | HTML / CSV | Irregular | P0 | Confirmed + candidate; includes mass function |
| 4 | WATCHDOG BH XRB catalog | Tetarenko et al. | (publication) | Free; paper supplement | ~100 | CSV (supplement) | Static (2016 baseline) | P1 | Complements BlackCAT; outburst monitoring records |
| 5 | GWOSC GWTC (GWTC-1 through GWTC-5.0) | LIGO / Virgo / KAGRA + Caltech | https://gwosc.org/ | Fully public REST API; no key | ~391 events | JSON (API) + HEALPix FITS (sky maps) | Per observing run | P0 | See eventapi endpoint; GWTC-5.0 = latest (O4 era) |
| 6 | GWOSC Event API | GWOSC | https://gwosc.org/eventapi/json/GWTC/ | Public REST; JSON | All GWTC events | JSON | Per observing run | P0 | Fields: GPS, masses, distance, FAR, p_astro, SNR |
| 7 | GWOSC Sky Map FITS | GWOSC | https://gwosc.org/eventapi/json/GWTC/{name}/ | Public; per-event | One per event | HEALPix FITS (multiresolution) | Per event | P1 | Multiple resolutions; 50%/90% credible regions |
| 8 | IAU TNS (Transient Name Server) | Weizmann Inst. + IAU | https://www.wis-tns.org/ | Public search; REST API (key req. for bulk) | 201,175 total; 19,776 classified SNe | JSON (API) | Daily (new AT designations) | P0 | Type breakdown in audit §2.3; weekly new SN classifications |
| 9 | TNS REST API | Weizmann Inst. | https://www.wis-tns.org/api | API key required for bulk | — | JSON | Daily | P0 | Endpoint: `/get/object`, `/search`; register at wis-tns.org |
| 10 | Asiago Supernova Catalog | Padova Observatory | http://graspa.oapd.inaf.it/ | Free; ASCII table | ~1,000+ historical SNe | ASCII | Irregular | P1 | Pre-2016 historical; mixed classification quality |
| 11 | Rochester Astronomy SNe Catalog | Rochester Astronomy | http://www.rochesterastronomy.org/snimages/ | Free; web | ~600–700 (focused list) | HTML / text | Irregular | P2 | Alternative historical SN compilation |
| 12 | Green Galactic SNR Catalog | D.A. Green, Cambridge | http://www.mrao.cam.ac.uk/surveys/snrs/ | Free; ASCII table | ~300+ Galactic SNRs | ASCII table | Major releases | P1 | Angular size, type, flux, spectral index |
| 13 | Swift BAT GRB Catalog | NASA/GSFC Swift | https://swift.gsfc.nasa.gov/results/batgrbcat/ | Free; summary tables | ~1,700+ GRBs (through GRB250605) | ASCII / FITS (full) | Ongoing (active mission) | P0 | T90, fluence, redshift where known; HEASARC table: `swiftgrb` |
| 14 | Fermi GBM GRB Catalog | NASA/GSFC Fermi | https://heasarc.gsfc.nasa.gov/W3Browse/fermi/fermigbrst.html | Free; HEASARC Browse API | ~4,000+ GRBs (since 2008) | FITS / ASCII via HEASARC | Ongoing (active mission) | P0 | HEASARC table: `fermigbrst`; broader coverage than Swift |
| 15 | HEASARC Browse API | NASA/GSFC | https://heasarc.gsfc.nasa.gov/db-perl/W3Browse/ | Free; REST | Multiple tables | JSON / CSV / FITS | Maintained | P0 | Access: hmxbcat, lmxbcat, swiftgrb, fermigbrst, etc. |
| 16 | HMXB Catalog (Liu et al.) | HEASARC | https://heasarc.gsfc.nasa.gov/W3Browse/all/hmxbcat.html | Free; HEASARC API | ~300 HMXB | ASCII via HEASARC | Static (last update ~2006) | P1 | HEASARC table: `hmxbcat` |
| 17 | LMXB Catalog (Liu et al.) | HEASARC | https://heasarc.gsfc.nasa.gov/W3Browse/all/lmxbcat.html | Free; HEASARC API | ~200 LMXB | ASCII via HEASARC | Static (last update ~2007) | P1 | HEASARC table: `lmxbcat` |
| 18 | Gaia BH / Compact Object Candidates | ESA Gaia + community | https://vizier.cds.unistra.fr/ | Free; VizieR TAP | ~3–10 high-confidence | CSV via VizieR | Per Gaia DR release | P1 | Gaia BH1 / BH2 / BH3 published 2023; astrometric method |
| 19 | Open TDE Catalog | van Velzen + community | https://tde.space/ | Free; web + JSON API | ~100–200 confirmed/candidates | JSON | Irregular (maintained) | P1 | Multi-wavelength classification; host galaxy, redshift |
| 20 | TNS TDE classifications | Weizmann Inst. | https://www.wis-tns.org/ (type=TDE) | Same as TNS entry #8 | Growing (subset of TNS classified) | JSON | Regular | P1 | TDE type codes visible in TNS search |
| 21 | CHIME/FRB Catalog 1 (2021) | CHIME Collaboration | https://www.chime-frb.ca/catalog | Free; published + data release | 536 FRBs (Cat 1) | FITS / CSV | Catalog releases | P1 | CHIME/FRB 2021 ApJS; ~30 repeating sources |
| 22 | TNS FRB designations | Weizmann Inst. | https://www.wis-tns.org/ (type=FRB) | Same as TNS entry #8 | Growing | JSON | Regular | P2 | FRBs reported to TNS since 2023 reporting norm |
| 23 | FRBCAT (legacy) | Petroff et al. | http://www.frbcat.org/ | Free; web / CSV | ~700 total (legacy) | CSV | Archived (static since ~2021) | P2 | Superseded in part by CHIME catalog; kept for cross-reference |
| 24 | Catalog of Nearby Galaxies (NED / SIMBAD) | NASA/IPAC NED + CDS | https://ned.ipac.caltech.edu/ | Free; API | Context for host galaxies | JSON / VOTable | Maintained | P1 | Cross-match for GW host galaxies, SN hosts, TDE hosts |
| 25 | SIMBAD | CDS Strasbourg | https://simbad.u-strasbg.fr/simbad/ | Free; TAP / API | Full sky | VOTable / JSON | Maintained | P1 | Identifier resolution; cross-match for all object types |
| 26 | M87 EHT Black Hole Data | Event Horizon Telescope | https://eventhorizontelescope.org/ | Free; data release | 1 (M87*) | FITS image products | Static (2019 + 2022 releases) | P1 | IERS VLBI position; mass = 6.5×10⁹ M☉ ± 0.7 |
| 27 | GW170817 multi-messenger data | GWOSC + literature | https://gwosc.org/events/GW170817/ | Free | 1 event (gold standard) | JSON + HEALPix | Static | P0 | Link GW170817 ↔ GRB170817A ↔ AT2017gfo in multi-messenger graph |
| 28 | NED (host galaxy resolution) | NASA/IPAC | https://ned.ipac.caltech.edu/ | Free; REST API | Context | JSON | Maintained | P1 | Resolve host galaxy PGC/NGC/IC IDs; redshift for distance |

---

## HEASARC Table Reference

| HEASARC table | Content | Size | Query syntax |
|---------------|---------|------|-------------|
| `swiftgrb` | Swift BAT GRBs | ~1,700 rows | `table=swiftgrb&position=...` |
| `fermigbrst` | Fermi GBM GRBs | ~4,000 rows | `table=fermigbrst` |
| `hmxbcat` | High-mass X-ray binaries | ~300 rows | `table=hmxbcat` |
| `lmxbcat` | Low-mass X-ray binaries | ~200 rows | `table=lmxbcat` |
| `atnfpulsar` | ATNF pulsar mirror | ~3,600 rows | `table=atnfpulsar` |

**HEASARC Browse base URL:** `https://heasarc.gsfc.nasa.gov/db-perl/W3Browse/w3table.pl`

---

## GWOSC API Reference

```
# All GWTC events (paginated)
GET https://gwosc.org/eventapi/json/GWTC/

# Single event detail
GET https://gwosc.org/eventapi/json/event/{event_name}/

# GWTC-5.0 only
GET https://gwosc.org/eventapi/json/GWTC-5.0/

# Fields per event:
# GPS, catalog.shortName, commonName,
# mass_1_source, mass_2_source, chirp_mass,
# total_mass_source, final_mass_source,
# luminosity_distance, redshift,
# network_matched_filter_snr, far, p_astro,
# p_BBH, p_BNS, p_NSBH, p_Terrestrial,
# sky_map_skyarea_50, sky_map_skyarea_90,
# links.jsonld, links.skymap_fits
```

---

## TNS API Reference

```
# Base URL
https://www.wis-tns.org/api

# Search endpoint
POST /search
Content-Type: application/x-www-form-urlencoded
Body: api_key=<key>&data=<json>

# JSON search parameters include:
# name, ra, dec, radius, redshift_min/max,
# type[], reporter, discovery_date_start/end,
# classified_sn (bool)

# Object detail
POST /get/object
Body: api_key=<key>&data={"objname":"<AT_or_SN_name>"}

# Rate limit: 50 requests/day (public); higher with key
# Registration: https://www.wis-tns.org/user/register
```

---

## ATNF psrcat Access

```bash
# Command-line tool (recommended for bulk)
psrcat -db_file psrcat.db -c "JNAME RAJ DECJ P0 P1 DM RM DIST BINARY" \
  -nohead -o short > pulsars.txt

# Web form
https://www.atnf.csiro.au/research/pulsar/psrcat/proc_form.php

# Direct download
https://www.atnf.csiro.au/research/pulsar/psrcat/download.html
# → psrcat_v2.8.1.tar.gz (~5 MB)
```

---

## Storage Estimate by Priority

| Priority | Datasets | Metadata Size | FITS/Images |
|----------|---------|---------------|-------------|
| P0 | GW events JSON + ATNF + Swift + Fermi + BlackCAT + TNS (classified) + GW170817 multi-messenger | ~70–90 MB | Optional: GW sky maps ~400 MB |
| P1 | Magnetars + HMXB/LMXB + Green SNR + TDE + Gaia BH + Asiago SN + CHIME FRB | ~20–30 MB | — |
| P2 | FRBCAT + Rochester SNe + WATCHDOG + full TNS raw | ~10–15 MB | — |
| **Total metadata, all priorities** | | **~100–135 MB** | + ~400 MB GW sky maps if bundled |

**Entire catalog metadata (without GW sky maps) fits in Git repo — no object storage required for P0/P1.**

GW sky maps are 1 FITS per event (~1 MB each × 391 events ≈ 400 MB). Recommend: load on-demand from GWOSC when an event is selected in the UI; do not pre-bundle all sky maps.

---

## Data Quality Flags (Mandatory in Implementation)

Every compact-object record must carry:

| Field | Values |
|-------|--------|
| `confirmationStatus` | `CONFIRMED` / `CANDIDATE` / `REPORTED` |
| `massMethod` | `DYNAMICAL` / `REVERBERATION` / `SCALING_RELATION` / `GRAVITATIONAL_WAVE` / `INFERRED` |
| `positionPrecision` | `SUBARCSEC` / `ARCSEC` / `ARCMIN` / `DEGREE` / `SKYPDF` (for GW events) |
| `discoveryStatus` | `SPECTROSCOPIC_CLASSIFICATION` / `PHOTOMETRIC_CANDIDATE` / `SERENDIPITOUS` |
| `sourceType` | One of: `BLACK_HOLE` / `NEUTRON_STAR` / `PULSAR` / `MAGNETAR` / `SUPERNOVA` / `SNR` / `XRB` / `GRB` / `TDE` / `FRB` / `GW_EVENT` |
| `provenance` | Source catalog + version + retrieval date |
| `lastUpdated` | ISO-8601 UTC |

---

## Known Access Constraints

| Source | Constraint |
|--------|-----------|
| TNS | API key required for bulk access; public search available for individual objects |
| BlackCAT | No formal API; HTML table parsing required |
| WATCHDOG | Data in paper supplemental; no live API |
| McGill Magnetar | HTML table; no API |
| CHIME/FRB | Catalog 1 published; real-time data requires CHIME collaboration access |
| GWOSC | Fully public; no key required |
| HEASARC | Public; no key required; rate limiting on rapid bulk queries |
| Swift/Fermi | Public archives; no key required |
| Asiago SN | Web/ASCII; no formal API |
| Green SNR | ASCII text download; no API |

---

## Phase-1 Stop Gate

**⛔ STOP: Human approval required before any catalog download begins.**

Documents delivered:
- [x] `COMPACT_TRANSIENT_DATA_AUDIT.md`
- [x] `COMPACT_TRANSIENT_SOURCE_MANIFEST.md`

Questions for Alvin before proceeding:

1. **Start priority:** Which object class to implement first? (Recommended: GW events — clean API, bounded scope, highest public interest)
2. **TNS API key:** PCS needs its own key for bulk SN metadata. Shall I document registration steps?
3. **GW sky maps:** Bundle in repo (400 MB) or on-demand from GWOSC?
4. **Time-domain architecture:** Build event timeline UI first, or start with static Milky Way layer (pulsars/XRBs) first?
5. **BH candidate classification:** Match BlackCAT's own confirmed/candidate split, or apply stricter PCS criteria?

---

*Do NOT push, deploy, or freeze any data until Alvin approves.*  
*See COMPACT_TRANSIENT_DATA_AUDIT.md for full implementation gap analysis and priority recommendations.*
