# DS-SOUTH-OBSERVATORY-05A — MWA GLEAM-X DR2 observation nights
Local candidate, 2027-01-01 Asia/Taipei. Base main: 59767b61d5414fd3c7f35d60c24506f3aeb74552 (black-hole regression closure, deployed). Separate product from DS-SOUTH-05 catalogue ingress HOLD.

## Scientific source and rights
Ross et al. (2024), *GaLactic and Extragalactic All-sky Murchison Widefield Array eXtended (GLEAM-X) survey II: Second Data Release*, PASA 41 e054. DOI https://doi.org/10.1017/pasa.2024.57. Publisher PDF HTTP 200; SHA256 f2205ee635c40a01e964707a3dddc8dff447fb00e1a59dd10c08304d741bb382. Table A1 pp. 12–13; §2 defines HA=0 h, ±1 h. Article CC BY 4.0 (credit Ross et al., Cambridge University Press on behalf of the Astronomical Society of Australia). PCS normalizes Table A1 only. No data from an unverified catalogue response.

28 night dates 2020-09-28–2020-10-25, total observing hours 253.9, 7 source asterisk marks associated with high ionospheric activity. Independent Poppler and PyMuPDF extractions matched all 112 cells, including signs, decimal precision and asterisks. Duration is per observing night, not per-source exposure; HA is fixed hour angle, not RA; the drift scan covers a changing RA. No absolute start/end timestamps/time zones in Table A1 and no inferred position, spectrum, flux, temperature or distance. Unmarked nights are not certified clean. Published survey frequency 72–231 MHz (20 bands); source-finding wideband 170–231 MHz. The published 624,866 component catalogue is context only, with zero actual catalogue rows admitted. VizieR VIII/113 schema and bounded cone query remain inaccessible (404, earlier 503; Harvard redirect loop); the published observation-night summary is a different product, not a substitute for the catalogue.

## Interface and change boundary
Deep Space → MWA link after VLT/MUSE and before black-hole atlas, in en/zh-TW/ja/ko. A standalone responsive observation table and bar indicator, 28/7 night filter, exact source links and failure/retry. Existing viewer, physical routing, Cartography, Earth, frozen laboratories, published black-hole catalogue data unchanged. No live backend, no new viewer. The Deep Space navigation change is recorded in the existing hash-chain rebaseline and uses a content-derived cache token.

## Reproduce
Obtain the exact publisher PDF from the source direct URL recorded in the JSON. Verify SHA-256. From PCS_OBSERVATORY:
```sh
python3 scripts/deep-space/build-mwa-dr2-observing-nights.py --pdf /path/to/publisher.pdf --out mwa-observations/data/gleam-x-dr2-observing-nights.json
node --check mwa-observations/mwa.js
node --test mwa-observing-nights.test.mjs deployment-closure-coverage.test.mjs
```
Full-suite and isolated-browser evidence retained separately. Do not release this new stage until its acceptance is complete and publication is separately authorized. Catalogue source access remains a separate gate.
