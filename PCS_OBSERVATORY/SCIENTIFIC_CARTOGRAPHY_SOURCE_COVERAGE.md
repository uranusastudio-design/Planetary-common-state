# Scientific Cartography Source Coverage

Date: 2026-10-26
Evidence labels: **Fact** = inspected source/snapshot; **Definition** = adopted product semantics; **Limitation** = unresolved boundary.

## Admitted sources

| Batch | Source identity / version | Coordinates / time | Distance / uncertainty | reuse status | product compatibility |
|---|---|---|---|---|---|
| Main belt | NASA/JPL SBDB normalized pinned snapshot; 5,365 H<13 MBA rows | Per-record J2000 ecliptic osculating elements and JDTDB epoch | Element sigmas and condition code retained; semi-major axis is not current distance | NASA public data; attribution retained | Orbital-parameter distribution, JSON, CSV, SVG |
| Meteor showers | Existing IMO 2026 supplement and accepted Phase-1 product | ICRF/J2000 radiant directions; event-calendar semantics | No stream-orbit geometry | Existing admitted product; no new bulk source redistribution | Earth-sky radiant map only |
| Sagittarius A* | Existing canonical PCS Milky Way source contract; GRAVITY/Sgr A* papers | ICRS direction on J2000 axes; position epoch 2020.0 | Adopted R0=8.178 kpc remains metadata | Bibliographic facts with citations | One angular anchor, not a population map |
| GRB | HEASARC normalized Swift/BAT (`872`) + Fermi/GBM (`4,365`) snapshots | ICRS/J2000-style catalog directions; source localization precision retained | Redshift stays metadata; no Euclidean depth inferred | US-government public archive data; attribution retained | Angular map with separate source layers |
| GW | GWOSC GWTC normalized snapshot (`391` catalog-release rows) | Per-record UTC event time | Luminosity-distance posterior summary stays metadata | CC BY 4.0 with acknowledgment | Timeline only; no sky localization |

Authoritative source references: [JPL SBDB API](https://ssd-api.jpl.nasa.gov/doc/sbdb.html), [JPL SBDB Query API](https://ssd-api.jpl.nasa.gov/doc/sbdb_query.html), [HEASARC ATNF public dataset metadata](https://catalog.data.gov/dataset/atnf-pulsar-catalog), [GWOSC API](https://gwosc.org/api/), [GWOSC event data license note](https://gwosc.org/eventportaldocs/), [CHIME public data tutorials and DOI archive links](https://chime-frb.ca/tutorials), [NASA Exoplanet Archive acknowledgment guidance](https://exoplanet.ipac.caltech.edu/docs/acknowledge.html), and [IMO meteor calendar](https://www.imo.net/calendar/).

## Sources inspected but not newly admitted

| Class | Available normalized source | Count | Status | Reason |
|---|---|---:|---|---|
| Supernova | SIMBAD normalized snapshot | 21,596 | `HOLD` | Public query availability was not treated as explicit bulk-redistribution authorization. |
| FRB | CHIME/FRB Catalog 1 | 600 | `HOLD` | Public downloads and DOI provenance verified; explicit redistribution license not verified. |
| Exoplanet | NASA Exoplanet Archive Kepler bounded file | 12,719 targets/hosts | `CONTRACT_GAP` | It is not a planet-identity catalog; host-star positions cannot be presented as planet positions. |
| Pulsar / neutron star | ATNF v2.8.1 and HEASARC RASSCNDINS | 4,393 / 4 | `NO_MATCHING_PRODUCT` for the present top-level taxonomy | These are available to Track B but are not current top-level Scientific Cartography options; no taxonomy expansion was performed. |

## Scientific semantics

- **Definition:** Angular maps encode RA/Dec only. Missing or model-derived distances do not become physical points.
- **Definition:** Event time is distinct from observation/catalog epoch.
- **Definition:** GW timeline rows are not sky positions. No HEALPix ordering, normalization or credible-region claim is made without an admitted map.
- **Limitation:** Duplicate cross-catalog GRBs and repeated GW catalog-release entries remain source-distinct; no identity merge is inferred.
- **Limitation:** This release uses pinned local snapshots. It does not claim to represent the latest upstream catalog state on 2026-10-26.
