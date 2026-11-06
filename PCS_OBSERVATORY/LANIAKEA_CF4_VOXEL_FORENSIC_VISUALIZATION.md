# CF4 Laniakea Watershed — Source-Voxel Forensic Visualization

## Scope

This isolated acceptance page renders every CF4 BoA voxel whose scalar label equals `1`. It loads no CF2 groups or velocity, galaxies, compact/transient objects, search overlays, anchors, other watersheds, or Local Cosmic Web layers.

## Evidence classification

- **Fact:** the FITS primary array is `128 × 128 × 128`, `BITPIX=-64`, and contains `4,079` cells equal to label `1`.
- **Adapter definition:** PCS interprets the array as an x-fastest Supergalactic Cartesian cube spanning `−500 … +500 Mpc/h`, with isotropic `7.8125 Mpc/h` cells and centers at `(index + 0.5) × spacing − 500`.
- **Limitation:** the FITS header has no WCS keywords. Physical origin, spacing, axes and units are supplied by the versioned CF4 PCS source contract, not self-described by the FITS header.
- **Calculation result:** covariance, PCA, radial statistics and six-neighbor connectivity below are computed from all 4,079 source-supported voxel centers.
- **Human review:** visual/scientific acceptance remains pending.

## Source and grid contract

- Archive: `CF4_new_128-z008_watersheds-fits.zip`
- FITS: `CF4_new_128-z008_BoA.fits`
- Archive SHA-256: `9056733ac715cb59622039703afeda096e88a54c6bb977d8c17166eb4ae1c5cc`
- FITS SHA-256: `cc7cbb218dc6fcbe1b9ea5cbf46d7dd191a07b059c5b3cd14cd5d1ae6475a706`
- Dimensions: `128 × 128 × 128`
- Storage order: x-fastest, then y, then z
- Frame: Supergalactic Cartesian (`SGX`, `SGY`, `SGZ`)
- Unit: `Mpc/h`
- Origin: `[−500, −500, −500] Mpc/h`
- Cell spacing: `7.8125 Mpc/h`, isotropic
- Cell-center convention: `(index + 0.5) × 7.8125 − 500 Mpc/h`
- Membership: BoA scalar value exactly equals watershed label `1`
- Source/render count: `4,079 / 4,079`

## Full numerical audit

### Bounds and centroid

| Quantity | SGX | SGY | SGZ | Unit |
|---|---:|---:|---:|---|
| Minimum | −136.718750 | −152.343750 | −50.781250 | Mpc/h |
| Maximum | +136.718750 | +42.968750 | +183.593750 | Mpc/h |
| Span | 273.437500 | 195.312500 | 234.375000 | Mpc/h |
| Centroid | −28.416317 | −35.956845 | +94.400244 | Mpc/h |

Radial distance from the Supergalactic origin: minimum `6.765823`, median `120.208457`, maximum `227.067057 Mpc/h`. This is not a fixed-radius shell.

### Covariance matrix `(Mpc/h)²`

```text
[ 1639.571562  -232.325431  -250.730305 ]
[ -232.325431  1288.384440 -1337.314979 ]
[ -250.730305 -1337.314979  3170.289208 ]
```

### PCA

| Axis | Eigenvalue | σ | Unit vector in SGX/SGY/SGZ | Projection extent |
|---|---:|---:|---|---:|
| 1 | 3870.577974 | 62.213969 | `[−0.052437, −0.455527, +0.888676]` | 268.851332 Mpc/h |
| 2 | 1724.874866 | 41.531613 | `[−0.960532, +0.266448, +0.079902]` | 273.259870 Mpc/h |
| 3 | 502.792370 | 22.423032 | `[+0.273184, +0.849412, +0.451520]` | 130.803327 Mpc/h |

Standard-deviation axis ratios: `1 : 0.667561 : 0.360418`. Principal projection extent ratios: `1 : 1.016398 : 0.486527`.

Six-neighbor grid connectivity is recorded in the generated JSON. It is a voxel-adjacency calculation, not a claim that the watershed is a set of separate physical objects.

## Source → runtime integrity

- Source → normalized: identity
- Normalized → runtime: one uniform linear multiplier, `1 × 10⁶ scene units/(Mpc/h)`
- Sampling / smoothing / interpolation: `NONE`
- Synthetic points: `0`
- Spherical projection / fixed radius: `NONE`
- Source-to-normalized max error: `0 Mpc/h`
- Runtime round-trip max error: `0 Mpc/h`
- Direction max error: `0 rad`
- Pairwise distance max error after removing the common display multiplier: `0 Mpc/h`
- All `8,317,081` unordered voxel pairs preserve one common scale factor.

## Morphology result

**Calculation result:** the raw watershed is non-spherical, triaxial and flattened. The shortest PCA standard-deviation axis is about `36%` of the longest; the shortest principal projection extent is about `49%` of the longest. Signed-axis and isometric renders show an asymmetric, curved volume rather than a sphere or fixed-radius shell.

**Limitation:** `7.8125 Mpc/h` spacing is coarse. The data support a meaningful non-spherical basin morphology, but do not support a smooth fine-resolution boundary. No mesh, hull or smoothing is introduced.

## Acceptance artifacts

- Numerical JSON: `assets/deep-space/local-cosmic-web/laniakea-watershed-forensic.json`
- `01-plus-sgx.png`
- `02-minus-sgx.png`
- `03-plus-sgy.png`
- `04-minus-sgy.png`
- `05-plus-sgz.png`
- `06-minus-sgz.png`
- `07-isometric.png`
- `08-voxel-spacing-closeup.png`

The close-up temporarily draws wireframe cells around a small set of actual neighboring voxels to verify orientation and spacing. It is debug geometry only and is removed for every overview; the underlying 4,079-point collection is unchanged.

## Status

**LANIAKEA WATERSHED MORPHOLOGY CONFIRMED**

**READY FOR HUMAN REVIEW**

**NOT FROZEN**
