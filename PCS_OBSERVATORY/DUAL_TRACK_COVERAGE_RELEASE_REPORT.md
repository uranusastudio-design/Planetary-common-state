# Dual-Track Coverage Release Report

Status: **IN PROGRESS — LOCAL IMPLEMENTATION AND QA COMPLETE**
HUMAN ACCEPTANCE: **PENDING**
FORMAL FREEZE: **NO**

## Coverage delta

- Physical-scale options: 11 → 12 (`EARTH_SKY` admitted from an existing product).
- Object/event-class options: 23 (22 frozen taxonomy entries plus existing dynamic HMSFR class), unchanged.
- Scale×class combinations: 276.
- Enabled combinations: 15 → 20.
- Newly enabled: 5.
- Still disabled: 256, each represented in the exhaustive eligibility matrix.
- New source-backed records in newly built products: 10,994 (5,365 asteroid + 1 Sgr A* + 5,237 GRB + 391 GW). The existing meteor product is not recounted as a new source record.
- New products/views: 5 registrations; 4 newly built views and 1 existing source-backed view admitted to the UI.
- New bounded renderers/adapters: orbital-parameter map, generic angular catalog map, event timeline, source-coverage viewer.

## Local verification

- Full Scientific Cartography regression: **178/178 PASS**.
- Paper Analysis / formula / research regression: **195/195 PASS**.
- HMSFR historical reproducibility is included in the Scientific Cartography suite; the direct Phase-5 run also passed **8/8**.
- Source-coverage browser acceptance: **15/15 viewport×case combinations PASS** at 1440×900, 768×1024 and 390×844.
- Browser product counts: asteroid 5,365; Sgr A* 1; GRB 5,237; GW 391; one existing meteor product card.
- Search, layer visibility and opacity interactions passed for all four new source-backed viewers.
- Locale emulation was verified as actually active for `en-US`, `zh-TW`, `ja-JP`, and `ko-KR`; all four retained 5,237 GRB records with no horizontal document overflow.
- Runtime/console errors: **0**. Relevant HTTP errors: **0**. Network loading failures: **0**.
- Frozen registry SHA-256: `eb57f556…7e7` (114) and `ec716a5e…b24` (68), unchanged.
- Screenshot evidence: `/tmp/pcs-source-coverage-browser/` (12 product-view screenshots; four source-backed products × three viewports).

## Result

PARTIAL

## Screens Checked

- GRB angular catalog at 1440×900.
- Main-belt orbital-parameter distribution at 768×1024.
- GWOSC event timeline at 390×844.
- Automated screenshots also exist for all four new source-backed viewers at all three required viewports.

## MINOR

- SVG-internal annotations become very small at 390 px. Primary status, provenance, limitations, layers and exports remain readable and reachable below the chart; no scientific row or control is missing.

## Regression Check

- Full Scientific Cartography and Paper Analysis test suites remained green.
- Frozen 114-product and 68-temporal registries remained byte-identical.
- No page-level horizontal overflow, runtime exception, relevant HTTP error, or network loading failure was observed in the browser matrix.

## Remaining Validation

- Human visual/scientific acceptance is pending.
- Production rendering and live source/parity checks are pending because no deployment has been performed.

## Required release gates not yet recorded

- Latest-origin integration, commit, non-force push, Cloudflare Production deployment, source/parity verification, production QA.

No unrun gate is marked PASS. This report must be completed with exact evidence before release.
