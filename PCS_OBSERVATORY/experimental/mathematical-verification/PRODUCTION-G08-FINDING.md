# G08 on production: FAIL — the page says "no analytics", and production has analytics

> **Record of 2026-12-19.** Statuses and counts are those of that day. What is true now: `PCS-MVL-CURRENT-STATUS.md`.

Measured 2026-12-19 against the live site, after deployment, with canary
`PCSPRODCANARY8H3TQZ62WXNV` placed in a `\label`, a statement body and a
proof body, then: import → read → evaluate → build report → 中文 → EN →
download JSON → download Markdown.

## What was measured

Ten requests. Eight are the page's own static assets over GET, same-origin.
**Two are `POST https://planetarycommonstate.org/cdn-cgi/rum` → 204**, and
the document loads a third-party script from
`static.cloudflareinsights.com/beacon.min.js`.

That script is **not in the repository**. `grep` finds it in no committed
HTML. Cloudflare injects it at the edge into HTML responses whose `Accept`
header looks like a browser's — which is why a plain `curl` does not see it
and a real visitor always does.

## Scope: pre-existing and site-wide, not caused by this release

| page | beacon injected |
|---|---|
| `/PCS_OBSERVATORY/` | yes |
| `/PCS_OBSERVATORY/experimental/pcs-4d-layered-viewer/` | yes |
| `/PCS_OBSERVATORY/experimental/mathematical-verification/` | yes |

Every page on the zone already had it. The deployment did not introduce it.

## Why it is still a failure here

This page, alone among them, makes the claim. It says **"Your file does not
leave this page"** and **"PCS keeps no..."**, and `PRIVACY-ACCEPTANCE.md`
recorded **"zero third-party resources; no analytics"**. That sentence was
true of the local static server it was measured against. **It is not true of
the live site.** A privacy claim that holds only where nobody visits is the
kind of statement this laboratory exists to refuse.

## What is and is not established

- **Established:** the page's own code makes no network request after load.
  The canary appears in no request URL, and the page's own output never
  contained it.
- **NOT established:** that the RUM beacon carries nothing of the visitor's
  content. The POST body could not be read with the tools used here.
  Cloudflare documents RUM as collecting performance timings and the URL,
  not form contents — but that is Cloudflare's documentation, not a
  measurement, and this record does not pass it off as one.

## Status

`G08_PRODUCTION = FAIL`. Therefore `PRODUCTION_FROZEN` is **not** claimed,
and is not claimable until this is resolved. The page stays live pending
Alvin's decision; it was not rolled back unilaterally, because the behaviour
is pre-existing site-wide and rolling back this page would not remove it
from any other page.

## The three ways out

1. **Turn off Cloudflare Web Analytics for the zone.** Removes the beacon
   everywhere and makes the claim true as written. Alvin's account setting;
   costs the site its visitor numbers.
2. **Disclose it on the page.** Keep the beacon, and say plainly that
   Cloudflare records a page view and timings, while what the visitor pastes
   stays in the browser. Honest, and weaker than the current wording.
3. **Roll back the page.** Per `ROLLBACK.md`. Does not remove the beacon
   from the rest of the site.

Option 1 is the only one that makes the existing sentence true. Option 2 is
the only one that keeps the numbers. Both are Alvin's to choose.
