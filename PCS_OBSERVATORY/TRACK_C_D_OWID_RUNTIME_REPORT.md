# Track C and D · one cause, not two

Read-only. Nothing deployed, nothing changed in the backend.

## Both symptoms are the same failure: the invocation is killed

Cloudflare's own outcome counters for `pcs-backend`, last 36 hours:

| route | outcome | count |
|---|---|---|
| `GET /api/owid/datasets` | **exceededCpu** | 19 |
| `GET /api/layers` | **exceededCpu** | 18 |
| `GET /api/aviation` | **exceededCpu** | 11 |
| `GET /api/domain-readiness` | **exceededCpu** | 8 |
| cron `15 0 * * *` | **exceededCpu** | 1 |
| `GET /api/system-status` | canceled | 7 |
| `GET /api/mass-gatherings` | canceled | 2 |

`exceededCpu` means the Worker ran out of CPU time and was terminated mid-flight.

## Track C · why `retrievedAt` froze

The connector (private `-PCS-Backend`, `cloudflare/src/providers/owid/`) works
like this:

- `cacheTtlSeconds` 6 h, `staleTtlSeconds` 7 d in KV;
- a request older than the TTL triggers a live refresh;
- on success it writes the cache and stamps `retrievedAt = now`;
- **on any error, if a cached copy exists, it returns that copy** with
  `cacheStatus: "STALE_FALLBACK"` and keeps the old `retrievedAt`.

`/api/owid/datasets` refreshes all eighteen datasets in one `Promise.all`, each
fetching a CSV **and** a metadata document and parsing the CSV — up to
thirty-six subrequests and eighteen parses in a single invocation. When that
exceeds the CPU limit the invocation dies before any cache write, so every
dataset falls back together and the timestamp does not move. That is exactly
what the page showed: eighteen of eighteen `STALE_FALLBACK`, all frozen at
`2026-10-20T03:10:16Z`.

It is not a broken cron and not a broken upstream. OWID answered correctly
throughout, and a **single**-dataset request — two subrequests instead of
thirty-six — succeeds. At `2026-10-21T08:34:23.678Z` a list request did
complete, and all eighteen now read `HIT · AVAILABLE` with that one shared
millisecond-identical timestamp: one successful batch, not eighteen refreshes.

So the four stages separate cleanly:

| stage | state |
|---|---|
| cron triggered | yes (one run also died of `exceededCpu`) |
| upstream fetched | yes when reached; OWID was never the failure |
| **storage committed** | **no — the invocation is killed before the write** |
| response built | yes, from the previous cache, correctly labelled stale |

## Track D · the CORS errors are not a CORS problem

`routes.js` sets `access-control-allow-origin: *` on **every** OWID response,
including its error responses, and a live call confirms the header on a 200.

A Worker killed by `exceededCpu` never reaches that code. Cloudflare returns
its own error page, which carries none of the handler's headers — so the
browser reports "No 'Access-Control-Allow-Origin' header is present" for a
request that failed for an entirely different reason. The 500s seen beside it
are the same event.

`canceled` on `/api/system-status` and `/api/mass-gatherings` is a third thing
again: the client went away before the response, which is what page navigation
looks like from the server.

My earlier guess — "concurrency spike at startup" — was the right
neighbourhood and the wrong mechanism, and it should not have been offered as
a cause. The mechanism is per-invocation CPU, not connection pressure.

## What would fix it, for whoever owns the backend

Not mine to change, and recorded here rather than done:

- the fan-out routes do their work per invocation; the eighteen datasets could
  refresh one at a time behind `ctx.waitUntil`, or on a schedule that writes
  the cache, so that a reader never pays for eighteen parses at once;
- a refresh that dies should be distinguishable on the page from a refresh
  that was never attempted — today both arrive as `STALE_FALLBACK`;
- `lastRefreshError` already exists on the per-dataset payload and is dropped
  by the list summary, so the one field that says *why* never reaches a reader.
