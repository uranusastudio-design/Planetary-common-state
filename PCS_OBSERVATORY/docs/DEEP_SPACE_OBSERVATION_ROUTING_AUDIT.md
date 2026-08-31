# Deep Space Observation-Source Routing Audit

**Audit date:** 2026-08-31
**Scope:** observation sources across the ten authoritative Deep Space physical scales
**State:** ready for human scientific review; not frozen

## 1. Core decision

Missions, telescopes, surveys, and catalogs answer **HOW WAS IT OBSERVED?** They do not extend the physical-scale hierarchy.

`Planck Observation` and `Roman Observation` are observation-source families. Neither is a scale ID in `deep-space-routing.js`.

## 2. Observation-source routing matrix

| Source | MW | GC | MAG | LG | NG | VIR | LAN | LCW | CW | OU | Current PCS state |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Gaia | PRIMARY | SUPPORTED | CONTEXT | CONTEXT | — | — | — | — | — | — | AVAILABLE in Nearby/MW; broader routing is contextual |
| Planck | — | — | — | — | — | — | — | — | CONTEXT | PRIMARY | PARTIAL |
| Roman | FUTURE | FUTURE | FUTURE | FUTURE | FUTURE | — | — | FUTURE | FUTURE | FUTURE | AWAITING PUBLIC SCIENCE OBSERVATION |
| Kepler | PRIMARY | CONTEXT | — | — | — | — | — | — | — | — | AVAILABLE in Milky Way |
| ATNF | PRIMARY | SUPPORTED | SUPPORTED | CONTEXT | — | — | — | — | — | CONTEXT | AVAILABLE catalog snapshot |
| HEASARC | PRIMARY | CONTEXT | SUPPORTED | SUPPORTED | CONTEXT | CONTEXT | — | — | SUPPORTED | SUPPORTED | AVAILABLE catalog snapshots |
| SIMBAD | SUPPORTED | SUPPORTED | SUPPORTED | SUPPORTED | SUPPORTED | SUPPORTED | CONTEXT | CONTEXT | CONTEXT | CONTEXT | AVAILABLE snapshot; not complete universe coverage |
| Swift | — | — | — | CONTEXT | SUPPORTED | SUPPORTED | SUPPORTED | SUPPORTED | PRIMARY | PRIMARY | AVAILABLE GRB snapshot |
| Fermi | — | — | — | CONTEXT | SUPPORTED | SUPPORTED | SUPPORTED | SUPPORTED | PRIMARY | PRIMARY | AVAILABLE GRB snapshot |
| CHIME | — | — | CONTEXT | CONTEXT | SUPPORTED | SUPPORTED | SUPPORTED | PRIMARY | PRIMARY | PRIMARY | AVAILABLE FRB snapshot |
| GWOSC | — | — | CONTEXT | SUPPORTED | SUPPORTED | SUPPORTED | SUPPORTED | PRIMARY | PRIMARY | PRIMARY | PARTIAL: metadata present, sky-map renderer absent |

`FUTURE` means scientifically relevant future attachment, not current observed data.

## 3. PLANCK audit

### 3.1 Semantic routing

- **Physical association:** Observable Universe angular sky.
- **Cosmic Web use:** contextual products only, such as lensing/SZ context when a validated layer exists.
- **Prohibited claim:** Planck directly mapped the PCS galaxy Cosmic Web in 3D.
- **Prohibited hierarchy:** `Observable Universe → Planck → CMB` as progressively larger physical scales.

### 3.2 Product-family audit

| Family | Scientific source exists | Normalized PCS data | Renderer | Scale routing | Visible result | Status |
|---|---|---|---|---|---|---|
| Frequency Maps, 30–857 GHz | YES | YES, nine PR3-derived numerical Nside-64 layers | YES | OU primary | YES | PASS with bounded LOD |
| CMB component-separated maps: SMICA/Commander/NILC/SEVEM | YES | Manifest/pipeline definitions exist; deployed numerical layers absent | Candidate renderer exists but files 404 | OU primary | NO numerical pixel result | PARTIAL / NOT DEPLOYED |
| Foreground Components | YES upstream | NO deployed PCS component layer | NO | OU; CW context only when relevant | NO | MISSING |
| Lensing | YES upstream | NO deployed PCS layer identified in current audit | NO | CW context / OU | NO | MISSING |
| SZ | YES upstream | NO deployed PCS layer identified in current audit | NO | CW context / OU | NO | MISSING |
| TT/TE/EE spectra | YES | YES | YES, plot | OU | YES | PASS |
| base-ΛCDM parameters | YES, inferred from likelihood chains | YES | YES, text rows | OU | YES | PASS as INFERRED, not direct observation |

Evidence paths:

- `PCS_OBSERVATORY/planck-observation.js`
- `PCS_OBSERVATORY/planck-cosmology.js`
- `PCS_OBSERVATORY/assets/deep-space/planck/product-manifest.json`
- `PCS_OBSERVATORY/assets/deep-space/planck/derived/frequency-registry.json`
- `PCS_OBSERVATORY/assets/deep-space/planck/derived/cosmology/tt.json`
- `PCS_OBSERVATORY/docs/PLANCK_HEALPIX_PIPELINE.md`
- `PCS_OBSERVATORY/docs/PLANCK_SCIENTIFIC_FIDELITY.md`

### 3.3 Synthetic separation

`assets/deep-space/phase-4f/cmb-map.json` remains a deterministic `SYNTHETIC / REPRESENTATIVE` CMB realization. It is not silently promoted to a Planck observed or component-separated map. The new routing contract does not alter that dataset.

### 3.4 Current red-box interpretation

