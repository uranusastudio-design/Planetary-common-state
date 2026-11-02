# Track A Phase 3E — Magellanic observational-data audit

Status: **HOLD — SOURCE AND RENDERER CONTRACT INCOMPLETE**

## Observation and current implementation

- **【事實】** The deployed Phase 3C asset is ESA multimedia image 445418, a 1920×1920 Gaia EDR3 stellar-density composite distributed under CC BY-SA 3.0 IGO / ESA terms.
- **【事實】** Its admitted JPEG has no machine-verifiable WCS, projection, calibrated pixel scale or per-pixel uncertainty product.
- **【觀察】** Runtime uses the image only in a labeled reference panel. The two source-backed LMC/SMC center anchors remain separate representative navigation points.
- **【限制】** The image cannot define a celestial footprint, depth, bridge volume, morphology, motion or individual-object position.

## Candidate source audit

MAST's Magellanic Cloud Planetary Nebulae archive provides calibrated HST/STIS and WFPC2 FITS products and calibration reference files. This is authoritative, versioned observational data and FITS can carry calibrated celestial metadata. However:

1. it consists of narrow targeted pointings rather than a validated whole-LMC/SMC survey mosaic;
2. the present PCS renderer has no FITS/WCS celestial-raster ingestion path for this product family;
3. no bounded transform has yet established a common projection, bandpass treatment, mosaic footprint, uncertainty display and redistribution manifest.

Therefore it does not pass the Phase 3E whole-system coverage and renderer contract. It is recorded as a viable future source family, not imported as a misleading Magellanic morphology layer.

## Decision

- Selected target: **none**.
- New Track A coverage: **none**.
- Existing Gaia image mode: `REFERENCE_ONLY · NOT WCS-CALIBRATED`.
- Existing LMC/SMC representative distances remain center-anchor distances only and never propagate to members.
- No fabricated depth, morphology, bridge volume, individual-star placement or motion was added.

## Sources

- ESA Gaia reference image: <https://www.esa.int/ESA_Multimedia/Images/2020/12/Gaia_s_view_of_the_Milky_Way_s_neighbouring_galaxies>
- MAST Magellanic Cloud Planetary Nebulae calibrated FITS access: <https://archive.stsci.edu/hst/mcpn/obs_ftp.html>
- Phase 3C source contract: `assets/deep-space/magellanic-system/source-contract.json`

## Remaining requirement for GO

A future GO requires one admitted wide-area calibrated product with explicit rights, WCS/projection/frame, observation epoch, bandpass, calibration and uncertainty, plus a tested celestial-raster renderer that preserves those semantics.
