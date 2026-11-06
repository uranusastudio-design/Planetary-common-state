# Track A · Production-to-repository difference report

Read-only. Nothing was deployed, changed, or overwritten. No secret value was
read or recorded; only binding **names**, which Cloudflare returns as metadata.

## The headline is a correction

I reported that the live Worker's code was not in version control, and that
report is what got the item classified P0. **It was wrong, and it was wrong
because of how I searched.** I searched this repository and concluded from its
absence here that it was absent everywhere.

The Worker's source is in version control. It lives in the private repository
`-PCS-Backend`, where it was put deliberately on 2026-08-22 by commit
`3f856180` — *"privacy: slim public repo — move engine/backend/research/
manuscript to private repos"*. The OWID route is at
`cloudflare/src/providers/owid/` (seven files: `client.js`, `index.js`,
`normalizer.js`, `parser.js`, `registry.js`, `routes.js`, `types.js`).

## Production matches that repository exactly

| | Cloudflare (live) | `-PCS-Backend` |
|---|---|---|
| Last deployment | 2026-09-09T13:46:07Z | last updated 2026-09-09 |
| Commits after the deployed version | — | **0** |
| Cron schedules | `0 * * * *` · `0 */6 * * *` · `15 0 * * *` · `30 1 * * 1` · `45 23 * * *` | identical set |
| R2 | `pcs-corpus`, `pcs-earth-artifacts` | both declared |
| D1 / KV | `PCS_DB` / `PCS_CACHE` | identical ids |

There is no drift between the deployed Worker and its repository. The earlier
"cron mismatch" was a comparison against the wrong file.

## What is actually wrong, and it is smaller

This public repository still carries `cloudflare/wrangler.toml`, left behind by
the August privacy split. It is **not** the config production runs, and it does
not match it:

- it declares **4** crons (`*/15 * * * *` among them, which has never run in
  production) against the live **5**;
- it declares **no R2 buckets**, while the live Worker binds two.

Deploying from this directory would therefore remove two R2 bindings and
rewrite the schedule. The file reads like the backend's config and is not. That
is the hazard worth fixing here: either delete the stale `cloudflare/` leftover
from the public repo, or mark it plainly as a non-deployable remnant.

## What this changes about the OWID staleness

Track C is now ordinary work rather than archaeology: the refresh code is
readable. The observed facts are unchanged — `generatedAt` advances on every
request while `retrievedAt` has not moved since `2026-10-20T03:10:16Z`, and
OWID upstream answers correctly when called directly — so the cron fires and
the fetched values are not being committed to storage. That is a bug in code we
can read, not a missing-source problem.

## Deployment-integrity finding: unchanged

Nothing here affects the front-end finding. 166 executable assets run across 24
pages; 85 are inside the deploy closure and 81 are not, and that remains a real
and separate defect.
