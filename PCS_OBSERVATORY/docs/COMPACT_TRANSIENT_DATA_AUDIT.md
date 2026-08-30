# Compact Objects + Transient Universe — PCS Data Audit
*Date: 2026-08-30 | Status: Phase 1 Read-Only Audit*
*Branch: main | Auditor: direct code inspection + authoritative source web retrieval*

---

## 1. Current PCS Implementation

### 1.1 Compact Object Data Exists in PCS

**Only one compact-object reference exists in the current codebase:**

`PCS_OBSERVATORY/assets/deep-space/milky-way-scientific-scale/source-contract.json`

```json
"sagittariusAStar": {
  "id": "milky-way:sgr-a-star",
  "canonicalName": "Sagittarius A*",
  "objectType": "supermassive black hole / compact radio source",
  "raDeg": 266.4168035958333,
  "decDeg": -29.007845166666666,
  "distanceKpc": 8.178,
  "massSolar": 4297000,
  "massUncertaintySolar": 40000,
  ...
}
```

This is the **galactocentric distance anchor** for the Milky Way model. Sgr A* renders as a static labeled point in the Milky Way scale. There is no dedicated Object Card for it as a black hole.

### 1.2 What Does NOT Exist in PCS

| Object Class | Status |
|---|---|
| Stellar-mass black holes | ❌ Not present |
| Supermassive black holes (non-Sgr A*) | ❌ Not present |
| Neutron stars | ❌ Not present |
| Pulsars | ❌ Not present |
| Millisecond pulsars | ❌ Not present |
| Magnetars | ❌ Not present |
| HMXB / LMXB | ❌ Not present |
| Supernovae (modern TNS) | ❌ Not present |
| Historical supernovae | ❌ Not present |
| Supernova remnants | ❌ Not present |
| Gamma-ray bursts | ❌ Not present |
| Tidal disruption events | ❌ Not present |
| Fast radio bursts | ❌ Not present |
| Gravitational-wave events | ❌ Not present |
| Time-domain event architecture | ❌ Not present |
| Multi-messenger relationship layer | ❌ Not present |
| Compact object Search support | ❌ Not present |
| Event timeline UI | ❌ Not present |

### 1.3 Why This Is Greenfield

This is a complete greenfield implementation. No existing data, no existing object cards, no existing search hooks, no existing layer toggles for any of these object classes. The only related piece is Sgr A* as a spatial anchor.

---

## 2. Object Class Inventory + Official Counts

### 2.1 Black Holes — Stellar Mass

**Primary sources:** BlackCAT, WATCHDOG, HEASARC XTE, Gaia BH catalogs

| Catalog | Type | Est. Count | Access |
|---------|------|------------|--------|
| BlackCAT | Confirmed + candidate BH XRBs | ~107 | Web/CSV |
| WATCHDOG | BH X-ray binary monitor | ~100 | CSV |
| Gaia BH (Gaia Collaboration) | Astrometric BH candidates | ~3 high-confidence | Published |
| HEASARC XTE/RXTE | X-ray transient catalog | hundreds | HEASARC API |

Key fields: source name, aliases, RA/Dec, distance (often poorly constrained), companion type, orbital period, BH mass, inclination, mass function, X-ray state, confirmed/candidate status.

**Critical scientific note:** Most stellar-mass BH masses are measured indirectly via dynamical mass functions + inclination constraints. Many listed "black holes" are candidates without confirmed dynamical BH mass. Must not classify all as CONFIRMED BLACK HOLE.

### 2.2 Supermassive Black Holes

| Object | Method | Mass (M☉) | Source |
|--------|--------|-----------|--------|
| Sgr A* (already in PCS) | Stellar dynamics | 4.297 × 10⁶ | GRAVITY 2019 |
| M87* | EHT 2019 + stellar dynamics | 6.5 × 10⁹ | EHT 2019 |
| M31 (Andromeda SMBH) | Stellar dynamics | 1–2 × 10⁸ | Bender et al. |
| NGC 4649, NGC 1332, etc. | Gas/stellar dynamics | varies | Various |

AGN/QSO black-hole mass catalogs (reverberation mapping): thousands of measurements, systematically different fidelity from dynamical masses. Must separate dynamical measurement from reverberation/scaling-relation estimate.

### 2.3 Supernovae — Modern (TNS, 2016–present)

**Source:** IAU Transient Name Server — https://www.wis-tns.org/

