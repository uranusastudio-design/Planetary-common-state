# 20 · Deployment and rollback plan

> **Amendment 1 · 2026-12-23. DEPLOYED** as `9dba3ad2`; see
> `../PCS-MVL-V2-PRODUCTION-ACCEPTANCE-01.md`. After any deployment, wait until
> `node compare-deployment.mjs https://planetarycommonstate.org origin/main`
> reports no difference, then run the browser tests.
> The rollback point for this release is `68f59ecd`, the `main` it replaces, not
> `4122d921`: five later entry-page commits are on `main` and a return to
> `4122d921` would undo them. To roll back, `git revert -m 1 9dba3ad2` and push.

**DOCUMENT ONLY. NOTHING HAS BEEN DEPLOYED AND NOTHING HAS BEEN PUSHED.**
Date 2026-12-23 (Asia/Taipei).

## 0 · Current state

`feature/pcs-mvl-01`, local only. The Observatory is served by Cloudflare Pages
bound to the GitHub repository, so **pushing to `main` IS the deployment** —
there is no separate deploy step and no GitHub Actions workflow to gate it.
There is therefore no such thing here as "push to see if it works".

`RELEASE_CANDIDATE = HOLD`, so what follows is contingency, not a schedule.

## 1 · Before any push

1. Alvin reviews this delivery and decides on the four failing gates
   (CAP-04, CAP-02 third criterion, CAP-05, G-U7-01 / U8 step 4).
2. Decide `HISTORICAL_REMEDIATION`, still `PENDING_DECISION`: 20 already-public
   commits carry removed source fragments. A force-push rewrite is the only way
   to remove them and it breaks every existing clone and link. **This plan does
   not propose one** — force push and history rewriting are forbidden here.
3. Confirm nothing in the push contains credentials, private data, unauthorized
   paper text, a virtual environment, or a Lean cache. The known exclusions are
   `PCS_OBSERVATORY/lean/.lake` (gitignored) and the venv (locally excluded).
4. Re-read `../PCS-MVL-V2-CAP05-FINAL-01.md` §4: the anonymous-clone reproduction
   can only be done after publication, and it tests whether anything the suite
   needs is untracked or ignored.
5. `docs/` is served and the repository is public: **a 200 means nothing on this
   host — read the body.** A missing path returns 200 with the Observatory's
   redirect page.

## 2 · Deployment, if authorized

```bash
git log --oneline origin/main..HEAD        # read every commit before sending any
git diff --stat origin/main..HEAD          # confirm no other PCS module is touched
git push origin feature/pcs-mvl-01         # branch first, never straight to main
# open a PR, let it be read, then merge
```

No force push. No history rewriting. If a conflict, a security finding, or an
unmet release condition appears, stop that part and report rather than working
around it.

Then verify by **reading response bodies**, not status codes.

## 3 · Rollback

`../ROLLBACK.md` covers MVL v1 and its reasoning still holds: this layer adds
files and a navigation entry and removes nothing, so a rollback is a revert plus
a cache consideration.

| Want to undo | Do |
| --- | --- |
| the page only | remove the navigation entry; the files stay, unreachable |
| this release | `git revert` the merge; re-mint the `?v=` cache tokens |
| everything since v1 | reset to `4122d921`, the PRODUCTION_FROZEN baseline |

**Rollback baseline for this release: `4122d921`.**

**The `?v=` chain moves as one.** A partial re-mint leaves the page loading a
mixture of old and new assets, which has happened before. After any rollback,
re-check the served page for stale tokens — verifying the files is not verifying
the page.

## 4 · What rollback does not undo

- Anything already fetched and cached by a reader.
- The 20 public commits carrying source fragments; see item 13.
- Any DOI or external citation, if one is ever minted.

## 5 · Claims the public page may not make

- That PCS automatically verifies natural-language papers. It does not; prose
  review separates 1 of 3 control classes.
- That any Millennium Prize problem has been verified or solved.
- That the site runs Lean online. **The toolchain runs on a developer machine
  and the result comes from a recorded build log; it is NOT present in the
  deployed Worker, which has no filesystem to put it on.** `proof-check.mjs`
  states this in its own text and the page must not contradict it.
- Any capability percentage derived from a test pass rate.
