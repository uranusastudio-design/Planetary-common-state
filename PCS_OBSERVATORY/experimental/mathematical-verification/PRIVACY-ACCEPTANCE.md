# Privacy acceptance: does an imported document leave the browser?

The page claims that a file a visitor opens is never uploaded. GPT's ruling of
2026-12-18 rejected the evidence offered for that claim:

> 三個模組不存在 fetch 等網路呼叫，是良好的靜態守衛，但不足以單獨證明整個頁面不會傳出匯入資料。

That objection is correct. A static scan of three source files says nothing
about the fourth file, an inline script, a shared module, a stylesheet that
fetches a font, or an analytics tag. This is the acceptance run the ruling
asked for: a unique string pushed through the page while every network
request the browser made was recorded.

## Method

- Server: `python3 -m http.server` over the repository working tree. A static
  server with no backend, so any request leaving the page is visible and
  nothing can be absorbed silently by an API.
- A **fresh browser tab**, so no request from any other page could be mistaken
  for one of this page's.
- Canary string: `PCSCANARY7Q4ZX19MKVDO`. Twenty characters, no natural-language
  meaning, so a single occurrence anywhere in a URL, header or body is
  conclusive.
- The canary was placed in a LaTeX document three times: in a `\label`, in the
  statement body, and in the proof body.

Then, in one run: import the document, evaluate `sqrt(2)+1` at 80 digits,
build the report, switch to 中文, switch back to English, download the
Markdown report, download the JSON report.

## Result

Every network request the tab made, in full:

| # | Method | URL | Status |
|---|---|---|---|
| 1 | GET | `/experimental/mathematical-verification/` | 200 |
| 2 | GET | `.../mvl.css?v=mvl-1` | 200 |
| 3 | GET | `.../mvl.mjs?v=mvl-1` | 200 |
| 4 | GET | `.../import-paper.mjs` | 200 |
| 5 | GET | `.../verification-report.mjs` | 200 |
| 6 | GET | `.../verification-status.mjs` | 200 |
| 7 | GET | `.../pcs-4d-layered-viewer/geometric-evolution/expression.mjs` | 200 |
| 8 | GET | `.../geometric-evolution/vendor/decimal.mjs` | 200 |

Eight requests. All `GET`. All to `localhost`. All static assets, and all of
them issued **during page load, before any input existed**. The import, the
80-digit evaluation, the report build, both language switches and both
downloads produced **no network request at all**.

The canary appears in no URL, no request and no response. The page also loads
no third-party resource of any kind: scanned at runtime, the document has one
`<script>` (its own module) and zero `link`, `img`, `iframe` or `script`
elements pointing outside the origin. There is no analytics tag.

One incidental finding: the canary does not appear in the page's own output
either. The importer records a statement's type, label, line and length, not
its text, so the visitor's own screen never shows the imported body back.

## What this establishes, and what it does not

**Establishes.** For this page, this build and these actions, imported content
was not transmitted — by any path, including an indirect one through a shared
module or an external asset, since neither made a request.

**Does not establish:**

1. **That it will stay true.** This is one run of one build. The static guard
   in `public-channel.test.mjs` is what defends it between runs, and a static
   guard is weaker than this measurement. The measurement must be repeated
   before any deployment.
2. **That the deployed page behaves identically.** This ran against a static
   file server. A real host can add headers, redirects, a CDN, or an analytics
   injection the repository never sees. Acceptance on the deployed site is a
   separate run.
3. **Anything about downloads.** A downloaded report is on the visitor's disk
   and under their control. Where they put it afterwards is their act, which
   is the design.
4. **Anything about a different browser.** Measured in one engine.

## Repeating it

Serve the tree, open the page in a fresh tab with the network panel recording,
paste a document containing a string you invented, and exercise every control.
If you see a ninth request, PCS is wrong and the issue template for that is
**Scientific Error Report**.

Run date: 2026-12-18. Build: `feature/pcs-mvl-01` at the commit that adds this
file. Status: `VERIFIED_FOR_THIS_BUILD`, not `VERIFIED`.

---

## Production addendum, 2026-12-19

The measurement above was taken against a **local static server**. On the
live site it did not hold: Cloudflare injected a RUM beacon at the edge,
and `G08_PRODUCTION` failed. See `PCS-MVL-PRIVACY-EXCEPTION-01.md`.

Two findings, recorded separately because they are not the same fact:

| | |
|---|---|
| `CURRENT_INJECTION_MITIGATION` | **VERIFIED_AS_REPORTED** — a Configuration Rule disables RUM on this path. Re-measured in a real browser: 8 same-origin GETs on load, zero requests from any action, zero POSTs, no third-party script, canary in no request. |
| `HISTORICAL_POST_BODY` | **UNVERIFIED** — the two RUM POSTs sent before the rule existed were never captured and never can be. Whether anything of a visitor's material left during that window is not established, in either direction. |

Closing the beacon removed the question. It did not answer it.

## The claim on the page was changed to match

It read **"Your file does not leave this page"** and **"Nothing you paste
or open is uploaded, and PCS keeps no copy"**. Measured against a local
server that was true; on the live site, with a beacon the page did not know
about, it promised more than had been shown.

It now reads **"Imported research materials are processed locally in your
browser · No upload is required"**, and goes on to say only what was
measured: that the page's own code contains no `fetch`, no
`XMLHttpRequest`, no `sendBeacon` and no form, that a test asserts their
absence, and that a measurement on the live page recorded zero requests
from every action. It links to the privacy record, which says where the
measurement stops.

Verified before the wording was written, not after: the page's own modules
contain no network primitive except in the comment that says they are
absent, `index.html` has no `<form>`, and no module touches
`localStorage`, `sessionStorage`, IndexedDB or `document.cookie`.

The new sentence is weaker than the old one. It is also true.

---

## Addendum, 2026-12-23: the sentence was not exact

"Zero requests from every action" was wrong, on the live v1 page as well. The
engine loads when Evaluate is first pressed, which is two requests to this site,
`expression.mjs` and `decimal.mjs`. The earlier run counted them as page load.

They are plain GETs for fixed files and carry nothing the visitor typed. No other
action makes a request. Measured on production v1 and on this version:
`u4-reopen-g-rel-01/raw/privacy-requests.out`. The page now says this, and
`browser-e2e.test.mjs` fails if it stops being true.
