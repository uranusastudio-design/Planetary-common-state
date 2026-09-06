# Deep Space Canonical Search Architecture

Status: local implementation candidate; not deployed; not frozen.

## Backbone placement

This foundation belongs to `Observation Registry → normalized astronomical assets → Search runtime → PCS Observatory UI`. It does not feed `S(t)`, `R(t)`, `Λ(t)`, `vec{L}(t)`, or `L(t)`.

## Identity model

`PCS_CANONICAL_OBJECT_INDEX` separates astronomical objects from catalog source records. Every record implements the v1 fields: `pcsObjectId`, `canonicalName`, `aliases`, `objectClass`, `objectSubclass`, ICRS coordinates, optional distance/redshift and uncertainty semantics, host/parent relationships, physical scale, source records, observation sources, precision/fidelity, provenance, references and deterministic search tokens. Missing scientific quantities remain `null`.

Identity precedence:

1. explicit Messier / NGC / IC / catalog cross-ID;
2. validated catalog-name relation (currently Melotte and Collinder namespaces);
3. coordinate matching is **not enabled** in v1;
4. a same-catalog designation collision or multiple explicit candidates remains `IDENTITY_AMBIGUOUS`.

The known EVCC NGC 4257 collision remains separate. OpenNGC `Dup` rows are aliases, not independent objects.

## Offline segmented runtime

The manifest is `assets/deep-space/canonical-search/derived/manifest.json`. Search assets are split into `CORE_P0`, `GALAXIES`, `KEPLER`, and `COMPACT`; each logical segment is deterministically sharded into deployable files below the Cloudflare Pages 25 MiB per-asset limit. Query prefixes choose a likely segment first. Search uses versioned local JSON and does not call SIMBAD, NED, VizieR, HEASARC, or NASA APIs at runtime.

`SEARCHABLE ≠ CURRENTLY RENDERED`. Search does not instantiate Cesium objects. A focus-ready cluster without a resident renderer receives one selection marker only after selection. Records without adequate focus data remain visible with `FOCUS DATA NOT YET DEPLOYED`.

## Search and UI contract

- normalization is case-insensitive and punctuation/whitespace-insensitive (`M 13`, `M13`, `NGC6205`, `NGC 6205`);
- exact canonical name ranks above exact alias, then prefix/substring;
- multiple legitimate matches are rendered as chooser buttons with name, class, parent/scale, distance/redshift context, and primary catalog;
- selection routes by `physicalScale`, waits for the scale loader, resolves an existing runtime record when available, then focuses and opens the canonical Object Card;
- Object Card provenance is grouped/collapsible by the existing unified card renderer.

## Update pipeline

`SOURCE → FETCH → RAW SNAPSHOT → NORMALIZE → IDENTITY MATCH → CANONICAL INDEX → VALIDATE → DIFF → PROMOTE → SEARCH RUNTIME`

Raw snapshots and SHA-256 checksums are retained. Identity changes must be diffed; canonical IDs are not silently overwritten.

## Source decisions

- Globular clusters: Harris 1996 (2010 edition), HEASARC GLOBCLUST, 157 source rows.
- Open clusters: Cantat-Gaudin et al. 2020, VizieR `J/A+A/640/A1`, 2,017 source rows; Gaia DR2 / ICRS epoch 2015.5.
- NGC/IC and Messier identity: OpenNGC commit `da90466031b0372c896588b85be6016c617e205b`, CC-BY-SA-4.0, 13,382 non-duplicate source rows.
- Existing galaxies: McConnachie 2012, Kourkchi & Tully 2017, EVCC; no CF2/CF4 science rewrite.
- Kepler: existing PCS local DR25 assets only. Deployed stellar rows remain separate from relationship-only KIC identities derived from existing KOI/TCE host references; null coordinates remain null.
- Compact/transient: existing PCS local ATNF/HEASARC/SIMBAD/Swift/Fermi/CHIME/GWOSC snapshots.

## Explicit deferrals

- Stellar associations: `SOURCE EXISTS / PCS INGEST DEFERRED`; schema must remain separate from open clusters.
- AGN/QSO: `SOURCE EXISTS / PCS INGEST MISSING`; P1 plan is a versioned source snapshot plus explicit NED/SIMBAD cross-IDs, host/redshift compatibility, and ambiguity retention. Expected routing is host/distance/redshift based, usually Cosmic Web or Observable Universe.
- Rubin: `SOURCE EXISTS / PCS INGEST MISSING`; only the `observationSources[]` hook is reserved.
- Full SIMBAD, NED, Rubin, Planck, Roman, and large AGN mirrors are outside this phase.
