# Celestial geometry integration — local verification

Recorded 2026-12-01 (Asia/Taipei). The browser reports retain ISO UTC timestamps: the celestial run completed at `2026-11-30T17:58:38.710Z` (2026-12-01 01:58:38.710 Taipei), and the mathematics run completed at `2026-11-30T17:53:54.515Z` (2026-12-01 01:53:54.515 Taipei). These files are copied without modifying the original test output.

This is the celestial follow-up to pure-mathematics commit `eb6ba8da`. The tests exercise the local working tree before the release commit. The release changed-files manifest identifies the delivered files; remote deployment verification is recorded separately in PR #20. These local results alone do not attest to production deployment or human acceptance.

| Check | Result | Evidence |
| --- | --- | --- |
| 5D engine, adapter, history and export tests | 115/115 PASS | [5d-unit.tap](5d-unit.tap) |
| Original 4D source, archive and science tests | 45/45 PASS | [4d-regression.tap](4d-regression.tap) |
| Cache tokens and dependency/deployment closure | 30/30 PASS | [release-guards.tap](release-guards.tap) |
| Frozen Cartography tree and 12 external pins | PASS | [cartography-freeze.json](cartography-freeze.json) |
| Original 4D runtime/source files against `155f718e` | 15 byte-identical | [source-preservation.json](source-preservation.json) |
| Complete Viewer runtime manifest | 35 assets PASS | [runtime-release.json](runtime-release.json) |
| Celestial browser scenarios | 10 PASS; no page errors | [report](celestial-browser/report.json), [desktop](celestial-browser/desktop.png), [390 px mobile](celestial-browser/mobile.png) |
| Pure-mathematics browser scenarios | 13 PASS; no page errors | [report](mathematics-browser/report.json) |
| Original 4D orbital browser scenarios | 9 PASS; no page errors | [report](4d-orbital-browser.json) |
| Original 4D archive browser scenarios | 11 PASS; no page errors | [report](4d-archive-browser.json) |

The celestial run checks all 17 admitted objects including Halley, exact stored source positions, UTC epochs, model labels, camera invariance, missing-data boundaries, four export formats, source-hash revalidation on import, historical epoch bounds after narrowing the range, and mode lifecycle. The mathematical run includes ten editable experiments, signed `1e100` time, 140-digit computation, safe expressions, undefined values, 128 objects over 64 samples, display-budget limits, real two-pointer touch gestures and preservation of 4D state.

The mathematics report's `scope` field retains the earlier harness wording “production deployment remains HOLD”. That text describes the original local test harness and is not the current publication instruction. The user subsequently authorized pushing and production deployment. `HUMAN_ACCEPTANCE = PENDING` and `FORMAL_FREEZE = NO` remain applicable.

Reproduction commands from the repository root (Node and Playwright/Chromium installed):

```sh
node --test PCS_OBSERVATORY/experimental/pcs-4d-layered-viewer/geometric-evolution/*.test.mjs
node --test PCS_OBSERVATORY/experimental/pcs-4d-layered-viewer/*.test.mjs
python scripts/verify-cartography-freeze.py
node PCS_OBSERVATORY/experimental/pcs-4d-layered-viewer/geometric-evolution/astronomy.browser.acceptance.cjs
node PCS_OBSERVATORY/experimental/pcs-4d-layered-viewer/geometric-evolution/lab.browser.acceptance.cjs
node PCS_OBSERVATORY/experimental/pcs-4d-layered-viewer/browser.acceptance.cjs
node PCS_OBSERVATORY/experimental/pcs-4d-layered-viewer/archive.browser.acceptance.cjs
```

From `PCS_OBSERVATORY/`, run the integrity suite:

```sh
node --test deploy-cache-tokens.test.js dependency-closure.test.mjs deployment-closure-coverage.test.mjs
```

The browser scripts start an ephemeral local HTTP server by default. For either 5D suite, `PCS_5D_BASE_URL` selects the exact deployed Viewer URL. `PCS_ASTRO_EVIDENCE` and `PCS_5D_EVIDENCE` select celestial and mathematical output folders respectively. Keep a fresh output folder for each deployment run. The retained images are actual browser captures, not schematic replacements for mathematical verification.

Scientific limitations and source coverage are documented in [PCS_5D_CELESTIAL_INTEGRATION.md](../../PCS_5D_CELESTIAL_INTEGRATION.md). The new astronomical input is `EPHEMERIS_MODEL`; finite stored samples do not become observations or unrestricted long-term physical predictions. Level 14/15 units and purple-bubble validation remain outside this release's acceptance scope.
