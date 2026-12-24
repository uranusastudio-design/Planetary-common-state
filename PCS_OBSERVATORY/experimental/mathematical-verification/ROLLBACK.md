# MVL v1: how to take it back out

> **To put back the release before this one · 2026-12-24.** The rest of this file is
> about v1 and removes the laboratory altogether. To return to `6b154b4b`, on an
> up-to-date `main`:
>
> ```bash
> git restore --source=6b154b4b --staged --worktree -- PCS_OBSERVATORY/experimental/mathematical-verification PCS_OBSERVATORY/lean
> ```
>
> Then commit and push, without force. It touches these two folders only, so later
> work on other PCS modules stays. Tried on 2026-12-24 in a separate clone: the result
> was identical to `6b154b4b`. That version still has the defects PAPER-01 to
> PAPER-08. The release before it is `ae65d454`. Check the site afterwards with
> `node compare-deployment.mjs https://planetarycommonstate.org HEAD`.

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

## What a full rollback must remove

GPT's ruling of 2026-12-18 made this explicit, and it is worth stating
because "take the page down" is not the whole change. A full rollback
restores **all four** of this release's additions:

| addition | restore by | note |
|---|---|---|
| the laboratory page and its modules | revert the commits | self-contained; nothing else imports it |
| the research-navigation entry in `PCS_OBSERVATORY/index.html` | revert the one line | the visible part; leaving it behind gives a 404 |
| the `## Open Research Verification` section of `README.md` | revert the section | points at a page that would no longer exist |
| `.github/ISSUE_TEMPLATE/` (six files) | revert, **or keep deliberately** | see below |

Leaving the navigation entry while removing the page is the failure mode to
avoid: a visitor clicks a link in the frozen observatory and lands on
nothing. If only a partial rollback is wanted, remove the entry **first**.

### Cache and stale links

- **Measured on production 2026-12-19, and it corrects what this document
  said before.** A path that does not exist on this host does **not** 404.
  It returns **HTTP 200** with the observatory's redirect page, which sends
  the visitor to `/PCS_OBSERVATORY/`. So after a rollback an old link does
  not announce that the page is gone — it quietly lands the visitor on the
  observatory home, and no crawler, linker or monitor ever learns of the
  removal. That is tolerable for a human and misleading for a machine.
  Anyone checking a rollback must read the body, never the status code.
- The `?v=mvl-1` token is a cache-buster only. `?v=mvl-OLD` returns the same
  file with 200, because the static host ignores the query string. The token
  changes what a browser fetches, not what the server serves.
- No existing `?v=` token changes, because the page was never in the frozen
  deploy closure. No re-mint is needed on the way out, just as none was
  needed on the way in.
- A visitor holding the page open keeps a working copy in memory until they
  reload. Nothing they do there reaches a server, so there is no stale write
  to worry about.
- External links to `/experimental/mathematical-verification/` will return
  200 and the redirect page, as measured above — not 404. If a withdrawal
  should be visible as a withdrawal, that needs a deliberate 404 or a 410,
  which this host does not give by default and which nobody has asked for.
- Cache headers measured on production: the page, the modules and the
  entry all come back `must-revalidate` with ETags, so a change is picked up
  on the next load. `mvl.css` is the exception — Cloudflare gives it
  `max-age=14400`, so a warm visitor can hold stylesheet bytes for up to
  four hours. Its `?v=` token is what moves them off it, which is why the
  token exists. Cold and warm fetches returned identical bytes.
- Verify after deploying a rollback: load the observatory with a **cold
  cache** and confirm the entry is gone, then with a **warm cache** (hard
  reload off) and confirm the same, since the observatory's own HTML may be
  cached.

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
