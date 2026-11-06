# Track B — Neutron Star / TDE Phase 3B

## Neutron-star source audit

### ATNF

- Source: ATNF Pulsar Catalogue, official CSIRO interface.
- Deployed snapshot: version 2.8.1, retrieved 2026-08-30.
- Counts: 4,393 total catalog rows; 25 explicitly routed magnetar rows; the ordinary pulsar dataset excludes those 25 at render time.
- Position: catalog equatorial coordinates; reference metadata retained per normalized record.
- Distance: DM-derived distances remain `MODEL_DERIVED`; generic literature distances without a machine-readable method remain unapplied.
- Classification boundary: ATNF pulsar membership does not create a second, independently confirmed neutron-star classification.
- Reproducibility: the deployed JSON records version, retrieval time, source URL and limitations.

### HEASARC RASSCNDINS

- Source table: `heasarc_rasscndins`; snapshot created/modified 2020-09-28; 147 source rows.
- Catalog provenance: HEASARC table based on CDS `J/ApJ/714/1424`; bibcode `2010ApJ...714.1424T`.
- Admission: only the four final `INS` rows are deployed as the independent neutron-star layer.
- Coordinates: J2000 angular positions.
- Distance: not supplied; all four remain `UNKNOWN / NOT APPLIED` for physical placement.
- Classification: `RX J1308.8+2127` remains `CANDIDATE`; pulsar and catalog-INS semantics remain distinct.

## Neutron-star released behavior

- Phase 3A `ANGULAR SKY` coverage remains exactly 4/4 for independent HEASARC neutron-star directions.
- Physical focus remains disabled for those four records.
- Existing ATNF physical/angular routing is retained; no forced cross-catalog identity merge is introduced.

## TDE source validation

Reviewed source families included the community Open TDE catalog and published single-survey samples such as ZTF-I. No candidate was admitted because one reproducible source contract did not simultaneously establish:

1. a versioned immutable release or snapshot;
2. event aliases and deterministic identity resolution;
3. candidate versus confirmed semantics;
4. sky localization and uncertainty;
5. discovery and observation timestamps;
6. redshift/distance method and uncertainty;
7. redistribution terms suitable for a deployed local bundle.

Status: `SOURCE_GAP / DISABLED`. No adapter, placeholder event, evolution, or animation was created.

## Limitations

- Pulsar is an observational class and is not treated as a blanket independent neutron-star confirmation record.
- DM distance is inferred/model-derived and is not a geometric distance.
- HEASARC RASSCNDINS is a bounded historical catalog, not a complete census of neutron stars.
- TDE remains unavailable until a source passes the complete event contract.
