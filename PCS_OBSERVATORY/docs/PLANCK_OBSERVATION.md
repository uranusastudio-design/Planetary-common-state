# Planck Observation

Status: local scientific candidate. Ready state must remain **NOT FROZEN** until human visual and scientific acceptance.

## Scope

`PLANCK OBSERVATION` is an observer-centred scientific sky-data layer, not a decorative background and not a nearby Euclidean object. It is divided into CMB, frequency maps, Galactic/astrophysical components, and cosmology products.

The pre-existing Phase 4F point field remains separately documented as a deterministic synthetic/representative CMB visualization. Planck observation products do not silently inherit or overwrite that provenance.

## Release policy

- PR3 supplies the selected legacy CMB component-separation products, released spectra, and parameter-chain products.
- PR4/NPIPE supplies the selected improved frequency-map family.
- Every layer carries its own release. The UI must never say only “Planck latest”.

## Runtime architecture

- FITS/HEALPix source master: immutable, external/raw cache, checksum locked.
- Numerical runtime: multi-resolution NESTED HEALPix scalar chunks retaining pixel index, NSIDE, source units, mask state, and source checksum.
- Rendering: independently coloured point/texture derivative with explicit display stretch.
- Inspection: a picked sky direction resolves to numerical HEALPix data; it never reads an RGB colour.
- Observable Universe relation: angular Planck observation is observed/component-separated; radial last-scattering placement is model-derived.

## Current scientific products

Candidate ingestion covers:

- PR3 SMICA, Commander, NILC, SEVEM I/Q/U products and their source-product masks after header validation.
- PR4/NPIPE 30, 44, 70, 100, 143, 217, 353, 545, and 857 GHz frequency maps.
- PR3 thermal-dust and synchrotron candidates.
- Official PR3 TT, TE, and EE numerical spectra.
- Official Planck 2018 base-LambdaCDM chain summary for `plikHM TTTEEE + lowl + lowE + lensing`.

Product promotion is per file/field. A manifest entry is not equivalent to a downloaded, validated, or runtime-integrated layer.

## Polarization

Q and U are Stokes parameters in the coordinate/convention recorded by the source FITS header. They are not labelled magnetic-field direction. PCS does not currently claim a direct Planck E/B field. Any future Q/U -> E/B transformation must be labelled `PCS-DERIVED FROM PLANCK Q/U` and document spin-2 transform, lmax, mask treatment, and E/B leakage.

## Masks and inpainting

Invalid/UNSEEN pixels are explicit null/masked states, never zero-temperature values. Confidence, point-source, Galactic, and inpainting masks are separate fields/products. A pixel may be component-separated yet masked; an inpainted value is statistically reconstructed and is never labelled direct measurement.

## Frequency interpretation

Frequency channels are mixed sky emission. Low frequencies provide synchrotron/low-frequency foreground context; CMB-sensitive channels contain CMB plus foregrounds; high frequencies provide thermal-dust/Galactic-ISM context. None is presented as a pure component.

## Lensing, SZ, CIB and advanced products

These remain product-specific gates. Lensing is a CMB lensing reconstruction, not a direct dark-matter photograph. SZ catalogue records remain separate from map products. CIB remains separate from Galactic thermal dust. No unavailable distance or B-mode detection is fabricated.

## Citations and authority

- ESA Planck Legacy Archive / ESA Science Data Centre — authoritative product source.
- Planck Collaboration, 2018/2020 legacy release papers and explanatory supplement, product-specific citations retained in normalized metadata.
- HEALPix/healpy — offline FITS and spherical pixel processing.

## Acceptance boundary

Technical completion requires source checksums, FITS header audit, deterministic numerical residual tests, orientation checks, mask checks, interaction cycles, responsive screenshots, and zero required console/network failures. Human acceptance is a separate gate and does not occur automatically after build success.
