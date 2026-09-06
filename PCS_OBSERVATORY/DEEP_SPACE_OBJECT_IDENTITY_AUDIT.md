# Deep Space Object Identity Audit

Status: local foundation; human scientific and Search acceptance pending.

## Verified representative identities

| Query | Canonical class | Key aliases / relation | Scale |
|---|---|---|---|
| Sun | STAR | Sol | Milky Way |
| Sgr A* | BLACK_HOLE | Sagittarius A* | Galactic Center |
| M13 | GLOBULAR_CLUSTER | NGC 6205 | Milky Way |
| Pleiades | OPEN_CLUSTER | M45 / Melotte 22 | Milky Way |
| M42 | HII_REGION | NGC 1976 / Orion Nebula; OpenNGC `Cl+N` retained | Milky Way |
| M1 | SUPERNOVA_REMNANT | NGC 1952 / Crab Nebula | Milky Way |
| M31 | GALAXY | NGC 224 / Andromeda Galaxy | Local Group |
| M33 | GALAXY | NGC 598 | Local Group |
| M81 | GALAXY | NGC 3031 | Nearby Galaxy Groups |
| M87 | GALAXY | NGC 4486 / Virgo A | Virgo Cluster |
| NGC 6822 | GALAXY | IC 4895 / Barnard's Galaxy | Local Group |
| Kepler-22 b | CONFIRMED_PLANET | KOI 87.01; host is a separate Kepler-22 target | Milky Way |
| GW150914 | GRAVITATIONAL_WAVE_EVENT | GWOSC source record | Cosmic Web; focus missing |

## Negative identity assertions

- M13 is not a galaxy.
- M42 is not an open cluster-only identity; its source-supported cluster+nebula subtype is retained under H II region.
- M1 is not collapsed into generic nebula.
- M87 Messier/NGC/EVCC records resolve to one canonical object when explicit IDs support the merge.
- Pulsar remains a subclass relation and is not collapsed into a generic neutron-star identity.
- Kepler planet/KOI and host star remain separate IDs connected by `hostObjectId`.
- All 43,596 Kepler KOI/TCE host relations resolve to canonical target IDs. Of 22,676 searchable KIC target identities, 9,957 are relationship-only records with null position and explicit focus limitation.
- GW event is a sky-probability event, not a precise Cartesian object.

## Merge audit

815 source records were merged by explicit catalog cross-ID or validated catalog-name identity. No merge uses angular proximity alone. Three ambiguous cases remain:

1. OpenNGC NGC 7368 vs IC 1459 same-source designation collision;
2. OpenNGC NGC 7418 with multiple explicit candidates;
3. EVCC NGC 4257 second spatially distinct record (`evcc:2057`).

They remain searchable as separate `IDENTITY_AMBIGUOUS` records and require human/catalog review.

## Provenance and update safety

The raw Harris, Cantat-Gaudin and OpenNGC snapshots are stored with checksums. Builder output is deterministic except `generatedAt`. Promotion must compare manifest counts, hashes, merges and ambiguities before replacing a deployed index. Null scientific values are preserved and no absent distance/redshift is inferred.
