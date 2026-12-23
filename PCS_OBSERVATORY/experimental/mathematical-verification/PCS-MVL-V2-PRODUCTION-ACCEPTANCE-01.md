# PCS-MVL V2 · production acceptance

> **Record of 2026-12-23.** Statuses and counts are those of that day. What is true now: `PCS-MVL-CURRENT-STATUS.md`.

**Date:** 2026-12-23 (Asia/Taipei) · **Site:** <https://planetarycommonstate.org/>

```
DEPLOYMENT_STATUS     = DEPLOYED
PRODUCTION_ACCEPTANCE = PASS
RELEASE_SCOPE         = LIMITED_ENGINEERING_RELEASE
```

| | |
| --- | --- |
| freeze commit | `d365cd03` |
| deployed as | merge `9dba3ad2`, pull request 26, no force push |
| replaced | `68f59ecd`, which is the rollback point |

## Results

| Check | Result | Evidence in `u4-reopen-g-rel-01/raw/` |
| --- | --- | --- |
| Full regression on the freeze commit | 464 / 464; 4D 45, geometric evolution 139, GEF 19 | `freeze/` |
| Cloudflare preview, before merging | Chrome 11 / 11; 378 of 378 files identical to git | `preview-*.out` |
| Production, real Chrome, desktop and mobile | **11 / 11**, twice in a row | `production/browser-run{1,2}.out` |
| Production files against `main` | **378 of 378** identical | `production/compare.out` |
| Other PCS modules | **450 of 450** files identical, before and after; Observatory, 4D viewer, PCS-GEF, Cartography and the Clay tribute open | `production/compare.out`, `production/other-modules.out` |
| Entry link from the Observatory | opens the laboratory | `production/other-modules.out` |
| Anonymous public clone, newly installed dependencies | **464 / 464**, skipped 0; Lean `cap04` builds | `production/public-clone-*.out` |
| Lightweight public clone, 31 MB | **464 / 464**, skipped 0 | `production/public-sparse-clone.out` |

In a run against a website, 4 of the 15 browser tests are left out: they serve a
broken page on purpose and run only locally.

## The first production run failed, and why

> **Amendment 1 · 2026-12-24 (CROSS-06).** The cause below is stated more strongly
> than the evidence allows. What was recorded: 119 of 378 files were missing or
> old at 20:29:24 UTC, and the failed answer is the one the old importer gives.
> What was not recorded: the bytes that browser received. So the failure is
> **consistent with** a page loaded from a mixture of old and new modules; that
> the browser "had received the old module" is an inference, and why the files
> were mixed was not established. The sentence "for about a minute" describes
> this one deployment; the next took about three. The rule in bold still holds.

It began seconds after Cloudflare reported success. One browser test failed and
119 files were missing or old (`production/attempt-1/`). About a minute later all
378 files matched.

The failed test was checked separately, not put down to timing. It gives the page
an English sentence and expects it to be held. The importer that was live before
this release answers `EXTRACTION_VERIFIED`, which is exactly what the test saw;
the released importer answers `EXTRACTION_HOLD`
(`production/attempt-1/diagnosis.out`). The browser had received the old module.

So for about a minute after a deployment a visitor can receive a mixture of old
and new modules. **Wait for `compare-deployment.mjs` to report no difference
before accepting a deployment.** A rollback was not needed.

In that first file the home folder has been replaced by `~`. Nothing else was changed.

## Limits

- One browser, Chrome 159 on macOS. Mobile is emulated at 390 × 844.
- Everything here was run by PCS on one computer. Independent acceptance has not
  happened yet; it starts at `PCS-MVL-V2-MUSE-ACCEPTANCE-01.md`.
- No capability verdict changes. See `PCS-MVL-V2-FREEZE-RECORD-01.md`.

Values computed and **UNVALIDATED**.