*Retrieved 2026-08-30:*

| Metric | Value |
|--------|-------|
| All transients (public, since Jan 2016) | 201,175 |
| Classified supernovae (public) | **19,776** |
| Total spectra | 23,418 |

**Classified SN breakdown (major types):**

| Type | Count |
|------|-------|
| SN Ia | 12,842 (65%) |
| SN II | 3,109 (16%) |
| SN IIn | 573 (3%) |
| SN Ia-91T-like | 496 (3%) |
| SN Ic | 432 (2%) |
| SN Ib | 347 (2%) |
| SN IIP | 323 (2%) |
| SN IIb | 311 (2%) |
| SLSN-I | 229 (1%) |
| SN Ic-BL | 190 (1%) |
| …others | ~920 |

**Top discovery sources:** ZTF (32%), ATLAS (27%), Pan-STARRS (5%), ASAS-SN (4%), GOTO (4%)

TNS provides public REST API (key required for bulk; public search available). AT → spectroscopic classification → official SN designation pipeline is explicit.

### 2.4 Supernovae — Historical (pre-2016)

**Source:** Asiago Supernova Catalog, Rochester Astronomy SNe Catalog, IAUC archives, individual papers

Notable events: SN 1987A (LMC), SN 1006, SN 1054 (Crab), SN 185, Tycho 1572, Kepler 1604, Cassiopeia A (~1680).

Historical catalog: ~1,000+ named historical SNe going back to the ancient record. Coordinates, host, type, distance vary in quality. Many historical events lack spectroscopic classification.

### 2.5 Supernova Remnants

**Source:** Dave Green's Catalogue of Galactic Supernova Remnants — http://www.mrao.cam.ac.uk/surveys/snrs/

- ~300+ known Galactic SNRs (as of 2022 edition)
- Fields: name, RA/Dec, angular size, type (shell/filled/composite), flux, spectral index, distance estimate
- Machine-readable version available (ASCII table)

Must keep SN EVENT separate from SNR. Cross-links only where historically supported (e.g., SN 1054 ↔ Crab Nebula / PSR B0531+21).

### 2.6 Neutron Stars / Pulsars

**Source:** ATNF Pulsar Catalogue — https://www.atnf.csiro.au/research/pulsar/psrcat/
- Version: 2.8.1
- Estimated count: **~3,600+ pulsars** (includes recycled MSPs, binary pulsars, millisecond pulsars)

Key fields: PSR name (B and J), RA, Dec, period (P0), period derivative (P1), dispersion measure (DM), rotation measure (RM), distance (NE2001/YMW16 DM-derived), characteristic age, derived B-field, spin-down luminosity, binary parameters.

Clearly derived vs measured:
- **Measured:** period, DM, RM, timing position
- **Derived:** characteristic age (P/2Ṗ), surface B-field (from P and Ṗ), spin-down power — must be labeled DERIVED

Machine access: `psrcat` command-line tool, web form, downloadable catalog (`psrcat_v2.8.1.tar.gz`).

### 2.7 Magnetars

**Source:** McGill Online Magnetar Catalog — http://www.physics.mcgill.ca/~pulsar/magnetar/main.html

- ~30 confirmed magnetars + candidates (AXPs and SGRs)
- Separate from regular pulsars: high B-field, burst/outburst history, X-ray luminosity exceeds spin-down power
- Fields: name, type (AXP/SGR), period, burst dates, X-ray luminosity, distance, SNR association

Must NOT auto-classify all high-B pulsars as magnetars.

### 2.8 X-ray Binaries (HMXB / LMXB)

**Source:** HEASARC — Liu, van Paradijs & van den Heuvel catalogs (updated versions)

| Type | Est. Known Count | Compact Object |
|------|-----------------|----------------|
| HMXB | ~300 | Neutron star, BH, unknown |
| LMXB | ~200 | Neutron star, BH, unknown |

Fields: source name, RA/Dec, optical counterpart, compact object type (where known), orbital period, distance, references.

HEASARC tables: `hmxbcat`, `lmxbcat` — accessible via HEASARC Browse API.

### 2.9 Gamma-Ray Bursts

**Source 1:** Swift/BAT GRB Catalog — https://swift.gsfc.nasa.gov/results/batgrbcat/
- Swift operating since 2004; most recent entry as of audit: GRB250605
- Estimated total: **~1,700+ GRBs** (BAT detections through mid-2025)
- Fields: trigger ID, T90, fluence, peak flux, spectrum type, redshift where known, optical afterglow, host
- Machine-readable summary tables at site; HEASARC `swiftgrb` table

