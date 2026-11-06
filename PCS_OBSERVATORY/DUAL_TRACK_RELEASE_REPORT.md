# Dual-Track Release Report

Date: 2026-10-26 (Asia/Taipei)  
Release status: **PRODUCTION QA PASS — HUMAN ACCEPTANCE PENDING**.

## Release scope

- Recover one complete Track B scientific workflow using the already supported Halley/shower product.
- Add bounded, independently controllable compatible layers with visible provenance and immutable export links.
- Preserve the dynamic 114-product gallery and separate 68-product temporal registry.
- Add a fail-closed Track A ↔ Track B object/frame/epoch/source bridge and exact Halley return state.
- State the Paper Analysis contract gap instead of composing incompatible charts.

## Local QA evidence

- Core/scientific/registry suite: 59/60 PASS.
- The one failure is the pre-existing HMSFR Phase 5 rebuild/source-contract drift described in `TRACK_B_SCIENTIFIC_VIEW_RECOVERY.md`; the accepted HMSFR output and frozen registries were restored unchanged after the diagnostic rebuild.
- New bridge unit tests: 4/4 PASS.
- Cartography real-browser test: 3/3 viewports PASS; compatible context, unsupported fail-closed state, layer toggle, provenance, exports and no overflow verified.
- Bidirectional real-browser test: PASS; exact object, epoch, paused state, Object Card and cleaned return URL verified.
- Manual screenshot review: no BLOCKER or MAJOR issue observed at desktop, tablet or mobile; the overlay stacks to one column at tablet/mobile width.

## Release and production evidence

- Product commit: `ffc3ed0c9ead709e64d0b5352505d8ab61a77bf5`; non-force push to `origin/main`: PASS.
- Automatic Cloudflare deployment `fa7be80f-8263-45eb-9076-2420c0153adf` was Active but served stale/empty content and was rejected as evidence.
- Explicit production deployment: `30ba2d1e-6eaa-4627-a184-caeea485a2ac`.
- Deployment hostname, Pages alias and custom domain × four core assets: 12/12 HTTP 200 and byte-identical SHA-256.
- Production Cartography QA: PASS at 1440×900, 768×1024 and 390×844; Halley has nine exact registered products, layer interaction/provenance/exports pass, Laniakea has eight exact products and hides the incompatible Halley overlay, unsupported objects fail closed, and console/network errors are 0/0.
- Production Track B → Track A return: PASS; exact object, frame, epoch, paused state and Object Card restored; one-shot query removed.
- Phase 3D production regression: HEASARC 4/4, candidate semantics, Focus prohibition, four languages and three viewports PASS; relevant errors/failures 0/0.
- Phase 3E production regression: ATNF 4,393/4,393/0; 4,368 ordinary pulsars; DM Focus prohibition; four languages and three viewports PASS; relevant errors/failures 0/0.
- Frozen 114/68 registry SHA-256 values remain byte-identical.

## Release boundary

All new-change gates passed. The known HMSFR rebuild drift is reported explicitly and does not authorize rewriting an accepted scientific product during this bounded release.

Human acceptance: **PENDING**. Formal freeze: **NO**.
