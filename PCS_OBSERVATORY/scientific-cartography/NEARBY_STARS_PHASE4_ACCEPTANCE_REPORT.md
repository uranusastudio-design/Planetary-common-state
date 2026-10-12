# Nearby Stars Phase 4 Acceptance Report

## Scope and evidence status

- **Backbone layer:** canonical Observation Registry snapshot → source-derived Cartography representation → PCS Observatory UI.
- **Fact / observation:** Gaia EDR3 / GCNS v1 deployed 10 pc source contains 303 canonical rows. All 303 rows contain non-empty `source_id`, finite ICRS RA/Dec, finite `pmra` and `pmdec`, and finite position/proper-motion uncertainty fields.
- **Definition:** `pmra` is interpreted as `mu_alpha_star = (d alpha/dt) cos(delta)`; `pmdec` is `mu_delta = d delta/dt`.
- **Calculation result:** 303 eligible, 0 excluded, 0 null in required RA/Dec/pmra/pmdec fields.
- **Limitation:** this is observed angular motion rendered with projection-derived glyphs. It is not radial velocity, complete 3D velocity, a trajectory, temporal propagation, an orbit, a vector field, or a 4D Field.

## Phase 3 acceptance record

- Human acceptance: **PASS**, explicitly supplied by Alvin Lin on 2026-10-13.
- Production commit: `69f6a95a7f0f7521f234d7c0c26703b66ca0e73c`.
- Existing automated release evidence: 303/303 parity; interaction, exports and three viewport checks; zero console exceptions; zero network failures; 9/9 production asset SHA-256 parity.
- Formal freeze: **NO**.
- Phase 3 source bytes, scientific payload and product hash remain unchanged.

## Phase 4 scientific product

- **Product ID:** `pcs-cartography:nearby-stars:gcns-10pc:proper-motion-vector-map:v1`
- **Frame / epoch:** ICRS / J2016.0
- **Canonical units:** mas/year
- **Projection:** full-sky Mollweide, central meridian RA 180°, astronomical handedness (RA increases right-to-left).
- **Vector transform:** analytic local Mollweide Jacobian. `d alpha/dt` is recovered from `mu_alpha_star / cos(delta)` before the Jacobian is applied; display Y inversion is included.
- **Display scaling:** monotonic log-bounded 8–34 pixels. Direction is source-supported; arrow length is explicitly display-scaled and is not elapsed-time displacement.
- **Boundary policy:** RA-wrap glyphs are clipped to the Mollweide ellipse; exact pole singularities are fail-closed exclusions. No admitted source lies at an exact pole.
- **Source SHA-256:** `8f1196928224bea4d119ac2bfb8a2a9c99e3edd826fce5341295087a2b8f3f4e`
- **Scientific product SHA-256:** `1b88dc38f99a4ed2b5037d2c96cdc10e40a1dcdf1e1794d49aa9a938ed354ac1`

## Integrity and validation

- Parent canonical ID parity: 303/303, exact order.
- Eligible subset identity: 303/303, exact order; excluded 0; required-field nulls 0.
- Proper-motion parity: exact source equality for all 303 `pmra`/`pmdec` pairs and their uncertainty fields.
- Jacobian: analytic derivatives agree with centered finite differences evaluated from the unrounded Mollweide equations at equatorial, mid-latitude, RA-edge and high-latitude cases.
- RA wrap / pole tests: PASS, including both sides of the wrap and explicit exact-pole rejection.
- Deterministic rebuild: PASS for scientific JSON, render JSON, product, provenance, SVG, PNG, CSV, manifest and registry.
- Track A parity: PASS against the same canonical `nearby-stars-10pc.json` identity order.
- Phase 1 / 2 / 3 scientific payload hashes: unchanged (`971e5641…079`, `7e40188b…095`, `afc95d64…f77`).
- Frozen registry: 114 products, SHA-256 `eb57f556…7e7`, unchanged.
- Temporal registry: 68 products, SHA-256 `ec716a5e…b24`, unchanged.

## Test evidence

- Targeted Phase 1–4 / gallery / integration suite: **48/48 PASS**.
- Final affected Phase 4 + gallery rerun after unrounded-Jacobian refinement: **18/18 PASS**.
- Full Observatory regression: **2980 pass / 1 fail / 6 skip (2987 total)**.
- The one failure is the inherited `deploy-cache-tokens.test.js` closure-token guard (`the closure imports under 0 tokens`); it was previously reproduced on the Phase 2/3 base and was not repaired in this phase.

## Browser and rendered visual QA

- Real isolated Chromium profile, cache disabled.
- Desktop 1440×900, tablet 768×1024, mobile 390×844: PASS; no horizontal overflow.
- Correct product identity, ICRS/J2016.0/mas-year labels, visible vector directions, eligible/null disclosures, four exports, Phase 2 ↔ Phase 4 switching and stale-frame absence: PASS.
- Console exceptions: 0. Network failures: 0.
- Rendered visual QA: PASS — no BLOCKER or MAJOR. MINOR: the text embedded inside the raster plate is small at mobile width; the adjacent responsive explanation preserves readable semantics, counts and limitations.
- Local browser evidence: `test-results/nearby-stars-phase4-local-final/` (not release source).

## Release state

- Implementation commit: `5d47d61113266977905e16d595d5a05f232eefae`.
- Push: normal non-force push to `origin/main`; remote equality verified.
- Deployment: Cloudflare Pages check **success** for the implementation commit.
- Production asset SHA-256 verification: **PASS** — 9/9 Phase 4 assets returned HTTP 200 and were byte-identical to the implementation commit.
- Production Chromium QA: **PASS** at 1440×900, 768×1024 and 390×844; stale-frame absence, four exports, scientific labels, zero console exceptions and zero network failures verified.
- Human acceptance Phase 4: **PENDING**
- Formal freeze Phase 4: **NO**
