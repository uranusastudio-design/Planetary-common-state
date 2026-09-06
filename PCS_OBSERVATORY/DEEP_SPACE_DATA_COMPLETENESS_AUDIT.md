# Deep Space Data Completeness Audit

Audit date: 2026-09-05
Starting HEAD: `7f0270c2e9079a6c385200a301346d586131c0a8`
Backbone scope: Observation Registry → normalized PCS data → Search / scale routing / runtime / Object Card. No `S(t)`, `R(t)`, `Λ(t)` or `L(t)` integration.

Status is granted only when the complete chain is present: source → ingest → normalized identity → Search → scale route → runtime → focus → Object Card → provenance → human-visible result.

| Scale | Dataset | Official Source | Source Version | Source Rows | PCS Rows | Search Indexed | Renderer | Object Card | LOD | Scientific Fidelity | Human Acceptance | Status |
|---|---|---|---|---:|---:|---:|---|---|---|---|---|---|
| Observable Universe | Planck18 distance/time framework | Planck Collaboration / Astropy | Planck 2018 / locked Astropy snapshot | model table | 6 epochs + 2 horizons | 9 incl. context | observer-centered shells | yes | batched | model-derived, explicitly labeled | responsive runtime previously evidenced; current human review pending | NOT READY |
| Observable Universe | JADES high-z landmarks | JWST JADES / ALMA | literature snapshot through 2025 | 2 | 2 | 2 | sparse points | yes | n/a | spectroscopic redshift + model-derived radial distance | current human review pending | NOT READY |
| Cosmic Web | SDSS DR8 galaxies | Tempel et al. / VizieR | J/MNRAS/438/3465 | 576,493 | 48,041 LOD sample | 48,041 after runtime normalization | batched points | yes | deterministic sample | catalog observation; survey footprint retained | current human review pending | NOT READY |
| Cosmic Web | SDSS DR8 groups/clusters | Tempel et al. / VizieR | J/A+A/540/A106 | 77,858 | 2,686 rich-group sample | 2,686 | batched points | yes | richness sample | derived group measurement | current human review pending | NOT READY |
| Cosmic Web | Filaments | Tempel et al. / VizieR | J/MNRAS/438/3465 | source catalog | 2,306 | 2,306 | batched polylines | yes | continuous LOD | observation-based reconstruction | current human review pending | NOT READY |
| Cosmic Web | BOSS voids | Mao et al. / VizieR | J/ApJ/835/161 | 1,228 | 1,228 | 1,228 | representative rings | yes | batched | reconstruction; not physical boundary | current human review pending | NOT READY |
| Cosmic Web | density cells | PCS aggregation of SDSS | deterministic 20 Mpc/h bins | n/a | 18,054 | 0 by design | batched points | no individual object card | continuous LOD | derived measurement, not objects | current human review pending | PARTIAL |
| Local Cosmic Web | CF4 galaxies | Tully et al. 2023 / VizieR | J/ApJ/944/94 | 55,877 | 6,643 render sample | 6,643 | batched points | yes | camera LOD | direct-distance catalog | current human review pending | PARTIAL |
| Local Cosmic Web | CF4 groups | Tully et al. 2023 / VizieR | J/ApJ/944/94 | 38,053 | 7,924 render sample | 7,924 | batched points/vectors | yes | camera LOD | observed + peculiar-velocity derived | current human review pending | PARTIAL |
| Local Cosmic Web | 2MRS galaxies | Huchra et al. / VizieR | J/ApJS/199/26 | 44,599 | 4,361 render sample | 4,361 | batched points | yes | camera LOD | spectroscopic-redshift catalog | current human review pending | PARTIAL |
| Local Cosmic Web | CF4 watersheds / repellers / anchors | Dupuy & Courtois / published references | CF4 reconstruction | 2,097,152 voxels per field | 6 + 3 + 9 structures | 18 | sampled surfaces/points | yes | sampled | observation-derived reconstruction | current human review pending | PARTIAL |
| Laniakea | CF2 group context | Cosmicflows-2 / Tully et al. | J/AJ/146/86 | 5,224 | 2,387 within PCS context | 2,387 + structure | points + 600 vectors | yes | deterministic vectors | measured group distances separate from reconstructed basin | current human review pending | PARTIAL |
| Virgo | EVCC | Kim et al. / VizieR | J/ApJS/215/22 table 2 | 1,589 | 1,589 | 1,590 incl. cluster | point LOD | yes | far/mid/near | M/P membership observed; 16.5 Mpc shell representative | current human review pending | PARTIAL |
| Nearby Groups | groups and members | Kourkchi & Tully / VizieR | J/ApJ/843/16 | 15,004 source objects | 77 groups + 456 galaxies | 533 | groups + selected members | yes | selected-member loading | catalog memberships; 2–12 Mpc is deployment scope | current human review pending | PARTIAL |
| Local Group | galaxy catalog | McConnachie 2012 | VizieR J/AJ/144/4 snapshot | 102 | 102 + PCS Milky Way anchor | 103 | points + uncertainty intervals | yes | reduced landmarks option | catalog observations; membership source retained | current human review pending | PARTIAL |
| Magellanic System | LMC / SMC anchors | McConnachie 2012 | same Local Group snapshot | 2 | 2 | 2 | point anchors | yes | n/a | catalog sky direction and distance | current human review pending | PARTIAL |
| Galactic Center | Sgr A* / adopted center | GRAVITY + position literature | 2019/2022 references | 2 concepts | 2 canonical anchors | 2 | locked anchors | yes | n/a | measured/adopted reference | visual acceptance pending after frame repair | PARTIAL |
| Milky Way | HMSFR | Reid et al. / VizieR | J/ApJ/885/131 | 199 | 199 | 199 | points | yes | batched | parallax-derived catalog | visual acceptance pending | PARTIAL |
| Milky Way | Gaia nearby bridge | Gaia EDR3 GCNS | GCNS v1 | source larger than deployment | 10,000 at 100 pc + 22 landmarks | only 22 named landmarks reliably searchable | points | yes | 1,200 bridge at Milky Way scale | catalog astrometry | visual acceptance pending | PARTIAL |
| Milky Way | Kepler stellar targets | NASA Exoplanet Archive | Q1–Q17 DR25 | 200,038 | 12,719 | 12,719 deployed records | points + true field footprint | extended card | mobile/reduced partitions | catalog observation | visual acceptance pending | PARTIAL |
| Milky Way | Kepler TCE / KOI | NASA Exoplanet Archive | DR25 TCE + cumulative KOI snapshot | 34,032 / 9,564 | relationship maps retained | only records resolving to deployed stellar subset focus successfully | card extension only | linked card | not separately rendered | historical and current dispositions retained separately | current review pending | PARTIAL |
| Milky Way | Pulsars / magnetar subset | ATNF | v2.8.1 snapshot | 4,393 | 4,393 | 4,393 through routing search only | compact-transient layer | yes | batched | catalog observation | integration review pending | PARTIAL |
| Milky Way / extragalactic | XRB | HEASARC | HMXB/LMXB snapshots | 301 | 301 | 301 through routing search only | compact-transient layer | yes | batched | catalog observation | integration review pending | PARTIAL |
| Multi-scale | Supernovae | SIMBAD query snapshot | PCS snapshot | 21,596 | 21,596 | 21,596 through routing search only | compact-transient layer | yes | batched | source snapshot; not TNS complete | integration review pending | PARTIAL |
| Multi-scale | GRB | Swift/BAT + Fermi/GBM | deployed snapshots | 872 + 4,365 | 5,237 | 5,237 through routing search only | compact-transient layer | yes | batched | catalog observation | integration review pending | PARTIAL |
| Multi-scale | FRB | CHIME/FRB | Catalog 1 | 600 | 600 | 600 through routing search only | compact-transient layer | yes | batched | angular/DM limitations retained | integration review pending | PARTIAL |
| Multi-scale | GW | GWOSC | GWTC snapshot | 391 | 391 | 391 through routing search only | no sky-probability renderer | yes | metadata only | no exact point manufactured | human review pending | PARTIAL |
| Milky Way | open clusters / associations | HEASARC MWSC exists | 2015 compiled release | 3,208 confirmed clusters | 0 | 0 | none | none | none | source exists; PCS ingest missing | not renderable | MISSING |
| Milky Way | globular clusters | Harris / HEASARC GLOBCLUST exists | Dec 2010 | 157 | 0 | 0 | none | none | none | source exists; PCS ingest missing | not renderable | MISSING |
| Multi-scale | general Messier / NGC / IC / SIMBAD / NED canonical object index | official services/catalogs exist | not selected | not audited into one release | 0 unified rows | 0 unified rows | none | none | none | PCS ingest and deduplication missing | not available | MISSING |
| Multi-scale | Rubin | Rubin Observatory | DP1, early DP2, alerts since Feb 2026 | large/public and rights-dependent families | 0 | 0 | none | none | none | source exists; PCS ingest missing | not available | MISSING |