**Source 2:** Fermi/GBM GRB Catalog — https://heasarc.gsfc.nasa.gov/W3Browse/fermi/fermigbrst.html
- Estimated total: **~4,000+ GRBs** (since 2008)
- Broader sky coverage than Swift; fewer with afterglow/redshift
- Machine-readable: HEASARC `fermigbrst` table

GRB localization: typically error boxes of arcminutes to degrees. Do NOT place single fake point; preserve localization uncertainty.

### 2.10 Tidal Disruption Events

**Source:** Open TDE Catalog (Hammerstein et al.; van Velzen compilation), TNS TDE classifications
- Known confirmed/candidate TDEs: **~100–200** (as of 2025, rapidly growing with ZTF/LSST era)
- Fields: name, host galaxy, redshift, discovery survey, classification, light curve, spectroscopy, multi-wavelength
- Many TDE classifications come from TNS

Confirmed TDE requires multi-wavelength confirmation + host galaxy AGN check. Do not assume nuclear transient = TDE.

### 2.11 Fast Radio Bursts

**Source:** CHIME/FRB catalog (CHIME/FRB Collaboration), TNS, FRBCAT

| Metric | Est. Count | Source |
|--------|------------|--------|
| CHIME/FRB Catalog 1 (2021) | 536 FRBs | CHIME/FRB 2021 |
| Total known FRBs (2025) | ~700–800 | CHIME + TNS + other |
| Known repeaters | ~30+ | |

Fields: FRB name, UTC, DM (dispersion measure), RM (rotation measure, where available), fluence, width, frequency, repeater status, localization, host galaxy (few precisely localized), redshift (few).

Key complication: FRB host localization requires sub-arcsecond interferometric follow-up — most FRBs have only large (~arcminute) error boxes.

### 2.12 Gravitational-Wave Events

**Source:** GWOSC / LIGO-Virgo-KAGRA Gravitational-Wave Transient Catalogs
- GWTC-1 (O1+O2): 11 events
- GWTC-2 (O3a): +39 events
- GWTC-2.1: +8 events
- GWTC-3 (O3b): +35 events
- GWTC-4.0 (O4a): preliminary releases
- GWTC-5.0 (O4b): **most recent catalog** — events through 2025

*Retrieved 2026-08-30 from GWOSC API (`/eventapi/json/GWTC/`):*
- **Total GW events across all GWTC releases: ~391**

Event types: BBH (dominant), BNS (rare: GW170817, GW190425), NSBH (e.g., GW200105, GW200115), MassGap/uncertain.

Fields: event name, GPS time, observing run, source classification, component masses (posterior), chirp mass, final mass, luminosity distance, redshift, network SNR, FAR, p_astro, spin parameters, sky localization (HEALPix FITS).

**Sky map**: HEALPix probability maps available for all catalog events. 50% / 90% credible region sizes vary from <10 deg² (well-localized) to thousands of deg² (GWTC-1 events). Must never render as a single point.

---

## 3. Data Counts Summary

| Class | Count | Confidence | Primary Source |
|-------|-------|------------|----------------|
| Confirmed stellar-mass BHs | ~25 | Measured | BlackCAT/WATCHDOG |
| BH candidates (X-ray/astrometric) | ~80 | Candidate | BlackCAT/WATCHDOG/Gaia |
| SMBH (Sgr A*, already in PCS) | 1 | Measured | source-contract.json |
| SMBH (other dynamical) | ~50–100 | Measured/Inferred | SIMBAD/NED + literature |
| Pulsars | ~3,600 | Observed | ATNF v2.8.1 |
| Magnetars | ~30 | Confirmed/Candidate | McGill Magnetar Catalog |
| HMXB | ~300 | Catalog | HEASARC hmxbcat |
| LMXB | ~200 | Catalog | HEASARC lmxbcat |
| Supernovae (TNS 2016+, classified) | 19,776 | Spectroscopic | IAU TNS |
| Supernovae (historical, pre-2016) | ~1,000 | Variable | Asiago/Rochester |
| Supernova remnants (Galactic) | ~300+ | Catalog | Green SNR catalog |
| Swift BAT GRBs | ~1,700 | Detected | Swift BAT catalog |
| Fermi GBM GRBs | ~4,000 | Detected | Fermi GBM catalog |
| Tidal disruption events | ~100–200 | Confirmed/Candidate | Open TDE / TNS |
| Fast radio bursts | ~700–800 | Detected | CHIME/FRB + TNS |
| Gravitational-wave events | ~391 | GWTC-5.0 | GWOSC API |

