# Planck PR3 SMICA P0 Render Validation

Status: automated render path validated; ready for human visual and scientific acceptance; not frozen.

## Renderer architecture

- Reuses the existing Cesium Viewer and canvas.
- Adds one removable `PostProcessStage` named `pcs-planck-smica-pr3`.
- Adds zero per-pixel Cesium entities or primitives.
- Reconstructs the camera ray per fragment, transforms ICRS world direction to Galactic direction, and samples one GPU angular-sky texture.
- Uses scene depth so the CMB sky remains background context rather than painting over astronomical geometry.
- Opacity is user-controlled.
- Mobile loads the 1024×512 texture; desktop/laptop loads 2048×1024.
- Numerical query always uses the Nside-256 arrays, independent of display texture size.

This is an observer-centred angular sky. It is not a measured 3D sphere, a shell populated with arbitrary-radius CMB points, or a view from outside the observable universe.

## Orientation anchors

The pipeline records healpy-generated NESTED pixels and ICRS equivalents for six deterministic directions:

| Anchor | Galactic l/b | Runtime pixel (Nside 256) | Native pixel (Nside 2048) |
|---|---|---:|---:|
| Galactic centre | 0°, 0° | 311,296 | 19,922,944 |
| Galactic anticentre | 180°, 0° | 420,522 | 26,913,450 |
| North Galactic pole | 0°, +90° | 65,535 | 4,194,303 |
| South Galactic pole | 0°, −90° | 524,288 | 33,554,432 |
| Galactic longitude 90° | 90°, 0° | 354,986 | 22,719,146 |
| Galactic longitude 270° | 270°, 0° | 486,058 | 31,107,754 |

Tests require JS `ang2pixNest` to match these healpy pixels and require Galactic/ICRS round trips. The l=90° and l=270° texture coordinates are explicitly 0.25 and 0.75, preventing longitude reversal. North/south poles prevent vertical flip. The six-pixel pattern prevents a RING/NESTED scramble or 180° rotation from passing.

## Numerical query evidence

Example query: Galactic `l=0°, b=90°`.

- Runtime pixel: 65,535 at Nside 256 NESTED.
- Corresponding native source pixel: 4,194,303 at Nside 2048 NESTED.
- Temperature: `−0.00012097954 K_CMB` in the normalized numerical field.
- Separate inpainted field: `−0.00012215096 K_CMB`.
- Confidence: 100% in the downgraded TMASK field.
- Inpainting support: no support loss for this pixel.
- Product/fidelity: Planck PR3 SMICA; observation-derived/component-separated.

The value is read from `temperature.f32`; it is not sampled from PNG colour.

## Automated validation

- Repository Node tests: 991/991 PASS after P0 implementation.
- Metadata, byte-length and checksum tests: PASS.
- Nside/Npix/order/frame/unit tests: PASS.
- Confidence/inpainting field separation: PASS.
- HEALPix lookup and orientation anchors: PASS.
- Galactic/ICRS conversion: PASS.
- Renderer lifecycle mock: one stage on load, zero after unload, zero Planck pixel primitives.
- Synthetic Phase 4F separation: PASS.

## Browser stress protocol

Sequence repeated 30 times:

`Observable Universe → Planck ON → Planck OFF → Cosmic Web context → Planck ON → numerical ICRS query → Planck OFF`

Acceptance checks:

- Viewer = 1.
- Cesium canvas = 1.
- Planck per-pixel primitives = 0.
- Renderer stage does not duplicate.
- Numerical query returns K_CMB and mask/fidelity metadata.
- Cached numerical/runtime assets reload while browser context is offline.
- Heap is sampled before and after forced collection.
- 1920×1080, 1440×900, and 390×844 screenshots are captured.

Evidence directory: `/Users/alvin/.openclaw/workspace/artifacts/planck-smica-p0-2026-09-01/`.

Final measured browser result:

- Stress sequence: 30/30 complete.
- Viewer: 1; Cesium canvas: 1; Planck per-pixel primitives: 0.
- Renderer lifecycle and numerical query: PASS.
- Offline cached runtime reload: PASS.
- Required console errors: 0.
- Required network failures: 0.
- Measured heap start/end: 386,000,000 / 386,000,000 bytes; delta 0.
- The logged `phase-4f/cmb-map.json net::ERR_ABORTED` requests are expected cancellations from leaving the unrelated representative CMB scale during the stress sequence, not Planck failures.
- Responsive screenshots: `planck-1920.png`, `planck-1440.png`, and `planck-390x844.png` in the evidence directory.

## Human acceptance boundary

Automated orientation anchors prove coordinate mapping, but a qualified human review should still inspect perceived sky orientation, mask presentation, colour stretch, mobile readability, and the scientific wording of masked/inpainted regions. Therefore this checkpoint is `READY FOR HUMAN VISUAL + SCIENTIFIC ACCEPTANCE`, not frozen acceptance.
