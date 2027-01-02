# DS-SOUTH-09B — ESO calibrated APEX observational products
2027-01-03 Asia/Taipei. Scoped release: ESO public, source-validated index and complete one-dimensional spectra. MPIfR post-2022 products excluded while independent access and redistribution terms are unconfirmed.

- Source: ESO TAP ObsCore asynchronous query; independent grouped count, exact query and original CSV in source/.
- 1117 unique product rows before 2027-01-02 UTC: 253 spectra (88 ALLSMOG + 165 BAT AGN) and 864 cube index rows (858 SEDIGISM + 5 ALCOHOLS + 1 CONCERTO). Products are not unique objects or independent observations.
- 253 original FITS spectra, 21,364 native channels, one original NaN flux retained as null. Original FREQ in GHz, FLUX and ERR in original mJy or Jy. All 506 HDU DATASUM checks pass; CHECKSUM keywords absent. No detection, interpolation, recalibration or spectral-frame conversion.
- Full cubes estimate ~2.1 TB; not mirrored. All 864 indexed with original source IDs and download links, bounded center cutout links use ESO SODA. Two representative source cutouts are retained with original returned bytes and checked WCS/error layers; these are not full cubes. The previously acquired full Orion product is represented by selected source samples and its exact FITS header blocks, plus an official source download; in-band extreme values remain a quality issue, clearly labelled.
- All five ESO data release descriptions permit CC BY 4.0 redistribution with attribution and retention of headers. See data/catalogue-manifest.json and on-page credits. The original full 3D FITS not mirrored; source cutout FITS as returned, not a substitute for original full cube.
- No MPIfR, synthetic, or unauthorized measurements.

## Reproducible local checks
From this directory:
```
python -m pip install astropy numpy
python tools/extract_catalogue.py
node tools/check-catalogue-browser.cjs  # CHROMIUM points to real browser; Playwright installed
node tools/check-preview.cjs
# earlier Orion complete input (at official source URL):
python tools/check_data.py /path/to/ADP.2025-10-10T09:56:12.681.fits
```
The three Orion `*.header.fits` files are exact **header-only** byte extracts. Programme IDs in release narrative and FITS are preserved independently; no equivalence assumed. The ESO archive DOI is 10.18727/archive/103. See data/orion.json for exact SHA, masks and scientific limitations.

To resume the archive query, copy tools/fetch_async_catalogue.py and tools/fetch_async_counts.py to an empty scratch directory and run them there; source rows must reconcile independently with counts before updating the release. Do not use these query scripts to change the deployed snapshot automatically.
