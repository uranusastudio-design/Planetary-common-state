# Planck Observation Data Audit

Status: local candidate audit, 2026-08-30. Not deployed. Not frozen.

## Scientific boundary

- **OBSERVED / CALIBRATED MAP PRODUCT:** Planck frequency maps.
- **COMPONENT-SEPARATED FROM OBSERVATIONS:** PR3 SMICA, Commander, NILC, and SEVEM CMB products.
- **ASTROPHYSICAL COMPONENT RECONSTRUCTION:** thermal-dust and synchrotron products.
- **PLANCK DATA PRODUCT / DERIVED STATISTICAL OBSERVABLE:** released TT, TE, and EE spectra.
- **MODEL-INFERRED:** cosmological parameters, always with model, likelihood, and data combination.
- **REPRESENTATIVE / SYNTHETIC:** the pre-existing PCS Phase 4F CMB point field. It is retained and must never be relabelled as Planck observation.

The authoritative source is the ESA Planck Legacy Archive (PLA). The IRSA Planck mirror is used only to audit public directory inventory and advertised byte scale when the ESA download endpoint omits `Content-Length`. ESA/ESDC also published PR3 frequency maps as IVOA HiPS; the public CDS mirror supplies float32 FITS true-value tiles when the historical ESA HiPS master URL is unavailable.

## Storage findings

PCS Observatory is currently a static GitHub Pages application. Git LFS is not installed/configured. Existing project policy directs large scientific assets to object storage. Full-resolution Planck FITS files are therefore immutable local-cache inputs, not Git or initial-page assets.

Pipeline: ESA source -> ignored raw cache -> SHA-256 -> FITS/header audit -> HEALPix validation -> normalized metadata -> loss-controlled web products -> numerical pixel index -> runtime.

## P0/P1/P2/P3 policy

- **P0:** required candidate runtime and scientific validation.
- **P1:** important comparison/component product after P0 is stable.
- **P2:** advanced analysis/archive product; provenance retained, not normal runtime.
- **P3:** intentionally excluded from runtime.

The machine-readable inventory is `assets/deep-space/planck/product-manifest.json`. Every integrated file must replace `expectedSha256: null` with its measured digest and replace header fields marked `HEADER_AUDIT_PENDING` with values read from the FITS file.

## Frequency maps

| Priority | Release | Official filename | Instrument / channel | Advertised size | Fields | Units | Native frame | Runtime decision |
|---|---|---|---|---:|---|---|---|---|
| P0 | PR4/NPIPE | `LFI_SkyMap_030_1024_R4.00_full.fits` | LFI 30 GHz | 480 MB | header audit pending | header audit pending | Galactic | ingest |
| P0 | PR4/NPIPE | `LFI_SkyMap_044_1024_R4.00_full.fits` | LFI 44 GHz | 480 MB | header audit pending | header audit pending | Galactic | ingest |
| P0 | PR4/NPIPE | `LFI_SkyMap_070_1024_R4.00_full.fits` | LFI 70 GHz | 480 MB | header audit pending | header audit pending | Galactic | ingest |
| P0 | PR4/NPIPE | `HFI_SkyMap_100_2048_R4.00_full.fits` | HFI 100 GHz | 1.9 GB | header audit pending | header audit pending | Galactic | ingest |
| P0 | PR4/NPIPE | `HFI_SkyMap_143_2048_R4.00_full.fits` | HFI 143 GHz | 1.9 GB | header audit pending | header audit pending | Galactic | ingest |
| P0 | PR4/NPIPE | `HFI_SkyMap_217_2048_R4.00_full.fits` | HFI 217 GHz | 1.9 GB | header audit pending | header audit pending | Galactic | ingest |
| P0 | PR4/NPIPE | `HFI_SkyMap_353_2048_R4.00_full.fits` | HFI 353 GHz | 1.9 GB | header audit pending | header audit pending | Galactic | ingest |
| P0 | PR4/NPIPE | `HFI_SkyMap_545_2048_R4.00_full.fits` | HFI 545 GHz | 576 MB | header audit pending | header audit pending | Galactic | ingest |
| P0 | PR4/NPIPE | `HFI_SkyMap_857_2048_R4.00_full.fits` | HFI 857 GHz | 576 MB | header audit pending | header audit pending | Galactic | ingest |

