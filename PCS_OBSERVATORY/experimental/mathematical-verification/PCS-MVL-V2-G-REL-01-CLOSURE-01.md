# G-REL-01 · closure record

> **Record of 2026-12-23.** Statuses and counts are those of that day. What is true now: `PCS-MVL-CURRENT-STATUS.md`.

**Date:** 2026-12-23 (Asia/Taipei) · **Severity:** `P0 / RELEASE_BLOCKER`

```
G-REL-01            = CLOSED
BROWSER_ACCEPTANCE  = PASS (local server, real Chrome)
ENGINEERING_VERSION = FROZEN
```

The failure record is `PCS-MVL-V2-RELEASE-BLOCKER-01.md`. It stays as written.
Production is recorded in `PCS-MVL-V2-PRODUCTION-ACCEPTANCE-01.md`.

## 1 · What was wrong

U4 made the report builder check execution records. That check hashes with
SHA-256, and the hash came from a static `import … from 'node:crypto'` in
`execution-record.mjs` and `source-contract.mjs`. A browser cannot resolve a
`node:` address. One module that fails to load stops every module that imports
it, so `mvl.mjs` never ran: the page appeared, and every control on it was dead.

It entered at `2d9e81d5` and lasted 32 commits. All 440 tests ran in Node, where
the import works. The one test that looked at the page's modules read only the
imports of `mvl.mjs`; the fault was two levels below.

## 2 · The fix

`sha256.mjs` is one synchronous SHA-256 (FIPS 180-4) with no imports. Node and
the browser run the same file.

`crypto.subtle` was considered and not used. It is asynchronous, so every
function between the hash and the report would have had to change, and it exists
only in secure contexts, so the page would have behaved differently by address.
Splitting the evidence check out of the page was not considered acceptable: the
browser would then have used a weaker standard than Node.

### Reopened modules

| Module | Was frozen at | Change |
| --- | --- | --- |
| `source-contract.mjs` | `2d9e81d5` | the import; `contentDigest` calls `sha256Hex`; the `Buffer.isBuffer` test first asks whether `Buffer` exists |
| `execution-record.mjs` | `2d9e81d5` | the import; `executionId` calls `sha256Hex` |

`verification-report.mjs` was authorized for reopening and did not need it. The
other **14 of 16** frozen modules are byte-identical to their freeze commits
(`u4-reopen-g-rel-01/raw/frozen-modules.out`). Before-copies and diffs are in
`u4-reopen-g-rel-01/raw/`.

Unchanged: SHA-256, the serialization rules, the semantic snapshot, source
checking, execution attribution, derived report statuses, and every refusal.

## 3 · Evidence that nothing was weakened

| Question | Result | Evidence |
| --- | --- | --- |
| Is the new hash SHA-256? | agrees with `node:crypto` on every length 0–200, 1,500 random strings including lone surrogates, and four published vectors | `browser-graph.test.mjs` |
| Does U4 still answer as it did when frozen? | 100,496 characters of scenario output, **identical** | `raw/compare-with-frozen-u4.out` |
| Do Node and the browser agree? | the same scenarios, **identical** in Chrome | `browser-e2e.test.mjs` |
| 102 historical controls | eight families, **0 differing lines** before against after | `raw/historical-controls.out` |
| Mutations of the reopened code | **20 of 20 caught** | `raw/mutations-round2.out` |

The scenarios cover complete evidence, tampered content, missing content, a
missing hash, swapped semantics, another source, copied and edited records,
another domain or formula, and a caller supplying its own verdict.

The first mutation round caught 18 of 20 and is kept (`mutations-round1.out`).
The two survivors removed the checks that notice an edited result and an edited
input. The records were still refused, because an edited record is a copy, so the
new tests could not tell the checks were gone. They now require the stated reason.

## 4 · The permanent browser test

`browser-e2e.test.mjs` drives the page in a real Chrome, 15 tests: the module
graph, EN / 中文, import (example, DOI, arXiv, formula, prose, `.tex`, PDF),
evaluation, the input guard, report and downloads, privacy, limits and links,
desktop 1280 and mobile 390, and Node against browser.

Four are negative controls that put a defect back and must see it: a static
`node:` import, a bare package import, a Node global at load, and a Node global
on a path reached only when bytes are offered. That last one loads cleanly; only
the comparison with Node finds it.

With no browser installed the file **fails**. A suite that went green by not
looking is how this defect survived.

The page has no counterexample button. A visitor checks a witness by evaluating
both sides, which is tested; the counterexample modules are covered by the
Node-against-browser comparison.

## 5 · Regression, on the tree that is released

At merge `e05554c0`, which contains `origin/main` `68f59ecd`; repeated on the
freeze commit, see the freeze record.

| Suite | Result |
| --- | --- |
| MVL in Node | 449 / 449, skipped 0 |
| MVL in Chrome | 15 / 15, skipped 0 |
| 4D viewer · geometric evolution and 5D · PCS-GEF | 45 / 45 · 139 / 139 · 19 / 19 |
| Observatory, `PCS_OBSERVATORY/*.test.*` | 3672 of 3678; **5 fail, 1 skipped** |
| Scientific Cartography freeze | no errors |

**The five Observatory failures are not from this release.** The same five fail on
a clean extraction of `origin/main`, and this branch changes no file outside the
MVL and Lean directories. They were not repaired here.
`raw/final/observatory-root.out` names them.

## 6 · Found on the way

| Finding | Action |
| --- | --- |
| The page said every action makes zero requests. The first Evaluate makes two, for the calculation engine. Measured on the live v1 page as well (`raw/privacy-requests.out`). Nothing typed was in either | sentence corrected in both languages; now tested |
| The example commands did `git clone` and then `cd` into a folder that is one level down | corrected; now tested |
| `public-channel.test.mjs` checked only direct imports for network calls | `browser-graph.test.mjs` checks every module at every depth |
| `.claude/launch.json` was committed by accident in `21001843` | returned to the version on `main` |
| The browser console text in `final-delivery/raw/release-blocker-g-rel-01.out` was typed in by hand, not captured | kept; captured output is in `raw/browser-unfixed-branch.out` and `raw/browser-v1-control.out` |
| 31 historical controls name a scratch folder that a reboot cleared, so they cannot run as committed | originals untouched; run through relocated copies by `run-historical-controls.sh` |
| Switching language replaces the privacy paragraph's text, which drops its link to the privacy record. The live v1 page does this too | **not fixed**; recorded as a known defect |

## 7 · What this does not show

One browser was used, Chrome 159 on macOS. Mobile is Chrome's emulation at
390 × 844, not a phone. Safari and Firefox were not run.

Values computed and **UNVALIDATED**.
