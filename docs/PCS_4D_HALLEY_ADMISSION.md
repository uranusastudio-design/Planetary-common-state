# Halley admission to the 4D orbital comparison

Task date: 2026-11-27 (Asia/Taipei). Baseline: `deda7233514d4b9cb86b599c8b6f13e011ade377`; branch `codex/4d-halley-orbit`.

## Task contract

The user identified that 1P/Halley was missing from the orbital object checklist. DEMO V1 includes Halley's static orbital geometry and multi-view products, but the frozen temporal catalog contains no Halley trajectory. Archive inclusion therefore did not provide an orbital comparison entry.

Add `sbdb:1000036` / `1P/Halley` to that checklist, selectable with the existing bodies at the same 64 stored UTC epochs. Obtain the corresponding geometric state vectors directly from NASA/JPL Horizons using the existing validated UTC-to-TDB conversion. Preserve the response bytes, request, acquisition time, source version, frame, origin, units, uncertainty limitations and provenance. The viewer reads these stored ephemerides without local interpolation or propagation. The static 1,081-point osculating orbit remains a separate archive product, with no invented sample times.

Allowed changes: isolated 4D Viewer modules, separately versioned Halley source files, acceptance scripts and this audit record. Preserve all previous 16 admitted orbital products, all 218 archive entries, Scientific Cartography artifacts and hashes, Observation Body, the Phase 10 contract and the 314 repaired return records. Do not advance human scientific acceptance, FORMAL_FREEZE or Phase 11.

## Execution and acceptance

1. Query JPL Horizons for `DES=1P;CAP;NOFRAG`, Sun center `500@10`, ICRF / J2000 ecliptic, geometric vectors, AU and AU/TDB day at the 64 explicit TDB Julian dates corresponding to the frozen Earth trajectory's UTC epochs.
2. Verify the response identity, ephemeris version, frame, units, sample count, time mapping and every returned position/velocity. Preserve original response bytes and reproducibly build a separate read-only product; do not update frozen source artifacts.
3. Verify byte hashes before admitting the new product. Missing or corrupted source data must exclude Halley with a visible reason while leaving the existing sources available.
4. Test Earth/Halley exact-time comparison, source-vector equality, velocity direction, export metadata and the unchanged original 16 contracts. Keep full-orbit geometry and finite-time ephemerides scientifically distinct.
5. Verify the visible checklist, archive-to-orbital selection, camera interactions, exports and desktop/mobile layout. Run existing scientific, archive, Phase 10 and freeze checks.
6. Push a scoped PR, deploy under the user's continuing publication authorization, and verify the public URL, data bytes and visible Halley controls before reporting completion.

Stop Halley admission if source identity, time mapping or coordinate frame cannot be verified. Never substitute a static orbit or simulated coordinates.

## Source and local verification

Retrieved 2026-11-27 at 17:05:10 Asia/Taipei. Horizons returned `1P/Halley`, solution `JPL#75`, Sun center `DE441`, ICRF / IAU76 J2000 ecliptic geometric states. The 64 UTC labels span 2026-06-01 through 2026-08-01. Two successful 32-epoch HTTPS queries preserve every returned body byte in `halley-source-v1/raw-response.json`; the request record retains both acquisition timestamps, URLs, parameter sets and individual response hashes. The complete-selection URL is a reproducible query recipe, not a claim that the rejected larger request succeeded.

This is a finite ephemeris segment outside the source's 1835–1994 observation arc, not a directly observed full revolution. All 64 velocities come directly from Horizons. Earth's frozen product supplies velocity only at its first epoch, so the other 63 Earth/Halley relative velocities remain unavailable. Original SBDB element errors and nongravitational parameters are retained as historical metadata, not used as state-vector covariance. License absence remains explicit.

The read-only parser rejects missing numeric fields instead of converting blanks to zero. Every accepted normalized position and velocity is checked against the original response; the UTC/TDB mapping, frame, origin, units and byte hashes are verified before admission. No local orbit interpolation or propagation occurs.

- **45/45** source, archive and scientific-analysis tests passed, including byte-for-byte preservation of all original 16 admitted contracts (`4ee143d507e95a38146463c1f36d2c8eece59a34a024e7f73aa1b3afba79f6ef`).
- **12/12** existing Cartography, 314-return and Phase 10 regressions passed. The frozen Cartography tree and 12 external source pins are unchanged.
- Existing cache/dependency guards passed. Archive manifest reproduction retains 218 entries / 14 registries / 1,320 source pins; isolated release verification covers 16 page, module and source assets.
- The new [Halley browser acceptance](evidence/pcs-4d-halley/halley-browser-report.json), existing [orbital acceptance](evidence/pcs-4d-halley/orbital-browser-report.json) and [archive acceptance](evidence/pcs-4d-halley/archive-browser-report.json) passed. They cover real rendered Halley position and velocity, all 64 same-time samples, exports, camera invariance, archive entry, 390px layout and source-failure isolation; zero uncaught page errors.

The Halley archive button opens the separately sourced state-vector product. It does not reinterpret the static osculating orbit's 1,081 vertices as temporal samples. The existing frozen engine and Phase 10 comparison contract remain unchanged. Level 14/15, purple-bubble scaling and human scientific acceptance are not expanded by this repair.

Reproduce the new source checks offline:

```sh
node PCS_OBSERVATORY/experimental/pcs-4d-layered-viewer/build-halley-source.mjs --check
node --test PCS_OBSERVATORY/experimental/pcs-4d-layered-viewer/halley-data.test.mjs
node PCS_OBSERVATORY/experimental/pcs-4d-layered-viewer/halley.browser.acceptance.cjs
```

Publication evidence will be recorded on the associated PR after the actual public URL is verified.
