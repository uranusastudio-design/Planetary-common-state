# PCS Track A Laniakea Phase 3C — Final Regression & Conditional Production Release

Date: 2026-10-21 (Asia/Taipei)
Mode: release gate / scientific QA / real browser
Human acceptance: PENDING
Formal freeze: NO

## ACTUAL BASE

- Original local checkout: branch `main`, `HEAD=705fffed374feaf2a24b5334b4e151de9cf31e82`.
- Latest fetched `origin/main` used for final release integration: `63ad487817f87260598258f26da7ea496652bc97`.
- The original checkout was 141 commits behind this remote baseline and contained extensive unrelated tracked and untracked work.
- Phase 3A/3B changes were applied to an isolated worktree based on the latest `origin/main`. The original dirty checkout was not reset, cleaned, or overwritten.
- The Phase 3A/3B patch first met an `index.html` cache-token conflict against the earlier remote baseline. Resolution preserved the accepted Virgo token prefix and added Phase 3C cache revisions for the changed Deep Space CSS/JS. A later upstream deploy-closure commit rebased cleanly without conflict.

## FILES INCLUDED IN RELEASE

Runtime and UI:

- `PCS_OBSERVATORY/phase4-coordinates.js`
- `PCS_OBSERVATORY/laniakea-layer.js`
- `PCS_OBSERVATORY/local-cosmic-web-layer.js`
- `PCS_OBSERVATORY/deep-space.js`
- `PCS_OBSERVATORY/deep-space.css`
- `PCS_OBSERVATORY/unified-object-card.js`
- `PCS_OBSERVATORY/index.html`

Tests and browser QA:

- `PCS_OBSERVATORY/laniakea.test.js`
- `PCS_OBSERVATORY/local-cosmic-web.test.js`
- `PCS_OBSERVATORY/laniakea-local-web-renderer-audit.test.js`
- `PCS_OBSERVATORY/phase3a-coordinate-normalization.test.js`
- `PCS_OBSERVATORY/phase3a-coordinate-browser-smoke.mjs`
- `PCS_OBSERVATORY/phase3b-five-layer-overlay.test.js`
- `PCS_OBSERVATORY/phase3b-five-layer-browser-qa.mjs`

Reports:

- `PCS_OBSERVATORY/TRACK_A_LANIAKEA_PHASE3A_COORDINATE_REPORT.md`
- `PCS_OBSERVATORY/TRACK_A_LANIAKEA_PHASE3B_OVERLAY_REPORT.md`
- `PCS_OBSERVATORY/TRACK_A_LANIAKEA_PHASE3C_RELEASE_REPORT.md`

Local screenshots and machine reports under `test-results/phase3c-release-local/` are QA evidence only and are excluded from the release commit.

## SCIENTIFIC GATES

- PASS — canonical shared frame is Supergalactic Cartesian `Mpc/h`.
- PASS — canonical display convention is `h=0.746`; source `Mpc` positions are converted exactly once.
- PASS — immutable source coordinates, source unit, and provenance are retained.
- PASS AS SEPARATION — CF2 radial line-of-sight velocity and CF4 reconstructed 3D velocity remain separate collections, controls, and semantics.
- PASS — the CF4 Laniakea master remains 4,079 reconstructed watershed voxels. The interactive layer displays a deterministic 490-sample boundary representation plus one attractor marker; it is not labeled as galaxies or a physical shell.
- PASS — Track A/B parity is asserted only for the canonical frame, conversion boundary, and watershed identity. Full catalog parity is explicitly not claimed.
- PASS — no complete filament/wall/void geometry is fabricated. Missing complete geometry remains `UNAVAILABLE`.
- PASS — missing covariance remains `UNKNOWN`.
- PASS — unsupported time evolution remains `STATIC_REFERENCE · TEMPORAL_EVOLUTION_UNAVAILABLE`; the time scrubber and reset control are disabled.
- PASS — five master layers and the two velocity-source controls affect only their mapped scientific products.
- PASS — measured spatial anchor `pcs:cf4:group:12` retains source `[27.66731, -93.85484, 19.64253] Mpc` and canonical `[20.63981326, -70.01571064, 14.65332738] Mpc/h`, equal to source × 0.746 within `1e-12` per component.
- PASS — missing coordinate metadata and unsupported units fail closed.
- PASS — frozen 114-product and 68-temporal registries remain byte-identical under their existing checksum gate.
- PASS — Virgo implementation and HUMAN PASS contracts remain outside the scientific patch; Virgo regression passed after cache-token integration.

These are software, representation, and scientific-contract validation results. They are not independent empirical validation of the CF2/CF4 reconstructions.

## FULL REGRESSION

Focused release gates:

