# Deep Space Classification and Routing Audit

**Audit date:** 2026-08-31
**Scope:** PCS Observatory Deep Space — physical scale / object-event architecture
**Status vocabulary:** `PASS` / `PARTIAL` / `MISSING`
**Scientific state:** ready for human scientific review; not frozen

## 1. Governing separation

PCS now represents three independent questions:

1. `WHERE_IS_IT` — physical scale.
2. `WHAT_IS_IT` — object, system, event, or phenomenon class.
3. `HOW_WAS_IT_OBSERVED` — mission, telescope, survey, or catalog source.

The routing contract is implemented in:

- `PCS_OBSERVATORY/deep-space-routing.js`
- `PCS_OBSERVATORY/deep-space.js`
- `PCS_OBSERVATORY/unified-object-card.js`

Neither `Planck Observation` nor `Roman Observation` appears in the physical scale sequence. No stable scale ID was renumbered.

## 2. Authoritative physical-scale order

| Order | Stable conceptual ID | Existing runtime context |
|---:|---|---|
| 1 | `MILKY_WAY` | `milky-way` |
| 2 | `GALACTIC_CENTER` | `milky-way` + Galactic Center view |
| 3 | `MAGELLANIC_SYSTEM` | `milky-way` + Magellanic view |
| 4 | `LOCAL_GROUP` | `local-group` |
| 5 | `NEARBY_GALAXY_GROUPS` | `galaxy-groups` |
| 6 | `VIRGO_CLUSTER` | `virgo` |
| 7 | `LANIAKEA` | `laniakea` |
| 8 | `LOCAL_COSMIC_WEB` | `local-cosmic-web` |
| 9 | `COSMIC_WEB` | `cosmic-web` |
| 10 | `OBSERVABLE_UNIVERSE` | `observable-universe` |

Galactic Center and Magellanic System remain views inside the existing Milky Way runtime. This audit does not create new Cesium spaces for them.

## 3. Scale-aware routing matrix

Legend: `PRIMARY` = principal default; `SUPPORTED` = scientifically relevant; `CONTEXT` = contextual use; `NOT APPLICABLE` = not a default for this scale; `NO DATA` = conceptually possible but no normalized PCS dataset.

| Class | MW | GC | MAG | LG | NG | VIR | LAN | LCW | CW | OU |
|---|---|---|---|---|---|---|---|---|---|---|
| Black Hole | PRIMARY | PRIMARY | CONTEXT | SUPPORTED | SUPPORTED | PRIMARY | CONTEXT | CONTEXT | CONTEXT | CONTEXT |
| Neutron Star | NO DATA | NO DATA | NO DATA | NO DATA | NOT APPLICABLE | NOT APPLICABLE | NOT APPLICABLE | NOT APPLICABLE | NOT APPLICABLE | NOT APPLICABLE |
| Pulsar | PRIMARY | SUPPORTED | SUPPORTED | SUPPORTED | CONTEXT | NOT APPLICABLE | NOT APPLICABLE | NOT APPLICABLE | NOT APPLICABLE | CONTEXT |
| Magnetar | PRIMARY | SUPPORTED | SUPPORTED | SUPPORTED | CONTEXT | NOT APPLICABLE | NOT APPLICABLE | NOT APPLICABLE | NOT APPLICABLE | CONTEXT |
| XRB | PRIMARY | SUPPORTED | SUPPORTED | SUPPORTED | CONTEXT | NOT APPLICABLE | NOT APPLICABLE | NOT APPLICABLE | NOT APPLICABLE | CONTEXT |
| SN | SUPPORTED | SUPPORTED | PRIMARY | SUPPORTED | PRIMARY | PRIMARY | SUPPORTED | SUPPORTED | SUPPORTED | SUPPORTED |
| GRB | NOT APPLICABLE | NOT APPLICABLE | NOT APPLICABLE | CONTEXT | CONTEXT | CONTEXT | CONTEXT | SUPPORTED | PRIMARY | PRIMARY |
| TDE | NO DATA | NO DATA | NO DATA | NO DATA | NO DATA | NO DATA | NO DATA | NO DATA | NO DATA | NO DATA |
| FRB | NOT APPLICABLE | NOT APPLICABLE | CONTEXT | SUPPORTED | SUPPORTED | SUPPORTED | SUPPORTED | PRIMARY | PRIMARY | PRIMARY |
| GW | NOT APPLICABLE | NOT APPLICABLE | CONTEXT | SUPPORTED | SUPPORTED | SUPPORTED | SUPPORTED | PRIMARY | PRIMARY | PRIMARY |

These values are filter defaults, not ontological boundaries. A record is never relocated merely to populate a scale.

## 4. Required ten-class audit

### 4.1 Summary

