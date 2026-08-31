# Planck PR3 SMICA P0 Ingestion Pipeline

Status: local reproducible pipeline; not deployed or frozen.

## Dependency direction

`OFFICIAL SOURCE → DOWNLOAD → CHECKSUM → FITS HEADER AUDIT → HEALPIX VALIDATION → NORMALIZED NUMERICAL ASSET → WEB DISPLAY DERIVATIVE → RUNTIME QUERY / RENDER`

The raw FITS is never modified. The display PNG is never used for numerical lookup.

## Environment

Pinned local environment:

- Python 3.13
- Astropy 7.1.0
- healpy 1.18.1
- NumPy 2.3.2
- Pillow 11.3.0

The environment and raw cache are excluded from Git through `.planck-venv/` and `.planck-cache/`.

## Reproduction

From `PCS_OBSERVATORY/`:

```sh
.planck-venv/bin/python scripts/planck/planck_pipeline.py audit cmb-smica-pr3
.planck-venv/bin/python scripts/planck/planck_pipeline.py fields cmb-smica-pr3
.planck-venv/bin/python scripts/planck/planck_pipeline.py smica-p0 cmb-smica-pr3
```

The manifest locks the exact filename, source/mirror URLs, byte count, checksum, release, Nside, Npix, ordering, coordinates, units, and field list.

## Transform record

1. Read source-native NESTED HEALPix fields independently: `I_STOKES` (field 0), `TMASK` (3), `I_STOKES_INP` (5), and `TMASKINP` (8).
2. Require `NPIX = 12 × NSIDE²`, `NSIDE = 2048`, `ORDERING = NESTED`, and `COORDSYS = GALACTIC` before promotion.
3. Downgrade each field from Nside 2048 to Nside 256 using `healpy.ud_grade`, NESTED-to-NESTED mean aggregation.
4. Preserve temperatures as distinct float32 little-endian arrays.
5. Preserve each mask as an independent fractional-coverage array encoded to uint8 (`round(fraction × 255)`).
6. Generate a Galactic equirectangular display derivative from the numerical temperature field. TMASK coverage supplies alpha.
7. Generate 2048×1024 desktop/laptop and 1024×512 mobile display textures.
8. Record every output byte count and SHA-256 in `layer.json`.
9. Runtime query maps Galactic or ICRS direction to an Nside-256 NESTED pixel and reads the numerical arrays directly.

No RING/NESTED reorder occurs in P0. No fabricated Cartesian position or radial CMB shell is generated.

## Coordinate contract

- Scientific master: Galactic angular coordinates.
- User input: Galactic `l/b` or ICRS `RA/Dec`.
- Display ray: existing Cesium world/ICRS direction transformed to Galactic in the GPU shader.
- Radial distance: not part of the Planck numerical product.

The ICRS-to-Galactic matrix is shared by numerical query validation and renderer orientation logic. Native scientific coordinates remain unchanged.

## Storage and rollback

- Raw FITS: ignored immutable cache, approximately 2.01 GB.
- Git runtime payload: approximately 13 MB, comprising numerical arrays, two display textures, and metadata.
- Rollback: revert the local checkpoint; raw cache remains untouched.
- No object storage or production deployment was changed.

## Failure gates

Promotion stops when any of the following fails:

- source size or SHA-256 mismatch;
- FITS cannot be opened;
- Nside/Npix invariant failure;
- unexpected ordering or coordinate frame;
- missing required columns;
- output byte length or checksum mismatch;
- orientation-anchor mismatch;
- runtime query or renderer lifecycle failure.
