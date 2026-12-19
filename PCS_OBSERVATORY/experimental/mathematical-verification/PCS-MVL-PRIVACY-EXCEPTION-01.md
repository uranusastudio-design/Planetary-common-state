# PCS-MVL-PRIVACY-EXCEPTION-01

Production privacy exception for the Mathematical Verification Laboratory.
Opened 2026-12-19 after `G08_PRODUCTION = FAIL`. `PRODUCTION_FROZEN = HOLD`.

Ordered by GPT, 2026-12-19, to keep three things apart that are easy to
merge into one wrong sentence.

## The three layers, kept apart

| layer | evidence | status |
|---|---|---|
| PCS's own code | Import, evaluate, report, language switch and both downloads produced **zero** requests. All ten requests happened at load. | **VERIFIED** for this build |
| Cloudflare's edge | A third-party script from `static.cloudflareinsights.com` and two `POST /cdn-cgi/rum`. In no committed file; injected at the edge. | **PRESENT** |
| Whether a visitor's research material leaves | The POST body could not be captured. | **UNVERIFIED** |

Neither conclusion is available. It is **not** established that research
material has leaked, and it is **not** established that it has not.

## What was added to the evidence after the first finding

The beacon script is public, so it was downloaded and read — 31,853 bytes,
read-only, nothing in the account touched.

- It reads `navigator.userAgent`, `performance` entries, `document.referrer`
  and `location`. **No `textarea`, no `FormData`, no `getElementsBy*`, no
  clipboard, no cookie or storage reads.** Its single `querySelector` looks
  up its own `<script>` tag.
- Its URL reporter **blanks `username`, `password`, `hash` and `search`**
  before sending, so the query string is stripped.
- `keydown` appears once, as an event name for interaction-latency timing,
  guarded by `isTrusted`. It captures timing, not keystrokes.

**This is a reading of the code that builds the payload, not a capture of
the payload.** An attempt to capture it failed: the beacon takes its
reference to `navigator.sendBeacon` at load, before any hook can be
installed from outside, so patching afterwards sees nothing. The body stays
`UNVERIFIED`, and this record does not let the code reading stand in for it.

## Scope: pre-existing and site-wide

| page | beacon |
|---|---|
| `/PCS_OBSERVATORY/` | injected |
| `/PCS_OBSERVATORY/experimental/pcs-4d-layered-viewer/` | injected |
| `/PCS_OBSERVATORY/experimental/mathematical-verification/` | injected |

Every page on the zone, long before this release. Injection happens only for
requests whose `Accept` header looks like a browser's, which is why `curl`
never saw it and every real visitor does.

## The fourth option, checked read-only: not supported

GPT asked whether Analytics could be switched off for the MVL path alone,
keeping visitor numbers everywhere else. **No documented way to do it.**

- The control is **project-level** — for a Pages project, the whole site.
- A Cloudflare community responder, asked directly about removing the script
  for one URL via a Page Rule, said they were not aware of a way.
- Several reports describe the script persisting after the toggle was
  switched off, needing a redeploy, and one describes an orphaned Pages
  analytics site still injecting its beacon with no delete option.

Caveats stated plainly: these are **community forum posts, not official
documentation**, some are dated, and **Alvin's Cloudflare account was not
opened** — no setting was read and none was changed. What is reported here
is what the public record says, not what his configuration does.

## What must stop immediately, whatever is chosen

The live page currently tells visitors **"Your file does not leave this
page"**. Until the POST body is verified, that sentence promises more than
has been measured. Per GPT's ruling, a *weaker* reassurance is not a fix
either: nothing may promise that research material certainly does not leave
while the body is unverified.

The page was **not** edited and **not** rolled back. Both change the live
site, and this round authorizes neither.

## For Alvin to choose

| option | visitor numbers | makes the claim true? |
|---|---|---|
| 1. Turn Web Analytics off for the project | lost, whole site | yes |
| 2. Replace the claim with what was measured | kept | yes, by correcting the claim |
| 3. Remove the entry for now, leave the page unlinked | kept | defers it |
| 4. Roll the page back | kept | no — other pages keep the beacon |
| 5. Exclude the MVL path only | kept elsewhere | **not available** |

Option 2 is the smallest honest change: say that PCS's own code sends
nothing, that Cloudflare records a page view with timings and a URL stripped
of its query string, and that whether anything else leaves has not been
verified. That wording is weaker than today's, and it is true.

GPT's own recommendation, addressed to Alvin: if visitor numbers and the
research-privacy contract cannot both be kept, choose privacy — PCS can do
without knowing how many people are researching, but it cannot promise
researchers their material stays on their device without the evidence.

I agree, and would add one thing. A researcher pasting an unpublished proof
is the exact person this page was built for. For them the difference between
"verified" and "probably fine" is the whole point.
