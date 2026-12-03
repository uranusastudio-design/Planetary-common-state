# Celestial-seeded free geometry — local verification

This evidence accompanies [PCS_5D_FREE_GEOMETRY.md](../../PCS_5D_FREE_GEOMETRY.md). It verifies the local working tree based on `2798b1ceeedcd9c46154d5ca5b69695105c77286`, on `codex/5d-custom-celestial-time`, before the release commit. No original scientific artifacts were regenerated. Copies below retain the test outputs verbatim.

The user's reference and scope were recorded on 2026-12-02 (Asia/Taipei). The final browser reports retain ISO UTC timestamps. Free geometry completed at `2026-12-02T16:01:45.235Z` (2026-12-03 00:01:45.235 Taipei); celestial at `2026-12-02T16:02:20.715Z`; mathematics at `2026-12-02T16:02:27.335Z`. These are local tests, not proof of a production deployment or human acceptance.

| Check | Result | Evidence |
| --- | --- | --- |
| All 5D unit tests | 139/139 PASS | [5d-unit.tap](5d-unit.tap) |
| Original 4D source, archive and science tests | 45/45 PASS | [4d-regression.tap](4d-regression.tap) |
| Cache tokens and dependency/deployment closure | 30/30 PASS | [release-guards.tap](release-guards.tap) |
| Frozen Cartography and 12 external pins | PASS | [cartography-freeze.json](cartography-freeze.json) |
| Original 4D runtime/source against development baseline | 16 byte-identical files | [source-preservation.json](source-preservation.json) |
| Runtime manifest | 37 assets PASS | [runtime-release.json](runtime-release.json) |
| Free geometry browser | 10 scenarios, no page errors | [free-geometry-browser.json](free-geometry-browser.json) |
| Celestial browser regression | 10 scenarios, no page errors | [celestial-browser.json](celestial-browser.json) |
| Pure mathematics browser regression | 13 scenarios, no page errors | [mathematics-browser.json](mathematics-browser.json) |

The free geometry browser run checks source provenance, exact initial positions, all six transformation form controls, analytical rigid/scale properties, signed `1e100` at 140 digits, JSON/CSV/SVG/PNG and import reproduction, all 17 admitted objects, real two-pointer mobile pinch, independent 5D states, and the original 4D fingerprint after returning. Its final overlay scenario also checks 257 computed samples versus 64 displayed historical frames, 3 current triangle edges and 192 historical edges, reducing density to 2 (6 history edges), no mutation when toggling connection/grid/history, and 390 px layout.

Actual final-browser captures:

- [overlay-first.png](overlay-first.png): first frame, model year −15000.
- [overlay-middle.png](overlay-middle.png): middle frame, model year 0.
- [overlay-final.png](overlay-final.png): final frame, model year +15000.
- [overlay-mobile.png](overlay-mobile.png): 390 px mobile page.

These captures use Earth/Mars/Jupiter initial coordinates and an explicitly added common-origin geometric rotation. The result is `PURE_MATHEMATICS`, not an ephemeris prediction. The circle grid and gold origin are display guides, not source-derived orbital paths. Finite displayed repetition does not prove exact periodicity.

## Reproduce

From repository root, with Node and Playwright installed and Chromium available at `/usr/bin/chromium`:

```sh
node --test PCS_OBSERVATORY/experimental/pcs-4d-layered-viewer/geometric-evolution/*.test.mjs
node --test PCS_OBSERVATORY/experimental/pcs-4d-layered-viewer/*.test.mjs
python scripts/verify-cartography-freeze.py
node PCS_OBSERVATORY/experimental/pcs-4d-layered-viewer/verify-release.mjs
PCS_FREE_EVIDENCE=/tmp/pcs-free-evidence node PCS_OBSERVATORY/experimental/pcs-4d-layered-viewer/geometric-evolution/free-geometry.browser.acceptance.cjs
PCS_ASTRO_EVIDENCE=/tmp/pcs-astro-evidence node PCS_OBSERVATORY/experimental/pcs-4d-layered-viewer/geometric-evolution/astronomy.browser.acceptance.cjs
PCS_5D_EVIDENCE=/tmp/pcs-math-evidence node PCS_OBSERVATORY/experimental/pcs-4d-layered-viewer/geometric-evolution/lab.browser.acceptance.cjs
```

From `PCS_OBSERVATORY/`:

```sh
node --test deploy-cache-tokens.test.js dependency-closure.test.mjs deployment-closure-coverage.test.mjs
```

Each browser script creates its own ephemeral local HTTP server. `PCS_5D_BASE_URL` selects an exact deployed Viewer route when remote verification is intended. Use fresh output folders for separate deployment runs. The unit/guard counts above are assertions from the final TAP reports, not an inferred total.

The source-preservation report compares each listed file's current SHA-256 to the same path at the recorded baseline. The frozen tree has its separate accepted baseline `c6d87faa078192ac7175379fc556fc29d02e9ea7`; its verification does not rebaseline it. New runtime assets are checked by the release manifest.

Performance evidence is retained in `mathematics-browser.json`: 128 objects × 64 samples across `1e9`, 436 ms worker-to-first-presentation and 49.5 ms for two camera frames in this one run. History drawing reports its 12000-vertex resource limit; calculations are not silently truncated to the drawing budget. These values are not universal device performance guarantees.

`HUMAN_ACCEPTANCE = PENDING`; `FORMAL_FREEZE = NO`. User publication authorization persists, but these local evidence files alone do not claim publication occurred.
