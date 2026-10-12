# Nearby Stars Phase 2 Acceptance Report

Date: 2026-10-12 (Asia/Taipei)

Status: CONDITIONAL RELEASE CANDIDATE

Human acceptance: PENDING

Freeze: NO

## Scope

This release adds one deterministic Track B representation of the existing Gaia EDR3 / GCNS v1 canonical 10 pc source: a full-sky Mollweide map of catalog right ascension and declination. It also completes automated Chromium acceptance for the Phase 1 catalog-position plate.

PCS backbone layer: **Observation → deterministic Representation → PCS Observatory UI**. No Track A catalog, canonical source record, Phase 1 scientific payload, residual definition, Semantic Adapter, field contract, temporal propagation, or accepted large-scale mapping is changed.

## Scientific product

- Product ID: `pcs-cartography:nearby-stars:gcns-10pc:sky-distribution:mollweide:v1`
- Source: Gaia EDR3 / GCNS v1 canonical 10 pc tier
- Records: 303
- Source identity parity: 303/303, same ordered source IDs as Phase 1
- Frame / epoch: ICRS / J2016.0
- Angular units: degrees
- Distance metadata units: pc
- Projection: full-sky Mollweide
- Central meridian: RA 180°
- Handedness: astronomical sky-map convention; RA increases right-to-left
- Wrap: RA 0° is the right boundary and RA 360° is the left boundary
- Transform: `lambda = wrap(180° - RA)`; solve `2 theta + sin(2 theta) = pi sin(dec)`; `x = 2 sqrt(2) lambda cos(theta) / pi`; `y = sqrt(2) sin(theta)`
- Visual encoding: each source uses one equal-size marker; distance is preserved in JSON and is not encoded in the 2D map
- Source SHA-256: `8f1196928224bea4d119ac2bfb8a2a9c99e3edd826fce5341295087a2b8f3f4e`
- Product SHA-256: `7e40188b2446f8c69030c32b5f2e084ef326b766827553d81c2cef2aa97e5095`
- Exports: SVG, PNG, JSON

## Scientific limitations

1. This is a two-dimensional angular distribution, not a physical three-dimensional distance map.
2. The deployed 303-record bounded snapshot is not a claim of a complete stellar census.
3. Excluded or unobserved stars are not synthesized or filled.
4. No proper-motion propagation, radial-velocity inference, trajectory, interpolation, 4D field, or synthetic sky coverage is provided.
5. Source nulls remain JSON `null`; 224 missing radial velocities remain missing and are not substituted with zero.

## Automated validation

- [x] Exactly 303 unique canonical source IDs.
- [x] Ordered source-ID equality with Phase 1.
- [x] ICRS / J2016.0 metadata.
- [x] RA/Dec values preserved byte-for-value through the scientific payload mapping.
- [x] RA wrap, astronomical handedness, equator, both poles, and Mollweide boundary tested.
- [x] Distance, uncertainty, quality, and null metadata preserved.
- [x] No invented stellar positions or missing-sky completion.
- [x] Deterministic regeneration; all generated output hashes stable across consecutive builds.
- [x] Track A canonical source path and source hash parity.
- [x] Phase 1 scientific payload unchanged: `971e564147df0907fc7ab5ca5a6c3c590457165a50d9c65ea136769d32b19079`.
- [x] Frozen 114-product registry unchanged: `eb57f556796a841772a3074b7ba5b986556c2a65776a39c7e5dba1c7948167e7`.
- [x] Frozen 68-product temporal registry unchanged: `ec716a5ea68fd4cf9fb3c2ef19a0d40caee2a75957780d942b8302bee5c13b24`.
- [x] Relevant Phase 1 + Phase 2 + gallery tests: 24/24 PASS.

## Browser acceptance

Real isolated Google Chrome was launched with a fresh profile and CDP endpoint. HTTP status alone was not used as acceptance.

### Phase 1

- [x] Correct catalog-position product identity and rendered 1600×900 geometry.
- [x] Browser-read scientific payload reports 303 records and canonical source hash.
- [x] Metadata, limitations, null semantics, provenance, SVG, PNG, and JSON links.
- [x] 1440×900, 768×1024, and 390×844.
- [x] No horizontal overflow, stale image, console exception, or required network failure.

### Phase 2

- [x] Correct sky-distribution product identity and rendered 1600×900 Mollweide geometry.
- [x] Browser-read payload reports 303 records, ICRS, J2016.0, projection convention, limitations, and canonical source hash.
- [x] SVG, PNG, JSON, manifest, and provenance links.
- [x] Phase 1 → Phase 2 → Phase 1/Phase 2 switching retains exact selected/displayed identity and no stale frame.
- [x] 1440×900, 768×1024, and 390×844.
- [x] Mobile-readable external legend and scientific-limitation text.
- [x] No horizontal overflow, console exception, or required network failure.

## Regression

- Full Observatory run after rebase to the final integration base: 2967 tests total; 2960 pass; 1 fail; 6 skip.
- The one failure is `PCS_OBSERVATORY/deploy-cache-tokens.test.js` → `every module in the scene's closure is covered by a minted token`.
- The same failure reproduces on a separate clean detached `origin/main @ 10d7b9c65c4c054c80b9e11cf03e2dbb41ca7304` worktree with no Phase 2 changes (`2 pass / 1 fail`). It is therefore classified as an inherited main-scene cache-token guard failure, outside this Cartography product's closure.
- This report does **not** label the full Observatory regression as all-green.

## Release state

- Implementation base after preserving intervening upstream changes: `db422893bdbd1ba9fe7274f94dbbba5f53802fb3`
- Commit: PENDING
- Push: PENDING
- Cloudflare deployment: PENDING
- Production payload verification: PENDING
- Human acceptance: PENDING
- Freeze: NO
