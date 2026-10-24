# Track B Phase 3D Report — Object / Event Class Coverage

## Selected target

Expose the already-source-backed HEASARC RASSCNDINS eligibility breakdown in the scientific routing panel, without changing record admission or physical placement.

## Neutron-star audit

- **Source:** NASA HEASARC `heasarc_rasscndins`, table snapshot 2020-09-28, 147 rows, source SHA-256 `fc056e2fbef46b5afbd9f4f1a7267eb23925ba736d510f897843ee0e8aaa8f7c`.
- **Admission:** final `ins_category = INS`, stable catalog identity, finite J2000 RA/Dec.
- **Eligible / total:** 4 / 147 source rows.
- **Evidence classes:** 1 `CONFIRMED_PULSAR`; 1 `CANDIDATE`; 2 `CATALOG_INS`; 0 `UNKNOWN`.
- **Position support:** 4 angular-only; 0 distance-supported.
- **Interaction:** Angular Sky rendering/search remains available. Physical Focus remains disabled for all four.
- **Limitation:** RASSCNDINS is a bounded historical catalog, not a complete modern census of neutron stars.

The UI summary is a representation of existing source classifications. It does not convert `CATALOG_INS` or `CANDIDATE` into independent astrophysical confirmation.

## TDE decision

**SOURCE_GAP / HOLD.** Reviewed source families still do not provide one admitted, reproducible contract covering immutable version, deterministic event identity, candidate/confirmed semantics, discovery/observation timestamps, sky localization and uncertainty, redshift/distance provenance, and redistribution terms. No TDE control is enabled.

## GW HEALPix decision

**RENDERER_GAP / HOLD.** GWOSC provides public, versioned event metadata and parameter-estimation links, but the deployed 391-row bundle has no admitted versioned probability map (`skyMapUrl = null` for the audited records). HEALPix ordering, celestial frame, normalization and credible-region contract are therefore not available to the current renderer. No exact point or fabricated probability geometry is created.

## Source record

- HEASARC RASSCNDINS: `https://heasarc.gsfc.nasa.gov/W3Browse/rosat/rasscndins.html`
- GWOSC Event Portal/API: `https://gwosc.org/eventportaldocs/`, `https://gwosc.org/apidocs/`
- ZTF BTS context: `https://www.ztf.caltech.edu/ztf-bts.html`

