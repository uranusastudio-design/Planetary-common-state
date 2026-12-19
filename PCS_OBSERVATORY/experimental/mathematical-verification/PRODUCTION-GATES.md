# Production gates, measured 2026-12-19

Deployed commit `7487437d`. Served assets 7/7 identical to the accepted
release. Measured against the live site at planetarycommonstate.org.

## G08 · privacy, on production — PASS (after a fix)

First run **FAILED**: a Cloudflare RUM beacon, injected at the edge, on a
page that claims to send nothing. Recorded in
`PCS-MVL-PRIVACY-EXCEPTION-01.md` with the correction to my own wrong
advice that a path-level exclusion did not exist.

Alvin created a Configuration Rule disabling RUM for this path. Re-measured
in a real browser with canary `PCSPRODCANARY2V9KJ4RTMXQB` in a `\label`, a
statement body and a proof body, then: import → read → evaluate at 80
digits → build report → 中文 → EN → download JSON → download Markdown.

| | |
|---|---|
| Requests on load | 8, all GET, all same-origin, all static |
| Requests from the eight actions | **0** |
| `POST /cdn-cgi/rum` | **0** (2 before the rule, none after) |
| Third-party scripts | **0** — `cloudflareinsights` absent from the document |
| Requests carrying the canary | **0** |
| Console errors | none |

Scoped correctly, and checked: the observatory home, the 4D viewer and
Scientific Cartography **still inject the beacon**. Only this path lost it,
so PCS keeps its visitor numbers everywhere else.

The one remaining external URL on the page is an `<a href>` to the GitHub
issue chooser. It is a link the visitor may click, not a resource the page
loads, and nothing is sent until they click it.

**Still not established:** that no research material ever left. The two
pre-rule RUM POST bodies were never captured — the beacon takes its
`sendBeacon` reference at load, before any hook can be installed from
outside. Closing the beacon removed the question; it did not answer it.
`PCS-MVL-PRIVACY-EXCEPTION-01` stays open on that point.

## G12 · cache and rollback, on production — PASS (after a fix)

| check | result |
|---|---|
| Page, modules, entry | `must-revalidate` + ETag — a change is seen on the next load |
| `mvl.css` | `max-age=14400`; a warm visitor can hold it four hours. Its `?v=` token is the way off, which is why it exists |
| Cold vs warm bytes | identical |
| Frozen `?v=` chain | untouched; no existing token needed re-minting |
| Rollback feasibility | base `cf885509` present; exactly 8 files outside MVL to revert |

**The defect G12 found was in `ROLLBACK.md`, not in the system.** That
document said old links would 404 after a withdrawal. They do not: a
missing path on this host returns **HTTP 200** with the observatory's
redirect page. A rollback would therefore be invisible to any crawler or
monitor, and a human would simply land on the observatory home. The
document has been corrected, and now says that checking a rollback means
reading the body, never the status code.

That is the third time on this release that an HTTP 200 meant nothing —
the same error caught the first deployment check and the first G08. It is
now written into the rollback plan so the next person does not repeat it.

## Not claimed

`PRODUCTION_FROZEN` is for Alvin and GPT to declare, not for this file. RH,
GRH and Proposition 47.1 remain `NOT_ESTABLISHED`. Four of the paper's 80
statements have been read. No SymPy check has been run against it.
