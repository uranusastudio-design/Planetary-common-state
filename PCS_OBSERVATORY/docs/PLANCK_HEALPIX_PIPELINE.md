# Planck HEALPix Pipeline

Status: local candidate. Not deployed. Not frozen.

## Contract

`ESA source -> download -> immutable raw FITS cache -> SHA-256 -> FITS header audit -> HEALPix validation -> normalized metadata -> derived web assets -> numerical index -> runtime`

Raw FITS files live in `.planck-cache/raw/`, which is excluded from Git and deployment. The pipeline does not write into a source FITS file.

## Reproducible environment

```sh
uv venv .planck-venv --python 3.13
uv pip install --python .planck-venv/bin/python -r scripts/planck/requirements.lock
```

The lock currently selects Astropy 7.1.0, healpy 1.18.1, NumPy 2.3.2, and Pillow 11.3.0.

## Master and web representations

- Master science representation: source-native HEALPix FITS, immutable local cache.
- Numerical web representation: scalar HEALPix levels in NESTED ordering, chunked independently from display color.
- Display representation: derived equirectangular preview for GPU upload. It is not the science lookup source.
- Pixel queries: map sky direction to HEALPix pixel and read the numerical chunk; never sample RGB.

The raw-FITS component pipeline can emit Nside 16, 32, and 64. The nine-frequency HiPS candidate currently deploys Nside 64 numerical chunks derived from a deterministic Galactic CAR FITS intermediate supplied by CDS hips2fits from ESA-created PR3 HiPS. This is deliberately bounded and is not a claim of native Nside 1024/2048 browser resolution. Native NSIDE, ordering, coordinates, source checksum, units, field identity, HiPS identity, and transformation method remain in `layer.json`.

## Masking and precision

HEALPix `UNSEEN`, non-finite values, and invalid source pixels become explicit `null` numerical values. They are not converted to zero. Derived values are serialized as float32-compatible numbers; validation must compare them to the identically downgraded source field and record max/mean residual.

## Orientation

Display previews use Galactic longitude +180 to -180 from left to right and north Galactic pole up. Runtime orientation acceptance additionally requires known-structure checks for the Galactic plane, Galactic centre, Magellanic foreground context, and both Galactic poles.

## E/B policy

This pipeline does not currently derive E/B. Any future E/B product generated from Q/U must use an explicit spin-2 spherical harmonic transform, record healpy/HEALPix version, NSIDE, lmax, mask treatment, and leakage limitations, and carry `PCS-DERIVED FROM PLANCK Q/U`.
