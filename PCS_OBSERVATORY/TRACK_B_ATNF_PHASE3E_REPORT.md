# Track B Phase 3E — ATNF v2.8.1 integration audit

Status: **BOUNDED PRODUCT CHANGE IMPLEMENTED; LOCAL QA PASS**

## Source and snapshot

- **【事實】** Local dataset: `pcs-ct-atnf-pulsars-v1`.
- **【事實】** Source version recorded by the snapshot: ATNF Pulsar Catalogue v2.8.1 via the NASA HEASARC mirror.
- **【事實】** Retrieval timestamp: 2026-08-30T15:43:24.367Z.
- **【計算結果】** Local JSON SHA-256: `3f166ae42766411cac3088faf0c6352289ba617fe13cd4f9871e6f1ad0d9cd1a`.
- **【限制】** This fixed local snapshot is not asserted to equal the current upstream ATNF catalog.

## Reproducible eligibility

Rule: stable normalized ID/name; finite RA/Dec; `0 ≤ RA < 360`; `−90 ≤ Dec ≤ 90`.

- Total: 4,393
- Angular eligible: 4,393
- Excluded: 0
- Duplicate normalized IDs: 0
- Duplicate canonical names: 0

## Classification counts

- Catalog pulsar: 3,551
- Millisecond pulsar: 817
- Magnetar subset: 25
- UNKNOWN source class: 0

These are retained catalog classes. The magnetar subset is not an independent magnetar-catalog validation, and the ATNF catalog is not promoted to a complete neutron-star census.

## Distance quality

- DM model-derived distance: 4,275
- `LITERATURE` value with method unresolved in the normalized snapshot: 44
- No distance: 74
- Independently supported exact physical Focus: 0

DM-derived distance is not a direct geometric measurement. Existing physical-model points remain contextual `POSITION_3D_MODEL_DERIVED`; exact Focus is now prohibited. Literature values whose original method is not machine-readable remain unapplied.

## Released bounded change

1. Add a visible four-language ATNF eligibility/classification/distance-quality summary when ATNF and Pulsar or Magnetar are selected.
2. Preserve 4,368 ordinary pulsar and 25 magnetar angular rendering, filtering and search.
3. Disable exact Focus for model-derived DM placement while retaining model-derived context.
4. Preserve HEASARC RASSCNDINS 4/4, `RX J1308.8+2127` CANDIDATE and UNKNOWN distance behavior.

## Sources

- ATNF Pulsar Catalogue documentation: <https://www.atnf.csiro.au/research/pulsar/psrcat/psrcat_help.html>
- NASA HEASARC ATNFPULSAR mirror: <https://heasarc.gsfc.nasa.gov/W3Browse/all/atnfpulsar.html>
- Manchester et al. 2005, AJ 129, 1993–2006.

## Limitations

- Per-record original reference codes and position epochs are not retained by this normalized snapshot.
- DM-model uncertainty cannot be represented as a single geometric error bar.
- Catalog inclusion is not independent PCS astrophysical confirmation.

## Local verification

- Deterministic/scientific/regression suite: 64/64 PASS.
- Real Chrome/Cesium/WebGL: PASS.
- Angular rendering: 4,368/4,368 ordinary pulsars; distance not applied.
- DM canonical search: `PSR J1036-8317`; exact Focus disabled with model-derived disclosure.
- en / zh-TW / ja / ko: exact eligibility counts PASS.
- 1440×900 / 768×1024 / 390×844: PASS; no horizontal overflow.
- Related console errors: 0. Related required-asset failures: 0.
- Phase 3C/3D browser regression: PASS.
