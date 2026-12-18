# MVL v1: how to take it back out

Written before deployment, because a rollback plan composed during an
incident is not a plan. Gate G12 of `PCS-MVL-V1-ACCEPTANCE-01` failed until
this file existed, which is the point of having the gate.

## What is being added

Ten commits on `feature/pcs-mvl-01`, base `cf885509`. Outside
`PCS_OBSERVATORY/experimental/mathematical-verification/` they touch eight
files and add 389 lines, deleting none:

- `.github/ISSUE_TEMPLATE/` — six new files, not served to visitors
- `README.md` — one new section
- `PCS_OBSERVATORY/index.html` — **one line**, the research-navigation entry

## Why rollback is cheap here

The new page is **additive and self-contained**:

- It is not in the frozen deploy closure. None of the 87 hashed assets in
  `frozen-assets.json` is touched, and no existing `?v=` token needs
  re-minting — so removing the page cannot leave a stale token behind.
- It loads nothing from the observatory's runtime. The one shared module it
  reads, `geometric-evolution/expression.mjs`, it only imports; it does not
  modify it.
- It attaches no handler to `app.js` and registers no `data-solar-target`, so
  the frozen body-selection path never sees it.
- It makes no network request after load, writes nothing to storage, and
  touches no backend, D1, R2, KV or cron. There is no state to unwind.

So a rollback removes files. It does not have to repair anything.

## Rollback, in order of how much you want to undo

**1. Hide the entry only** (seconds; the page stays reachable by URL).
Revert the single line in `PCS_OBSERVATORY/index.html`. Use this if the entry
is in the wrong place or the wording is wrong, but the laboratory itself is
fine.

**2. Take the page down** (the usual rollback). Revert the ten commits as a
range and redeploy:

```
git revert --no-commit cf885509..feature/pcs-mvl-01 && git commit
```

Visitors holding the page open see it stop loading its modules on the next
reload; nothing they produced is lost, because every report they built was
already downloaded to their own disk.

**3. Reset the branch** (if nothing was merged). `feature/pcs-mvl-01` is not
pushed. Deleting it removes the work entirely; `cf885509` is untouched.

## What rollback does not undo

- **Reports visitors downloaded.** They are on their machines and are theirs.
  This is the design, not a leak: nothing was ever uploaded.
- **GitHub issues people opened.** Issues outlive the templates. Removing the
  templates does not close or hide them, and should not.
- **The `.github/ISSUE_TEMPLATE/` files, if you revert only the page.** They
  are independent; decide separately whether the reporting channel stays
  open while the laboratory is down.

## Checks to run after a rollback

1. The observatory entry page loads and the intro screen is unchanged.
2. The research navigation shows Scientific Cartography and 4D Viewer, and
   the Mathematical Verification entry is gone.
3. Body selection, the residual panel, the Earth layers and the seasonal
   effects behave as before — these were never touched, so a change here
   would mean the rollback itself went wrong.
4. `node --test` in `pcs-4d-layered-viewer/geometric-evolution/` still
   reports 139 passing.

## Rollback base

`cf885509a12741862073b3e55952ad0b89d9932b` (`origin/main` at the time
`feature/pcs-mvl-01` was cut). Recorded 2026-12-18. Deployment is
`NOT_AUTHORIZED`; this document describes an undo for a thing that has not
been done.