PR4/NPIPE full frequency maps remain the P0 archive-ingestion target. For the web candidate, all nine PR3 frequency products use ESA-created HiPS mirrored by CDS: the products have Galactic coordinates, FITS float32 numerical tiles, progressive LOD, and source-product identity. This avoids a multi-gigabyte initial download without presenting PR3 as PR4. The UI states `PR3`; it does not say “latest”.

PCS caches a deterministic 1024×512 numerical CAR derivative, then samples that into Nside 64 NESTED scalar chunks. This resampled runtime is not the source master. The authoritative master remains the source-native HEALPix/HiPS product. Nine runtime layers total about 32 MiB and every pixel query reads scalar chunks, not PNG/RGB.

## CMB component separation

| Priority | Release | Official filename | Method | Advertised size | Expected native resolution | Decision |
|---|---|---|---|---:|---|---|
| P0 | PR3 | `COM_CMB_IQU-smica_2048_R3.00_full.fits` | SMICA | 1.9 GB | verify header; nominal Nside 2048 | default candidate |
| P0 | PR3 | `COM_CMB_IQU-commander_2048_R3.00_full.fits` | Commander | 1.5 GB | verify header; nominal Nside 2048 | comparison |
| P0 | PR3 | `COM_CMB_IQU-nilc_2048_R3.00_full.fits` | NILC | 1.5 GB | verify header; nominal Nside 2048 | comparison |
| P0 | PR3 | `COM_CMB_IQU-sevem_2048_R3.00_full.fits` | SEVEM | 1.9 GB | verify header; nominal Nside 2048 | comparison |

Temperature, Q, U, confidence masks, and inpainting-related fields are not assumed from filenames. They are promoted only after HDU/header audit. Masked and inpainted pixels remain separate runtime states.

## Astrophysical components

| Priority | Release | Official filename/product | Component | Advertised size | Decision |
|---|---|---|---|---:|---|
| P0 | PR3 | `COM_CompMap_IQU-thermaldust-gnilc-varres_2048_R3.00.fits` | thermal dust | 1.9 GB | ingest after header audit |
| P0 | PR3 | `COM_CompMap_QU-synchrotron-commander_2048_R3.00_full.fits` | synchrotron Q/U | 384 MB | ingest after header audit |
| P1 | product-specific | Commander component products | free-free, CO, AME | audit exact HDUs/products | do not merge |
| P1 | product-specific | Planck CIB products | CIB | audit exact product/release | keep distinct from Galactic dust |
| P1 | PR3/PR4 product-specific | lensing potential/reconstruction | CMB lensing | audit exact map/normalization | never label direct dark matter map |
| P2 | catalog | Planck SZ catalogue | SZ clusters | n/a | separate catalogue architecture |
| P3 | literature/model dependent | ISW | ISW | n/a | no runtime until an official suitable product is verified |

## Spectra and cosmology

P0 released numerical files:

- `COM_PowerSpect_CMB-TT-full_R3.01.txt`
- `COM_PowerSpect_CMB-TE-full_R3.01.txt`
- `COM_PowerSpect_CMB-EE-full_R3.01.txt`
- baseline `base-LambdaCDM`, `plikHM TTTEEE + lowl + lowE + lensing` parameter product/chain metadata.

The importer must retain the released multipole range, columns, units, error fields, and whether the quantity is `C_l` or `D_l`. No decorative curve or hand-transcribed parameter is accepted.

## Web-size estimate

Raw P0 maps exceed 10 GB. The initial candidate target is a multi-resolution HEALPix hierarchy with scalar `float32` numerical tiles and separately generated GPU display textures. A single complete Nside 256 scalar field is about 3 MiB before compression; Nside 512 is about 12 MiB. Runtime promotion limits and exact derived sizes will be recorded after generation, not guessed as completed facts.

## Known audit limitations

- ESA serves the tested full-FITS endpoints with chunked transfer and no reliable `Content-Length`; directory-advertised sizes above are inventory estimates until local download completes.
- The historical `skies.esac.esa.int` HiPS master URLs returned 404 during this audit. CDS public mirrors were reachable and expose FITS true-value tiles. Production uses cached PCS derivatives and does not depend on either service per visit.
- Exact fields, beams, units, masks, ordering, and coordinate keywords remain `待核對` until FITS headers are parsed.
- Free-free, CO, CIB, lensing, SZ, and chain filenames require product-family-specific ESA inventory verification before download.
- No Planck layer is scientifically accepted merely because a rendered all-sky image resembles a CMB map.