- Phase 3A / Phase 2 / Track B / frozen registries: **58/58 PASS**.
- Routing / camera / temporal / Phase 3B superset: **50/50 PASS**.
- Final affected Virgo + scientific + frozen-registry rerun after responsive remediation: **37/37 PASS**.
- JavaScript syntax and `git diff --check`: PASS.

Repository-wide Node test discovery, executed from the required `PCS_OBSERVATORY` working directory:

- **3,475 total; 3,474 PASS; 0 FAIL; 1 SKIP** across 231 discovered test files.
- New blocking regressions: **0**.
- The one skip is an existing conditional bundle check whose generated bundle was not built on this machine; it is reported as skipped, not passed.
- Deploy-cache-token and deployment-closure coverage gates: **7/7 PASS** on the final upstream baseline.
- A prior repository-root invocation produced relative-path failures. That invocation was invalid for these tests and is not counted as product evidence; no assertion was changed to obtain the correct result.

## BROWSER QA

Real Chrome DevTools Protocol QA on the latest integrated baseline: PASS.

- Cache-disabled/fresh-profile load: PASS.
- Viewports: 1440×900, 768×1024, 390×844 — **3/3 PASS**.
- Languages: `en`, `zh-TW`, `ja`, `ko` — PASS.
- Five master toggles and CF2/CF4 velocity-source toggles: PASS independently and in combination.
- Search and focus: PASS.
- Pointer drag and wheel zoom: PASS.
- Laniakea ↔ Local Cosmic Web navigation: PASS.
- Repeated scale transitions: **20/20**, stable at 18 primitives, 4 data sources, 5 camera move-end listeners, 1 viewer, and 1 Cesium canvas.
- Required local scientific asset failures: 0.
- Relevant console errors: 0.
- Horizontal document overflow: false at all three viewports.
- Header/help-card and position-indicator/help-card overlap: false.
- Actual scientific content was visually present at all three viewports.
- Mobile five-layer controls remained reachable.
- Manual screenshot review found and corrected a critical scientific-label clipping issue. The static temporal status now wraps at semantic underscore boundaries and is fully readable on desktop and tablet.
- Unrelated external PCS backend requests may fail in some local runs; the final fresh-profile run had no required scientific network failures.

## RELEASE DECISION

**LOCAL RELEASE GATES: PASS.**

**PRODUCTION RELEASE: PASS** for the bounded five-layer overlay. Human acceptance remains pending and no formal freeze was executed.

## COMMIT

Runtime release commit: `fd9cc08e8c0ce234137140bef786e0e1b2a8bd38`.

## PUSH

PASS — pushed normally to `origin/main`; no force push or history reset.

## DEPLOYMENT ID

Cloudflare Pages production deployment: `b16b4498-b544-4116-a927-a94d47c5587a`.

- Source: `fd9cc08`.
- Deployment URL: `https://b16b4498.pcs-observatory.pages.dev`.
- Custom domain: `https://planetarycommonstate.org`.

## PRODUCTION ASSET PARITY

PASS — 9/9 checked runtime/data files were byte-identical by SHA-256 on both the deployment-specific URL and custom domain:

- `PCS_OBSERVATORY/index.html`
- `PCS_OBSERVATORY/deep-space.css`
- `PCS_OBSERVATORY/deep-space.js`
- `PCS_OBSERVATORY/phase4-coordinates.js`
- `PCS_OBSERVATORY/laniakea-layer.js`
- `PCS_OBSERVATORY/local-cosmic-web-layer.js`
- `PCS_OBSERVATORY/unified-object-card.js`
- `PCS_OBSERVATORY/assets/deep-space/local-cosmic-web/local-cosmic-web.json`
- `PCS_OBSERVATORY/assets/deep-space/phase-4c/laniakea-context.json`

## PRODUCTION QA

PASS — cache-busted custom-domain Chrome QA repeated the complete local matrix:

- 3/3 viewports;
- four languages;
- five master layers and two independent velocity-source controls;
- search, focus, drag, and zoom;
- 20/20 stable Laniakea ↔ Local Cosmic Web transitions;
- 0 relevant console errors;
- 0 required scientific asset failures;
- 0 horizontal overflow;
- no header/help-card or indicator/help-card overlap;
- static temporal status fully readable;
- mobile five-layer controls visible and reachable.

## UNRESOLVED ISSUES

- Human scientific and visual acceptance remains pending.
- Formal freeze is not authorized.
- Complete wall/filament/void geometry remains unavailable in admitted sources.
- Per-voxel/per-vector covariance remains unavailable and is displayed as `UNKNOWN`.
- No shared physical epoch or time evolution is supported for the Local Cosmic Web overlay.
- Full Track A/B catalog parity is intentionally not claimed.
- Existing generated Track B artifacts retain their previously documented provenance-refresh gap.

**HUMAN ACCEPTANCE: PENDING**
**FORMAL FREEZE: NO**
