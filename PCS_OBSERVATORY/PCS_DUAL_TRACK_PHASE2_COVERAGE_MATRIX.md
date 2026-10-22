# PCS Dual-Track Phase 2 Coverage Matrix

Date: 2026-10-22 (Asia/Taipei)

## Interpretation

This matrix intersects the 18 Track A physical-scale hierarchy items with the ten visible Track B object/event filters. The routing axis is only rendered for the ten scales from Milky Way through Observable Universe. `—` on the first eight rows means the class-filter panel is not part of that scale UI; it does **not** claim the physical universe contains no such object.

Codes: `P` primary route, `S` supported route, `C` context route, `NA` intentionally not applicable, `0` route exists but current audited physical-mode intersection has zero matching records, `SG` source/product ingest gap. A non-`NA` route is still intersected with real source records before rendering.

## Scale × class matrix

| Physical scale | BH | NS | Pulsar | Magnetar | XRB | SN | GRB | TDE | FRB | GW |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Earth System | — | — | — | — | — | — | — | — | — | — |
| Planetary System | — | — | — | — | — | — | — | — | — | — |
| Solar System | — | — | — | — | — | — | — | — | — | — |
| Outer Solar System Context | — | — | — | — | — | — | — | — | — | — |
| Solar Neighborhood 10 pc | — | — | — | — | — | — | — | — | — | — |
| Solar Neighborhood 25 pc | — | — | — | — | — | — | — | — | — | — |
| Solar Neighborhood 50 pc | — | — | — | — | — | — | — | — | — | — |
| Solar Neighborhood 100 pc | — | — | — | — | — | — | — | — | — | — |
| Milky Way | P | SG | P | P | 0 | 0 | NA | SG | NA | NA |
| Galactic Center | P | SG | 0 | 0 | 0 | 0 | NA | SG | NA | NA |
| Magellanic System | C | SG | S | 0 | 0 | 0¹ | NA | SG | C | C |
| Local Group | S | SG | S | S | S | S | C | SG | S | S |
| Nearby Galaxy Groups | S | SG | C | C | C | P | C | SG | S | S |
| Virgo Cluster | P | SG | NA | NA | NA | P | C | SG | S | S |
| Laniakea | C | SG | NA | NA | NA | S | C | SG | S | S |
| Local Cosmic Web | C | SG | NA | NA | NA | S | S | SG | P | P |
| Cosmic Web | C | SG | NA | NA | NA | S | P | SG | P | P |
| Observable Universe | C | SG | C | C | C | S | P | SG | P | P |

¹ In `PHYSICAL_3D`, Magellanic Supernova is zero because SN 1987A remains angular-only. The `ANGULAR_SKY` intersection contains one valid source-backed record.

## Source-record binding for supported pairings

| family | actual source records and identity | spatial/temporal admission |
|---|---|---|
| BH | one GRAVITY/PCS Milky Way anchor | static physical anchor; no general catalog claim |
| Pulsar | ATNF v2.8.1, 4,368 rows; 4,226 Milky Way physical, 44 Magellanic physical, additional angular-only rows | DM distance is model-derived and bounded; source association overrides only where explicit |
| Magnetar | 25-row ATNF subset; 5 Milky Way physical, 1 Magellanic angular | remains a magnetar subclass; not promoted to complete NS catalog |
| XRB | 301 HEASARC directions | Angular Sky only without packaged distance/membership; no physical point invented |
| SN | 21,596 SIMBAD snapshot rows; 14,814 outward, 6,781 unresolved, SN 1987A Magellanic angular | event/catalog identity; redshift does not imply Galactic membership |
| GRB | 872 Swift/BAT + 4,365 Fermi/GBM | event time and localization; source host/redshift only where present |
| FRB | 600 CHIME Catalog 1 | localization/DM semantics; model range remains non-exact |
| GW | 391 GWOSC GWTC rows | metadata + localization region; no fabricated sky point, HEALPix renderer absent |
| NS parent | 0 | general parent-class source/product not ingested |
| TDE | 0 | source/product not ingested |

## Coordinate, unit, and semantic checks

- ICRS RA/Dec is transformed to Galactic/Galactocentric display coordinates only through the documented coordinate bridge.
- Distance units remain pc/kpc/Mpc/Mpc/h as declared; no implicit equality is made between them.
- CF2 observed radial context remains separate from CF4 reconstructed 3D velocity and watershed geometry.
- Source-native Mpc/h is not transformed twice; Mpc→Mpc/h uses the documented `h=0.746` boundary once where applicable.
- Events, static objects, reconstructed structures, representative products, and unknown/null fields remain distinct.
- No pairing is supported solely because a marker could technically be drawn.

## Coverage totals

- Physical-scale items audited: **18**.
- Visible object/event classes audited: **10**.
- Routing-bearing scale×class pairings: **100**.
- Enabled PHYSICAL_3D pairings: **52**.
- Disabled PHYSICAL_3D pairings: **48** (20 source/product gap states, 19 not-applicable states, 9 zero-match states).
- Unique source-gap classes: **2**.
- Unique renderer-gap classes: **1**.
- Incorrect UI gating: **0**.
