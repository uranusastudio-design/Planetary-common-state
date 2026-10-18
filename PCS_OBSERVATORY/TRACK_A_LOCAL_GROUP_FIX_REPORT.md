# Track A Local Group Minimal Remediation Report

**Date:** 2026-10-17 (Asia/Taipei)  
**Scope:** Level 9 — Local Group bounded UX remediation  
**Actual integration base:** `499a56ff866be603cacde0bc12bbd4ceb7b4c784`  
**Runtime implementation commit:** `7ae4b03d03195d791060c2a81eebbb3484fde276`  
**Human acceptance:** PENDING  
**Formal freeze:** NO

## Release result

The three scoped defects passed local and production real-browser QA. The runtime commit was pushed normally to `origin/main` and deployed by the established Cloudflare Pages workflow as deployment `10e326e5-7fdb-44e6-9c37-03ab6fad6889`.

## Scoped defects

### 1. M31 search and focus — PASS

- `M31` and `Andromeda` resolve to the existing canonical object `mcconnachie2012:029:Andromeda`.
- A trusted keyboard Enter submission selects Andromeda and reports `Andromeda · 783 kpc · Sb`.
- The object card preserves the aliases `M31`, `NGC 224`, and `UGC 454`.
- Focus starts a rendered camera flight to the canonical object and changes the camera position.
- No coordinates or representative geometry were substituted.

Implementation: the existing Phase 3 search form now routes input Enter through `requestSubmit()`. Canonical search data and coordinates were not changed.

### 2. Mobile header — PASS

At `390×844`, the rendered interface keeps all of the following readable and non-overlapping:

- `Level 9 — Local Group`
- `Heliocentric Galactic Cartesian · J2000`
- Physical 3D indicator
- Back control
- pointer / wheel interaction guidance

Desktop `1440×900` and tablet `768×1024` also passed without horizontal overflow or header/hint overlap.

### 3. Track B empty state — PASS

- The Local Group route exposes five registered static scientific products.
- The selected product title is `SCIENTIFIC PLATE — GALAXY CATALOG`.
- The misleading text `NO REGISTERED SCIENTIFIC VIEW SEQUENCE` is absent.
- The replacement copy distinguishes an unavailable temporal/geometric sequence from available static Cartography products.
- No product registration or frozen scientific contract was changed.

## Scientific invariants

| Invariant | Result |
|---|---:|
| McConnachie 2012 canonical records | 102 — PASS |
| Coordinate frame | J2000 heliocentric Galactic Cartesian — unchanged |
| Invented Local Group boundary | 0 — PASS |
| Canonical normalized source SHA-256 | `c622c12a47d7cedd753b4851c9c6f1c938ef66236b32b084459abfcfe9c36351` |
| Raw TSV SHA-256 | `15454e33f672af4f066b767607f4a4bfbeead5e2ef82bdc1444312c146478ef5` |
| Frozen 114-product registry SHA-256 | `eb57f556796a841772a3074b7ba5b986556c2a65776a39c7e5dba1c7948167e7` |
| Frozen 68-temporal registry SHA-256 | `ec716a5ea68fd4cf9fb3c2ef19a0d40caee2a75957780d942b8302bee5c13b24` |

No science payload, source catalog, coordinate, source hash, product registry, or temporal registry was modified.

## Automated tests

- Targeted: **31/31 PASS**.
- Applicable full regression: **3140 total / 3132 PASS / 2 FAIL / 6 SKIP**.
- Both failures are the inherited `deploy-cache-tokens.test.js` closure/token assertions and reproduce against a clean archive of base `499a56ff`. They are recorded separately and are not introduced by this remediation.
- Accordingly, this report does **not** claim full-regression PASS.

## Real-browser QA

Chromium used hardware WebGL (`webgl: true`) and CDP-dispatched visible mouse/keyboard inputs.

### Local

- M31 search / selection / focus: PASS
- pointer rotation / wheel zoom: PASS
- desktop / tablet / mobile: PASS
- Track A/B static-product parity: PASS
- console exceptions: 0
- required network failures: 0

### Production

Base: `https://planetarycommonstate.org/PCS_OBSERVATORY/`

- M31 search / selection / camera flight: PASS
- pointer rotation / wheel zoom: PASS
- desktop `1440×900`: PASS
- tablet `768×1024`: PASS
- mobile `390×844`: PASS
- Track B Local Group static products: 5; empty-state wording: PASS
- WebGL: PASS
- console exceptions: 0
- required network failures: 0
- external network failures: 0

Production screenshots and machine report are retained locally under `PCS_OBSERVATORY/test-results/track-a-local-group-fix-production-7ae4b03d/` and are intentionally not committed as runtime source.

## Production asset verification

The custom domain matched the deployed runtime artifacts:

- `deep-space.js`: `5738cb0217e00b5b66069b9af3fb26a665c553bb73eb395da6da379d0734f255`
- `deep-space.css`: `f46ecf41b441c40cf3aa7ba726468b3c48d6593ca729df43836d747b561656bd`
- `scientific-cartography/sequence-viewer.js`: `5d61b5eb0eac041638c4b3982dbf81910cb88f87e0281f0dc14b9dbfa9b77394`

## Remaining limitation and acceptance checklist

- The inherited deploy-cache-token failures remain unresolved outside this bounded remediation.
- Automated QA is not human scientific acceptance.
- Human reviewer should confirm M31 keyboard search/focus, mobile header readability, and the Track B static-product message on the public site.
- Human acceptance remains **PENDING**; formal freeze remains **NO**.