---

## 4. Multi-Messenger Relationships (Confirmed)

| Event | Connections | Status |
|-------|------------|--------|
| GW170817 | GW170817 (LIGO BNS) ↔ GRB170817A (short GRB) ↔ AT2017gfo (kilonova) ↔ host NGC 4993 | Gold standard multi-messenger event |
| GRB170817A | Short GRB co-detected with GW170817 | Offset-jet viewing angle |
| SN 1987A | Historical SN ↔ PSR 1987A (unconfirmed central compact object) | Tentative |
| SN 1054 | Historical SN 1054 ↔ Crab Nebula (SNR) ↔ PSR B0531+21 (Crab Pulsar) | Well established |
| Cassiopeia A | SNR Cas A ↔ neutron star central compact object | Confirmed |
| Cygnus X-1 | LMXB ↔ confirmed BH (19 M☉) ↔ optical companion HDE 226868 | Well established |
| V404 Cygni | XRB ↔ confirmed BH (9.0 M☉) | Well established |
| GW150914 | First GW detection; BBH; no EM counterpart | |

---

## 5. Implementation Priority

### P0 — Implement First

1. **GWOSC GWTC GW events (~391)** — clean JSON API, stable catalog, immediate PCS impact
   - Fields: all per event above
   - Sky maps: HEALPix FITS → render credible regions, not points
   - Implementation: fetch GWOSC API → bundle JSON + sky map references
   - Object Card: masses, distance, SNR, FAR, p_astro, classification

2. **ATNF Pulsar Catalog (~3,600)** — well-maintained, bulk download available
   - Bundle metadata-only (no raw timing files)
   - Object Card: period, DM, distance, binary status, type
   - Integration: Milky Way scale at appropriate distances

3. **Swift BAT + Fermi GBM GRBs (~5,700 combined)** — HEASARC tables
   - Bundle metadata (T90, fluence, localization, redshift where available)
   - Must render localization error boxes, not points
   - Timeline architecture needed (GRBs are time-domain events)

4. **Stellar-mass BH catalog (~107 from BlackCAT)** — small catalog, high scientific impact
   - Confirmed vs candidate distinction mandatory
   - Object Card: mass, distance, companion, method

5. **Sgr A* Object Card upgrade** — already in source-contract, needs proper scientific card

### P1 — Second Phase

6. **TNS supernovae (modern, ~19,776 classified)** — largest dataset, needs time-domain architecture
   - Incremental update pipeline needed (TNS is live)
   - Type preservation mandatory
   - Historical SN integration (separate pipeline)

7. **McGill Magnetars (~30)** — small, important; separate from pulsar layer

8. **HMXB/LMXB from HEASARC (~500)** — extend BH catalog architecture

9. **TDE catalog (~100–200)** — TNS-based + Open TDE catalog

10. **Green SNR catalog (~300)** — Galactic Milky Way integration; link to pulsars/SNe

### P2 — Third Phase

11. **FRB catalog (~700+)** — CHIME/FRB API; host localization challenges
12. **SMBH dynamical masses beyond Sgr A*** — literature + NED/SIMBAD
13. **GW sky map rendering** — HEALPix integration
14. **Multi-messenger relationship graph** — link GW170817 ↔ GRB170817A ↔ AT2017gfo

---

## 6. Architecture Recommendations

### 6.1 Time-Domain Architecture (mandatory for transients)

Supernovae, GRBs, GW events, TDEs, and FRBs are EVENTS, not static objects. The current PCS Deep Space architecture has no time-domain event layer. Required additions:

- `CompactEventTimeline` — filter by class, time range (24h / 7d / 30d / 1y / historical)
- Static position layer (pulsars, XRBs, SNRs, confirmed BHs) vs transient event layer
- Events must store: position, discovery time, event time, end time or light curve duration

### 6.2 Sky Localization Strategy

