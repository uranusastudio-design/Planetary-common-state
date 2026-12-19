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

## CORRECTION, 2026-12-19: the fourth option exists

**The section below was wrong when written, and is kept so the error stays
visible.** It checked the Web Analytics toggle, found it project-level, and
concluded that excluding one path was impossible. It did not check
**Configuration Rules**, which are a different mechanism.

A Configuration Rule carries a **Disable Real User Monitoring (RUM)**
setting (`disable_rum`), it matches on request fields including the URL
path, it is available on the **Free plan** (10 rules per account), and it
**takes precedence** over a Web Analytics rule that would enable
measurement for the same request. It requires the domain's DNS to be
proxied through Cloudflare, which this one is.

So Analytics can be switched off for the laboratory alone while every other
PCS page keeps its visitor numbers. Alvin had chosen to switch off the whole
zone on the strength of the wrong answer; told of the correction, he chose
the path-only rule instead.

The lesson is the one this page is about: *"I did not find a way"* is not
*"there is no way"*, and I wrote the second while having only established
the first.

## What the earlier read-only check actually established (kept as written)

GPT asked whether Analytics could be switched off for the MVL path alone,
keeping visitor numbers everywhere else. Checking **only the Web Analytics
toggle**, no way was found — and I wrongly reported that as there being
none. See the correction above.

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
| 5. Exclude the MVL path only, by Configuration Rule | kept elsewhere | yes — **chosen** |

**Alvin chose option 5 on 2026-12-19**, once the correction was in front of
him: a Configuration Rule disabling RUM for
`/PCS_OBSERVATORY/experimental/mathematical-verification/*`, with the rest
of the site keeping its numbers. He operates the dashboard; this session
does not touch his Cloudflare account, and verifies afterwards by measuring
the live page in a real browser.

If that rule could not be made to work, option 2 would be the smallest
honest change: say that PCS's own code sends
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
