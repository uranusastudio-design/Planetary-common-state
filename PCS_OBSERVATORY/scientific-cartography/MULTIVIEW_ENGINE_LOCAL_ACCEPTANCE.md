# Laniakea CF4 scientific multi-view engine — local candidate

## Scope and acceptance tracks

Track A remains unchanged. Its accepted forensic layer supplies the same normalized
`../assets/deep-space/local-cosmic-web/laniakea-watershed-voxels.json` consumed by
Track B. The 4,079 records are CF4 label-1 reconstructed basin-membership cells,
**not observed galaxies**. Source-layer human acceptance was supplied in the
2026-09-09 handoff; it is not acceptance of these new Cartography products.

No canonical assets, interactive renderer, Phase 1 scientific products, other
watersheds, or unrelated PCS subsystems are modified. No new ingestion.
New bundles are local candidates, not deployed and not frozen.

## Architecture

`multiview-engine.mjs` validates source cell identity and grid coordinates and
computes one shared centroid, bounds and enclosing radius. `build-multiview.mjs`
writes numerical spec and provenance before SVG/PNG/PDF derivatives. CSV stores
source grid indices and Supergalactic Mpc/h coordinates, never screen pixels.

The public counts are 8 through 64, step 4; all 15 counts have actual bundles.
32 is the default: 16 azimuths at elevation 0°, 8 at +35°, 8 at −35°.
Other counts retain equatorial and both-hemisphere coverage. Seven extra
diagnostic views (six coordinate directions plus isometric) are separate from
the selected sequence count.

Every view uses the same 4,079 cells, fixed target, physical scale, orthographic
extent, point encoding, source checksum and fidelity. Only orientation changes.
No resampling, per-view fitting, synthetic connections, surfaces or smoothing.
Depth ordering only affects renderer draw order; it never mutates source order.

## Bundles and reproduction

`output/laniakea-multiview-v2/<count>/` contains spec, provenance, source CSV,
individual 1920×1080 SVG and PNG views, additional diagnostics, contact-sheet PNG,
multi-page vector PDF, view manifest and checksum manifest. The PDF has one
isometric metadata plate followed by exactly the selected number of view pages.
Old `output/phase-1/` and `output/laniakea-diagnostic-8/` products remain untouched.

With a local Chrome CDP endpoint at port 18841:

```sh
node PCS_OBSERVATORY/scientific-cartography/build-multiview.mjs
node PCS_OBSERVATORY/scientific-cartography/verify-multiview.mjs
node --test PCS_OBSERVATORY/scientific-cartography/multiview-engine.test.mjs
node PCS_OBSERVATORY/scientific-cartography/multiview.acceptance.mjs
```

`VIEW_COUNTS=8,16,32,64` selects build counts; `MULTIVIEW_OUTPUT` selects a separate
output directory. Reproducibility requires the same canonical bytes, source
commit, generator hash, Chrome/ImageMagick versions and fonts. Tool versions are
recorded. PDF volatile dates and IDs are normalized without altering stream bytes
or cross-reference offsets. No cross-platform byte identity is claimed.

## Verified geometry and UI

- Full-source test: all cells in every public view and diagnostic direction.
- Maximum world-coordinate round-trip error: 1.3481600519334532e-13 Mpc/h.
- Maximum orthogonality error: 1.1102230246251565e-16.
- Canonical coordinate mutation: zero; shared target and scale count: one.
- Browser: all 15 counts resolve to the corresponding real frames.
- 1920×1080, 1440×900, 390×844: no horizontal overflow.
- Previous/next, real pointer drag, play/pause, diagnostic views and rapid
  count switching pass. A missing bundle produces BUNDLE UNAVAILABLE, not an
  unrelated 8-frame fallback.
- Gallery initializes no Cesium and no Canvas. Image cache holds current plus
  two neighbors (three entries), or one diagnostic image.
- Browser evidence: `test-results/cartography-multiview-v2/report.json`.

Local mobile measurements were approximately 77 ms to initial ready state and
24 ms initial frame switch in this cached local environment. JS heap was about
1.8 MB; this excludes decoded-image/native browser memory and is not a total
memory measurement or production/network performance guarantee.

Regression invocation covered 117 test files: 1,349 tests, 1,346 pass, two known
baseline failures, one skipped. Failures remain Event feed evidence and
Population/Daily Brief CSS. Scope-focused regression: 37/37 pass.

## Limitations and release gate

Orthographic overlap and the 7.8125 Mpc/h source grid limit visible morphology.
The contact sheet is an overview, not a replacement for full-size scientific
plates. SVG coordinates are serialized to six decimal screen places; numerical
source/spec retain JavaScript Float64 values.

Some full vector PDFs exceed Cloudflare Pages' 25 MiB single-asset deployment
limit (28 views and above in this build). No deployment is attempted. A future
authorized release needs an explicit packaging/storage solution that preserves
the complete product; ignoring required files or reducing cell coverage is not
an acceptable workaround.

Track B: **READY FOR HUMAN VISUAL + SCIENTIFIC REVIEW**.
Track A human acceptance is not reused as Track B acceptance.
**NOT DEPLOYED / NOT FROZEN**.