| Class | Source | PCS data file | Count | Classification | Scale routing | Renderer | Search | Object Card | Filter | Timeline | Provenance | Overall |
|---|---|---|---:|---|---|---|---|---|---|---|---|---|
| BLACK HOLE | GRAVITY source contract; XRB catalogs | `assets/deep-space/milky-way-scientific-scale/source-contract.json` | 1 explicit Sgr A* | PARTIAL | PASS | PARTIAL | PARTIAL | PARTIAL | PARTIAL | MISSING | PASS | PARTIAL |
| SUPERNOVA | SIMBAD snapshot | `assets/deep-space/compact-transient/supernovae.json` | 21,596 | PARTIAL | PASS | MISSING | PASS | PASS | PARTIAL | MISSING | PASS | PARTIAL |
| NEUTRON STAR | No independent normalized source | None | 0 | MISSING | PASS contract / NO DATA | MISSING | MISSING | MISSING | MISSING | MISSING | MISSING | MISSING |
| PULSAR | ATNF v2.8.1 | `assets/deep-space/compact-transient/pulsars.json` | 4,368 excluding ATNF-tagged magnetars | PARTIAL | PASS | MISSING | PASS | PASS | PARTIAL | MISSING | PASS | PARTIAL |
| MAGNETAR | ATNF subset only | `assets/deep-space/compact-transient/pulsars.json` | 25 | PARTIAL | PASS | MISSING | PASS | PASS | PARTIAL | MISSING | PARTIAL | PARTIAL |
| X-RAY BINARY | HEASARC HMXB/LMXB | `assets/deep-space/compact-transient/xrb-catalog.json` | 301 | PARTIAL | PASS | MISSING | PASS | PASS | PARTIAL | MISSING | PASS | PARTIAL |
| GRB | Swift/BAT + Fermi/GBM | `swift-grb-catalog.json`; `fermi-grb-catalog.json` | 5,237 | PARTIAL | PASS | MISSING | PASS | PASS | PARTIAL | MISSING | PASS | PARTIAL |
| TDE | No normalized PCS dataset | None | 0 | MISSING | PASS contract / NO DATA | MISSING | MISSING | MISSING | MISSING | MISSING | MISSING | MISSING |
| FRB | CHIME/FRB Catalog 1 | `assets/deep-space/compact-transient/frb-chime-catalog1.json` | 600 | PARTIAL | PASS | MISSING | PASS | PASS | PARTIAL | MISSING | PASS | PARTIAL |
| GW EVENT | GWOSC GWTC | `assets/deep-space/compact-transient/gw-events.json` | 391 | PARTIAL | PASS | MISSING | PASS | PASS | PARTIAL | MISSING | PASS | PARTIAL |

`PASS` for Search/Object Card means the current deployed catalog snapshot can be searched locally and inspected without inventing a point. It does not mean a spatial renderer exists.

### 4.2 BLACK HOLE

- **SOURCE:** GRAVITY-backed Sgr A* record in the Milky Way source contract; XRB catalogs contain systems whose compact member may be BH, NS, or unknown.
- **CLASSIFICATION:** `CONFIRMED`, `CANDIDATE`, and `MODEL_INFERRED` are required but no complete normalized BH population currently implements the split.
- **RENDERER:** Sgr A* is rendered through the existing Milky Way layer. No general BH renderer exists.
- **SEARCH / CARD:** Sgr A* is searchable through existing Phase 3 search and has a unified card. The new ten-class search does not claim a one-record file is a BH catalog.
- **LIMITATION:** M87*, dynamically measured SMBHs, stellar-mass BHs, and AGN/QSO populations are not normalized as a dedicated PCS class.
- **STATUS:** `PARTIAL`.

### 4.3 NEUTRON STAR

- **SOURCE / DATA:** No independent PCS neutron-star parent catalog exists.
- **CLASSIFICATION:** The routing ontology now defines `NEUTRON_STAR` independently and makes Pulsar, Millisecond Pulsar, Magnetar, CCO, XDINS, and NS in Binary explicit descendants. It does not rewrite ATNF pulsars into a complete neutron-star population.
- **LIMITATION:** `neutron star = pulsar` is prohibited. Pulsar data cannot close this gap.
- **STATUS:** `MISSING`.

### 4.4 PULSAR AND MAGNETAR

- **SOURCE:** ATNF Pulsar Catalogue v2.8.1.
- **RAW CLASSIFICATION:** The source snapshot stores `sourceType: PULSAR` and uses `sourceClass: MAGNETAR` for 25 records.
- **ROUTING CLASSIFICATION:** `deep-space-routing.js` maps those 25 records to `MAGNETAR`, with `NEUTRON_STAR` as parent; other ATNF records remain `PULSAR` or MSP under Pulsar.
- **LIMITATION:** ATNF is not an independent magnetar catalog and does not establish completeness for McGill confirmed/candidate magnetars. DM distances are model-dependent and must not become precise 3D truth.
- **STATUS:** `PARTIAL` for both.

### 4.5 X-RAY BINARY

- **SOURCE:** HEASARC HMXB and LMXB catalog snapshots.
- **DATA:** 114 HMXB + 187 LMXB.
- **LIMITATION:** The compact member is not known as BH or NS for many systems; PCS must not infer it from the XRB class.
- **STATUS:** `PARTIAL`.

### 4.6 SUPERNOVA

