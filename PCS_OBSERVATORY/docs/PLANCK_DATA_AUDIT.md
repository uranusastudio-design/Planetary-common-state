# Planck Observation Data Audit — PR3 SMICA P0

Status: `PCS DATA + RENDERER EXISTS / HUMAN REVIEW PENDING`
Scope: SMICA CMB temperature plus confidence/inpainting support only.
Local candidate; not pushed, deployed, frozen, or scientifically accepted.

## Authoritative product

- Mission: Planck.
- Release: PR3 / 2018 Legacy Release.
- Product: SMICA full-mission component-separated CMB map.
- Exact filename: `COM_CMB_IQU-smica_2048_R3.00_full.fits`.
- ESA source: `https://pla.esac.esa.int/pla/aio/product-action?MAP.MAP_ID=COM_CMB_IQU-smica_2048_R3.00_full.fits`.
- Public mirror used for byte-range retrieval: `https://irsa.ipac.caltech.edu/data/Planck/release_3/all-sky-maps/maps/component-maps/cmb/COM_CMB_IQU-smica_2048_R3.00_full.fits`.
- ESA component-map dataset DOI: `10.5270/esa-vd7b5dh`.
- Downloaded size: `2,013,312,960 bytes`.
- Measured SHA-256: `60952c645eb33d151905ddf5837477e15ca02a3261feca4ceca3c3feece4f9ac`.
- Immutable raw cache: `PCS_OBSERVATORY/.planck-cache/raw/COM_CMB_IQU-smica_2048_R3.00_full.fits` (Git-ignored; not a deployment asset).

The product is not labelled `RAW OBSERVATION`. Its correct P0 semantics are `PLANCK OBSERVATION SOURCE` and `OBSERVATION-DERIVED / COMPONENT-SEPARATED CMB PRODUCT`.

## FITS and HEALPix audit

HDU 1 is a HEALPix binary table with:

- `PIXTYPE = HEALPIX`
- `NSIDE = 2048`
- `NPIX = 50,331,648 = 12 × 2048²`
- `ORDERING = NESTED`
- `COORDSYS = GALACTIC`
- `POLCCONV = COSMO`
- `BAD_DATA = -1.6375e30`
- Temperature units: `K_CMB`

Verified columns are `I_STOKES`, `Q_STOKES`, `U_STOKES`, `TMASK`, `PMASK`, `I_STOKES_INP`, `Q_STOKES_INP`, `U_STOKES_INP`, `TMASKINP`, and `PMASKINP`. P0 reads only `I_STOKES`, `TMASK`, `I_STOKES_INP`, and `TMASKINP`; polarization is not implemented by this checkpoint.

HDU 2 contains `INT_BEAM` and `POL_BEAM`. Beam analysis is outside P0.

## Mask evidence

Native source counts:

| Field | Value 1 | Value 0 | Interpretation retained by PCS |
|---|---:|---:|---|
| `TMASK` | 42,399,813 (84.240860%) | 7,931,835 (15.759140%) | Confidence support; masked regions are not rendered as equally supported observation |
| `TMASKINP` | 49,572,744 (98.492193%) | 758,904 (1.507807%) | Inpainting-support field; reconstructed handling remains separate |

`TMASK` and `TMASKINP` are not interchangeable. `I_STOKES` and `I_STOKES_INP` are also separate numerical fields. A numerical value outside `TMASK` is reported with the mask qualification rather than promoted to validated sky coverage.

## PCS numerical runtime asset

Runtime directory: `assets/deep-space/planck/derived/cmb-smica-pr3-i_stokes/`.

The runtime numerical representation is a documented downgrade, not the source master:

- Nside: 256.
- Npix: 786,432.
- Ordering: NESTED.
- Coordinates: Galactic.
- Temperature: float32 little-endian.
- Masks: uint8 fractional coverage after downgrade.

| Asset | Bytes | SHA-256 |
|---|---:|---|
| `temperature.f32` | 3,145,728 | `d149dd1427746d6bfbb5db52ecd774d37d563bf080d34702fdfc37fb98eb8820` |
| `temperature-inpainted.f32` | 3,145,728 | `b2fb404b5ae5acc60e8c64f942163a51068b53b464808fb4421507d056beaf42` |
| `tmask.u8` | 786,432 | `42bec4e313580e789f46bc9962cf08c03323f3ddecb89a127131bf39a84d2552` |
| `tmaskinp.u8` | 786,432 | `c14e6b0328809f2f807e53e4622197246a03836817b75a76db80879ab003379e` |

Display-only derivatives:

- `smica-tmask-2048.png`: 4,356,245 bytes; SHA-256 `ae073c1356a552b23beb85817fd86bca72b6eff073bd2f602264969a3b823e43`.
- `smica-tmask-1024.png`: 1,367,012 bytes; SHA-256 `aba45493a6ea09dfb4f0bbfd3326254bdf7dec182ac0e8aa1414554c5dc6161f`.

These PNG files encode display colour and TMASK opacity only. They are forbidden as scientific lookup sources.

## Fidelity boundary

- `I_STOKES`: `OBSERVATION-DERIVED / COMPONENT-SEPARATED`.
- `I_STOKES_INP`: `RECONSTRUCTED` where inpainting support requires that distinction.
- `TMASK` and `TMASKINP`: `OBSERVED / VALIDITY SUPPORT PRODUCT`.
- GPU PNG textures: `VISUALIZATION DERIVATIVE / NOT SCIENTIFIC MASTER`.
- Existing Phase 4F CMB point field: `REPRESENTATIVE / SYNTHETIC / NOT PLANCK OBSERVATION`.

## Known limitations

- SMICA is a component-separation result, not a direct detector image.
- Component separation can retain foreground residuals and correlated noise.
- The browser numerical asset is Nside 256; it does not claim native-pixel precision.
- Masked and partially covered downgraded pixels require mask-aware interpretation.
- Polarization, frequency maps, foreground components, lensing, SZ, spectra, and cosmological parameters are outside this P0 checkpoint.
- Automated validation does not replace human scientific acceptance.
