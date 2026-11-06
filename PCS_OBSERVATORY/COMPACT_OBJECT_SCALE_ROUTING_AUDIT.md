# Compact Object Scale Routing Audit

Routing order is `WHERE physical membership ∩ WHAT class ∩ HOW provenance`, followed by position mode.

| Class | Milky Way membership | Magellanic membership | Galactic Center | Outward | Unresolved |
|---|---:|---:|---:|---:|---:|
| Pulsar/MSP | 4,226 | 46 | 0 | 0 | 96 |
| Magnetar | 5 | 1 | 0 | 0 | 19 |
| XRB | 0 | 0 | 0 | 0 | 301 |
| SIMBAD SN | 0 | 1 | 0 | 14,814 | 6,781 |

Pulsar membership uses a supported DM distance bounded to 30 kpc unless an explicit `EXGAL:LMC/SMC` association overrides it. Catalog provenance alone never establishes membership.

Magellanic membership requires explicit source association. Forty-four Magellanic pulsars have applied DM distance; two pulsars and one magnetar are angular/method-unresolved. `SN 1987A` is routed to Magellanic System by its authoritative identity but remains angular-only because this snapshot does not package a defensible host distance.

HEASARC XRB contains no packaged distance or membership relation. Physical count is zero. The 301 directions are available only in opt-in Milky Way Angular Sky with membership explicitly unresolved; they do not enter Magellanic or Galactic Center.

SIMBAD SN redshift never implies Milky Way membership. Milky Way physical and angular counts are both zero. Records with redshift route outward only; records without host/distance remain unresolved rather than being forced into a scale.

Runtime canonicalization consumes canonical objects with source-record arrays. Current 26,290 rows resolve to 26,290 objects; authoritative cross-source duplicates found/suppressed in the deployed subset: 0. Coordinate-only fuzzy merge is prohibited.

## Position-mode availability

| WHERE | Position mode | Pulsar | Magnetar | XRB | Supernova |
|---|---|---:|---:|---:|---:|
| Milky Way | Physical 3D | 4,226 | 5 | 0 | 0 |
| Milky Way | Angular Sky | 96 | 19 | 301 | 0 |
| Galactic Center | Physical 3D | 0 | 0 | 0 | 0 |
| Galactic Center | Angular Sky | 0 | 0 | 0 | 0 |
| Magellanic System | Physical 3D | 44 | 0 | 0 | 0 |
| Magellanic System | Angular Sky | 2 | 1 | 0 | 1 |

Canonical Search routing was verified locally: Sgr A* → Galactic Center; M13, PSR J1036-8317, and 1H 1253-761 → Milky Way; LMC, SMC, SN 1987A, and PSR J0040-7337 → Magellanic System. These routes use explicit canonical scale/membership evidence, not screen position.