| Product | Position Precision | Strategy |
|---------|-------------------|----------|
| Pulsars | Sub-arcsecond | Single point |
| XRBs | Arcsecond | Single point |
| GW events | ~10–thousands deg² | HEALPix credible regions |
| GRBs | Arcmin–degrees | Error circle |
| FRBs | Arcmin–degrees (most) | Error circle; sub-arcsecond for localized ones |
| TNS SNe | Arcsecond (modern) | Point; host galaxy link |
| TDEs | Arcsecond | Point (nuclear transient) |

### 6.3 Scale Placement

| Scale level | Objects |
|-------------|---------|
| Milky Way (Level 8) | Galactic BHs, pulsars, magnetars, XRBs, Galactic SNRs, Sgr A* |
| Nearby galaxies (Level 10–12) | SN 1987A (LMC), M87*, historical extragalactic SNe, TDEs, GRBs with host |
| Cosmic (Level 13–14) | Distant SNe Ia, GRBs, GW events, FRBs |

### 6.4 Update Pipeline

TNS and GWOSC are live databases. Architecture must support:

```
SOURCE (TNS API / GWOSC API / HEASARC)
→ FETCH (periodic or on-demand)
→ RAW SNAPSHOT (JSON)
→ NORMALIZE (PCS canonical format)
→ CROSS-MATCH (SIMBAD / Gaia / host galaxy)
→ VALIDATE (type, position, provenance)
→ DIFF (detect new events since last sync)
→ HUMAN REVIEW (for major catalog updates)
→ PROMOTE to bundle
→ RUNTIME
```

GWOSC: events are added per observing run; not daily updates.  
TNS: new transients daily; SNe: new classifications weekly.  
ATNF: periodic major releases (not daily).

### 6.5 Canonical Object IDs

```
pcs-compact:<type>:<id>   — static objects (BH, NS, pulsar, XRB)
pcs-transient:<type>:<id> — time-domain events (SN, GRB, GW, TDE, FRB)
```

Aliases: PSR name, GW name, GRB name, TNS designation, SIMBAD, HEASARC source

### 6.6 Storage Estimates (Catalog Metadata Only)

| Dataset | Est. Size |
|---------|-----------|
| GW events JSON (391 events) | ~2–5 MB |
| GW sky maps (HEALPix, 391 × ~1 MB each) | ~400 MB |
| ATNF pulsar catalog | ~10 MB |
| Swift BAT GRB metadata | ~5 MB |
| Fermi GBM GRB metadata | ~10 MB |
| BlackCAT BH catalog | <1 MB |
| TNS classified SNe metadata | ~50 MB |
| Historical SN catalog | ~5 MB |
| Green SNR catalog | ~1 MB |
| HMXB/LMXB HEASARC | ~2 MB |
| McGill Magnetar catalog | <1 MB |
| TDE catalog | ~2 MB |
| FRB catalog (CHIME + TNS) | ~5 MB |
| **Total metadata (no sky maps)** | **~90–100 MB** |
| **Total with GW sky maps** | **~500 MB** |

**All catalog metadata fits in Git (no object storage required for Phase P0/P1).**
GW HEALPix sky maps should go to object storage or be loaded on-demand.

---

## 7. Known Constraints

- **TNS API key required** for bulk download; public web access available for individual objects; bulk structured access requires registration
- **GWOSC** is fully public REST API; no key required; sky maps are HEALPix FITS at multiple resolutions
- **ATNF psrcat** command-line tool or web download; license: free for scientific use
- **BlackCAT** is web-scraped or manually maintained — not a formal machine-readable API; parsing required
- **HEASARC** Browse API (`https://heasarc.gsfc.nasa.gov/db-perl/W3Browse/`) provides machine-readable table access
- **Localization**: most objects in this domain have spatially uncertain positions (GW, GRB, FRB) — single-point rendering would be scientifically wrong for these
- **Candidate vs confirmed**: most stellar-mass BHs are candidates; TNS transients are not all confirmed SNe; GW MassGap events have uncertain source classification — must never flatten to confirmed status
- **Time convention**: GPS time (GW), MJD (GRBs), UTC (TNS, FRBs) — store source convention + ISO-8601 UTC separately
- **No raw observational data download recommended**: FITS event files, X-ray light curves, spectra are large (GB–TB scale); use metadata-only for PCS catalog layers

---

*Phase-1 stop condition: COMPACT_TRANSIENT_DATA_AUDIT.md and COMPACT_TRANSIENT_SOURCE_MANIFEST.md complete.*  
*Do not begin ingestion without Alvin's explicit approval of architecture and priority.*
