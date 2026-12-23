# PCS-MVL-V1-ACCEPTANCE-01 — accepted

> **Record of 2026-12-19.** Statuses and counts are those of that day. What is true now: `PCS-MVL-CURRENT-STATUS.md`.

**Alvin, 2026-12-19 (Asia/Taipei): 「驗收通過 接受這個版本」.**

Hands-on acceptance of the Mathematical Verification Laboratory, run by
Alvin against a local server at `http://localhost:4179/`, is **PASSED**.

| | |
|---|---|
| Version accepted | PCS-MVL-V1-RC1 |
| Identity | the 7 served-asset hashes **and** the observatory entry line, in `papers/mvl-v1-release-candidate.json` |
| Local gates | 10 PASS, G08 and G12 `REQUIRES_PRODUCTION` |
| Tests | MVL 178, geometric-evolution 139 |
| Entry copy | decided by Alvin, GPT's wording |
| **Deployment** | **AUTHORIZED by Alvin, 2026-12-19: 「推上去部署」** |

## What this acceptance means

The laboratory behaves as described, and its limits are stated honestly.

## What it does not mean

It does **not** mean arXiv:2611.38136v2 has been verified, that RH or GRH is
established, that Proposition 47.1 holds, or that any proof has been
checked. All three remain `NOT_ESTABLISHED`. Acceptance by itself did not deploy the page,
and at the time it was given no production gate had been run: G08 (the privacy
canary) and G12 (cache and rollback) were measured locally only, and a local
result may never be written into a production column.

## The limits that were accepted, not resolved

Accepting the version accepted these as they stand. None is fixed:

1. **Lean is not installed** and the page offers no Lean interface.
2. **PDF import always holds.** No text is extracted from a PDF.
3. **SymPy runs only in a repository-side virtualenv**, unreachable from the
   page. No visitor can run a check.
4. **No SymPy check has been run against the paper.** Of its 2,869 displayed
   formulas, 2,802 carry no stated domain, so none is checkable without a
   human supplying one.
5. **4 of the paper's 80 statements have been read.** 2 questions open, 0
   defects found — and 0 defects found is not 0 defects.
6. **Reachability was not established for 53 statements.** That is a property
   of the parser, not a finding about the paper.
7. **The privacy measurement is `VERIFIED_FOR_THIS_BUILD`** against a local
   static server. The deployed site has not been measured.

## Still ahead, in order

1. Alvin's explicit deployment authorization — **given 2026-12-19, as a
   second and separate decision after the acceptance above**.
2. Push to main, which deploys planetarycommonstate.org via Cloudflare
   Pages. There is no separate deploy step and no staging: the push is the
   deployment.
3. Re-run G08 on the live site, and G12 for cold cache, warm cache and
   rollback feasibility; run the production-applicable items of the other
   ten.
4. `PRODUCTION_FROZEN`, only if all applicable gates pass. Any major defect
   or freeze violation stops it and rolls back per `ROLLBACK.md`.

`PCS-RH-001-PROOF-AUDIT` (the I₀ condition check and the unread statements)
is a separate research line and does not block any of the above.