- **SOURCE:** SIMBAD query snapshot, not a live TNS stream.
- **DATA:** 21,596 catalog records.
- **PLACEMENT:** host or measured distance/redshift may support spatial context; RA/Dec alone remains angular. Current simple low-redshift conversion in `compact-transient.js` is a model-derived display estimate, not exact distance.
- **LIMITATION:** Current snapshot does not establish TNS completeness, uniform classification, or full uncertainty propagation.
- **STATUS:** `PARTIAL`.

### 4.7 GRB

- **SOURCE:** Swift/BAT 872 + Fermi/GBM 4,365.
- **PLACEMENT:** Swift arcminute and Fermi degree localizations remain distinct. Redshift/host cannot be inferred from detection alone.
- **LIMITATION:** No localization-region renderer or host-link graph is implemented.
- **STATUS:** `PARTIAL`.

### 4.8 TIDAL DISRUPTION EVENT

- **SOURCE / DATA:** No normalized PCS TDE dataset.
- **REQUIRED RELATION:** `TDE ↔ host galaxy ↔ central SMBH`.
- **LIMITATION:** A nuclear transient cannot be classified as a TDE merely from position.
- **STATUS:** `MISSING`.

### 4.9 FRB

- **SOURCE:** CHIME/FRB Catalog 1 snapshot.
- **DATA:** 600 records.
- **PLACEMENT:** Host+measured redshift, precise localization+measured redshift, model-derived DM range, and poor angular localization remain separate.
- **LIMITATION:** Existing `DM_IGM ≈ 1000z` distance is explicitly a `MODEL_DERIVED_RANGE`; it cannot enable an exact point.
- **STATUS:** `PARTIAL`.

### 4.10 GRAVITATIONAL-WAVE EVENT

- **SOURCE:** GWOSC GWTC metadata, 391 records.
- **PLACEMENT:** Routing always returns `SKY_PROBABILITY`; exact point is prohibited by contract.
- **LIMITATION:** HEALPix probability maps, 50%/90% credible contours, and distance-posterior volumes are not deployed. GW170817 host relationships exist as static multi-messenger links but are not a general relationship graph.
- **STATUS:** `PARTIAL`.

## 5. Human-visible capability audit

| Capability | State | Evidence |
|---|---|---|
| Independent Scale display | PASS | Three-axis panel reports current physical scale. |
| Object/Event filter state | PASS architecture / PARTIAL behavior | Relevant defaults and `NO DATA` states update per scale; filters do not yet own spatial primitives. |
| Observation-source filter state | PASS architecture / PARTIAL behavior | Only scientifically relevant sources appear; Roman is disabled as awaiting public science. |
| Catalog search | PASS for normalized compact/transient snapshots | Lazy local search, no external mutation. |
| Object Card | PASS for search results | Shows position mode, uncertainty, provenance, and explicit no-point state. |
| Spatial focus | MISSING for compact/transient search results | Focus is disabled until a validated renderer supplies geometry. |
| Timeline | MISSING | No event-mode timeline is connected. |
| Spatial renderer | MISSING for compact/transient datasets | No primitive is manufactured merely because coordinates exist. |

### 5.1 Browser acceptance evidence

- Chrome/CDP acceptance script: `PCS_OBSERVATORY/deep-space-routing.acceptance.mjs`.
- Evidence report: `/Users/alvin/.openclaw/workspace/artifacts/deep-space-three-axis-2026-08-31/acceptance-report.json`.
- All 10 physical scales were switched in authoritative order for 3 rounds: **30 transitions PASS**.
- Each applicable Object/Event and Observation filter was toggled off/on without changing the current physical scale.
- A cross-scale preference bug found during the first run was corrected: a temporarily disabled filter no longer loses the user's checked preference.
- Primitive and data-source counts were identical for each scale across all three visits; no repeated-scale growth was detected.
- `GW170817` search opened an Object Card with `SKY_PROBABILITY`; Focus remained disabled because no probability-volume renderer is deployed.
- Viewer count: **1**. Cesium canvas count: **1**. Required console errors: **0**. Required network failures: **0**.
- Responsive acceptance passed at 1920×1080, 1440×900, and 390×844 with no horizontal document overflow.
- Screenshots: `/Users/alvin/.openclaw/workspace/artifacts/deep-space-three-axis-2026-08-31/`.

## 6. Scientific invariants

- `OBSERVED ≠ CATALOG ≠ DERIVED ≠ INFERRED ≠ RECONSTRUCTED ≠ REPRESENTATIVE ≠ SIMULATED ≠ UNKNOWN`.
- No catalog coverage does not mean empty universe.
- Scale filtering does not rewrite object identity.
- Observation source does not become a physical scale.
- A GW event is not a point by default.
- DM-only FRB distance is not precise 3D truth.
- A pulsar is not the definition of neutron star.

## 7. Audit conclusion

The three-axis architecture and ten-class evidence audit are implemented and browser-tested. The architecture is ready for human scientific review. Most compact-object/transient renderers and the timeline remain `PARTIAL` or `MISSING`; this report does not claim those features are scientifically complete.