The two absent Planck product areas are **not evidence that no external Planck data exists**. Authoritative Planck CMB component-separated and foreground-related products exist upstream. The current gap is inside PCS: normalized numerical layers and a validated human-visible renderer are not deployed for those two product areas. Their correct current state is `SOURCE EXISTS / PCS DATA-RENDER PATH MISSING`, not `NO SCIENTIFIC DATA`.

## 4. ROMAN audit

### 4.1 Semantic routing

Roman is a multi-scale observation source, not a scale. Its future routing may include:

- Milky Way / Galactic Bulge: microlensing, stars, astrometry, exoplanet candidates.
- Magellanic, Local Group, Nearby Galaxies: only where future real coverage exists.
- Local Cosmic Web: nearby hosts where supported.
- Cosmic Web: galaxy survey, weak lensing, supernova cosmology, LSS context.
- Observable Universe: high-redshift populations and statistical cosmology.

### 4.2 Current product states

| State | Current evidence | PCS availability |
|---|---|---|
| SIMULATION | Roman Research Nexus simulation resources | NOT OBSERVED |
| GROUND TEST | WFI triplet / ground-test provenance | NOT OBSERVED |
| COMMISSIONING | Mission status foundation | Mission state only |
| SCIENCE OBSERVATION | No indexed public flight-science product in current PCS audit | AWAITING PUBLIC SCIENCE OBSERVATION |

Evidence paths:

- `PCS_OBSERVATORY/roman-observation.js`
- `PCS_OBSERVATORY/docs/ROMAN_DATA_AUDIT.md`
- `PCS_OBSERVATORY/docs/ROMAN_ARCHITECTURE.md`

Roman controls remain disabled when the state is `AWAITING_PUBLIC_SCIENCE_OBSERVATION`. No simulation or ground test is labeled as sky observation.

### 4.3 Weak-lensing fidelity contract

When authoritative future Roman data becomes available:

- calibrated galaxy shapes/shear: `OBSERVATION / CALIBRATED MEASUREMENT`;
- mass map: `RECONSTRUCTED`;
- cosmological parameter: `INFERRED`.

No current PCS output may describe weak lensing as a direct dark-matter image.

## 5. GAIA audit

- **Implemented:** Nearby Stars and Milky Way catalog/astrometry layers.
- **Observed fields:** catalog positions, parallax, proper motion, radial velocity where supplied.
- **Derived fields:** transformed Cartesian position and propagated display position.
- **Current limitation:** the general observation routing contract lists scientifically relevant scales, but current visible Gaia runtime is primarily Nearby/Milky Way. It must not imply uniform coverage at every listed scale.
- **Evidence:** `nearby-stars.js`, `milky-way-layer.js`, `assets/deep-space/milky-way-scientific-scale/`.
- **Status:** `PASS` in implemented runtime; `PARTIAL` for wider scale routing.

## 6. KEPLER audit

- **Association:** Milky Way; Kepler field and targets remain a survey subset, not a physical scale.
- **Implemented:** K1 quarter timeline, KOI/TCE cards, target and host controls in Milky Way.
- **Evidence:** `milky-way-kepler.js`, `kepler-object-card.js`, `assets/deep-space/milky-way-scientific-scale/`.
- **Status:** `PASS` for current deployed Milky Way integration.

## 7. Compact/transient observation sources

| Source | Data | Current visible architecture | Missing capability |
|---|---|---|---|
| ATNF | 4,393 pulsar records | scale-aware source + object filters; Search/Card | spatial renderer, independent neutron-star catalog, complete magnetar source |
| HEASARC | 301 XRB; Swift/Fermi tables | scale-aware source + object filters; Search/Card | spatial/localization renderers, live refresh |
| SIMBAD | 21,596 SNe | scale-aware source + object filters; Search/Card | host relationship normalization, timeline, renderer |
| Swift | 872 GRBs | Search/Card; arcminute precision preserved | localization region renderer |
| Fermi | 4,365 GRBs | Search/Card; degree precision preserved | localization region renderer |
| CHIME | 600 FRBs | Search/Card; DM-derived range labeled | host/localization hierarchy renderer |
| GWOSC | 391 events | Search/Card; point rendering prohibited | HEALPix probability, credible contours, distance posterior |

## 8. UI and runtime audit

| Requirement | Result |
|---|---|
| Physical Scale control remains authoritative | PASS |
| Object/Event and Observation controls remain separate | PASS |
| Planck/Roman absent from scale IDs | PASS |
| Scale-aware relevant observation list | PASS |
| Roman unavailable science not mislabeled | PASS |
| Existing one Cesium Viewer reused | PASS: Chrome acceptance, 1 across 30 transitions |
| Existing one Cesium canvas reused | PASS: Chrome acceptance, 1 across 30 transitions |
| Observation controls trigger all renderers | PARTIAL; many renderers explicitly absent |
| Responsive panel does not replace scale navigation | PASS: 1920×1080, 1440×900, 390×844; no horizontal overflow |

Browser evidence:

- `PCS_OBSERVATORY/deep-space-routing.acceptance.mjs`
- `/Users/alvin/.openclaw/workspace/artifacts/deep-space-three-axis-2026-08-31/acceptance-report.json`
- `/Users/alvin/.openclaw/workspace/artifacts/deep-space-three-axis-2026-08-31/desktop-1920.png`
- `/Users/alvin/.openclaw/workspace/artifacts/deep-space-three-axis-2026-08-31/laptop-1440.png`
- `/Users/alvin/.openclaw/workspace/artifacts/deep-space-three-axis-2026-08-31/mobile-390.png`

## 9. Conclusion

Observation-source routing is structurally separated from physical scale and object/event class. Planck and Roman are correctly represented as dataset/mission families. The architecture is ready for human scientific review and remains `NOT FROZEN`. Missing renderers and datasets remain explicit and are not converted into fabricated availability.