## Required object-family result

- Present but partial: star, galaxy, dwarf galaxy, galaxy group, galaxy cluster, supercluster/reconstructed structure, black hole anchor, pulsar, magnetar subset, XRB, supernova, SNR, GRB, FRB, GW event, exoplanet/Kepler target/KOI/TCE relationships.
- Source exists / PCS ingest missing: variable-star general catalog, open cluster, globular cluster, stellar association, general nebula, planetary nebula, H II region, molecular cloud, general AGN/quasar, neutron-star general catalog, TDE, TNS-complete transient stream, Rubin products.
- Not supported as authoritative morphology-wide classes: elliptical/spiral/irregular galaxy classification across all galaxy catalogs. Null is preserved rather than inferred.

## Observation-source state

| Source | State | Evidence |
|---|---|---|
| PLANCK | PCS DATA + SEARCH + RENDERER EXISTS / HUMAN REVIEW PENDING | PR3 map products and Planck18 model context are packaged; source semantics remain observation/model separated. |
| KEPLER | PCS DATA EXISTS / SEARCH MISSING | 12,719 deployed stellar records and K1 relationship maps exist; full KIC/KOI/TCE Search does not. |
| RUBIN | SOURCE EXISTS / PCS INGEST MISSING | DP1 is real LSSTComCam commissioning data; early DP2 and world-public alerts exist, with data-rights restrictions on other products. |
| ROMAN | SOURCE MISSING | Mission/survey architecture exists, but no public science-observation catalog is yet packaged as PCS observed data. |
| GAIA | PCS DATA + SEARCH + RENDERER EXISTS / HUMAN REVIEW PENDING | GCNS snapshots render; general unnamed Gaia rows are not a useful alias-rich Search index. |

## Source audit references

- Rubin data products: https://rubinobservatory.org/for-scientists/data-products
- Rubin data policy: https://rubinobservatory.org/for-scientists/data-products/data-policy
- Rubin Early Science / DP1 / DP2: https://rubinobservatory.org/for-scientists/resources/early-science
- Kepler KOI table semantics: https://exoplanetarchive.ipac.caltech.edu/docs/PurposeOfKOITable.html
- Kepler API/TAP guidance: https://exoplanetarchive.ipac.caltech.edu/docs/program_interfaces.html
- MWSC: https://heasarc.gsfc.nasa.gov/W3Browse/star-catalog/mwsc.html
- Harris GLOBCLUST: https://heasarc.gsfc.nasa.gov/w3browse/all/globclust.html

No catalog was scraped or newly mirrored in this audit.
