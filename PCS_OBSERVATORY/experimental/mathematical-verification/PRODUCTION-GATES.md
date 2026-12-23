# Production gates, measured 2026-12-19

> **Record of 2026-12-19.** Statuses and counts are those of that day. What is true now: `PCS-MVL-CURRENT-STATUS.md`.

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

## The other ten, measured on production

Run by `production-gates.mjs`, which fetches the live site for every check.
No local result was copied in. Machine-readable:
`papers/mvl-v1-production-gates.json`.

| gate | result | what the live site showed |
|---|---|---|
| G01 scope | PASS | Every served asset reachable and current; the only hash differences are the three files the accepted privacy-wording change touched |
| G02 frozen features | PASS | The entry screen, Clay tribute link and seasonal module still served; 9+ body targets; the new entry carries no `data-solar-target` |
| G03 entry and bilingual | PASS | Breadcrumb back to the observatory; EN ↔ 中文 both directions with `lang` following; entry reads the accepted wording |
| G04 engine and baseline | PASS | The live page computed √2 to 80 digits and matched an independent `Decimal(2).sqrt()` exactly |
| G05 import limits | PASS | PDF still holds with `EXTRACTION_HOLD`, no PDF text extractor shipped, embedded instructions reported not obeyed |
| G06 semantics | PASS | Nothing served claims a proof; the page says *It cannot prove a theorem* |
| G07 backend honesty | PASS | No backend wired; the page says it has no Lean interface |
| G09 report export | PASS | Source, version and limits in every report; no report can be issued claiming a proof |
| G10 public materials | **PASS_WITH_FINDING** | All eight records publicly fetchable; see below |
| G11 issue templates | PASS | All five fetched **anonymously** — the repository is public |

### Three of those failed first, and all three were my gates, not the site

G06 looked only for the token `NOT_ESTABLISHED` and failed the page for
saying *It cannot prove a theorem* — the right thing in its own words. G09
banned the word `PROVED` and failed the report builder for the line saying
COMPLETE never means PROVED. G07 expected the proof-check modules to be
unreachable and failed when they turned out to be served.

That is the same bug seven times on this release: **matching a word instead
of the behaviour, so a denial reads as a use.** It failed G07 over the Lean
disclaimer, G11 over "no write access needed", the privacy scanners over
the new wording in two languages, and now three production gates. It is
written here because counting it is the only way it stops.

### G07's correction: the backend modules are served

`proof-check.mjs` and `sympy-runner.mjs` **are** fetchable as static source.
They are published code, not a reachable backend: nothing imports them, the
runner spawns a Python interpreter no browser has, and `proof-check` without
a runner returns `BACKEND_NOT_AVAILABLE` by construction. A visitor can read
them; no visitor can run them.

### G10's finding: RULED ON AND REMEDIATED LOCALLY

GPT ruled on 2026-12-19 that the excerpts be removed. They are, and the
justification below turned out to rest on an unchecked licence: the paper
carries the **arXiv perpetual non-exclusive licence 1.0**, not CC BY 4.0,
and that licence authorises arXiv to distribute the work, nobody else to
redistribute it. See `PCS-MVL-SOURCE-TEXT-REMEDIATION-01.md`. All 170
candidate edges survive; the finding as originally written is kept below.

### G10's finding, as first recorded

`layers.json` carries 170 `quotedReference` fields — the short phrase that
produced each candidate edge — totalling **20,241 characters, 0.76% of the
2,653,827-character source**, in non-contiguous fragments of at most 120
characters each.

This is disclosed in the file itself: its `textWithheld` field says
statement and proof text is not recorded, but a candidate edge keeps the
phrase that matched, because a reader cannot judge a candidate without
seeing it. The paper is CC BY 4.0, so redistribution with attribution is
permitted, and the file records the source hash and byte count.

It is still more than the standing rule allows, which was identifier,
version and hashes only. Disclosed, small and licensed is not the same as
within the rule. **Alvin's call**, and nothing was removed pending it.

### G11's correction: the repository is public

All five issue templates were fetched **anonymously** from
`raw.githubusercontent.com`. `private: false`, `visibility: public`. I had
been working on the assumption that the repository was private with only
parts served — it is not. Everything pushed on this release is public,
which is what the public research channel needs, and it means every record
file above is readable by anyone.

## Not claimed

`PRODUCTION_FROZEN` is for Alvin and GPT to declare, not for this file. RH,
GRH and Proposition 47.1 remain `NOT_ESTABLISHED`. Four of the paper's 80
statements have been read. No SymPy check has been run against it.

---

# PCS-MVL v1 = PRODUCTION_FROZEN

Declared 2026-12-19, after all twelve gates passed **on production**, each
measured against the live site rather than copied from a local run.

| | |
|---|---|
| Gates passed on production | **12 / 12** |
| MVL tests | 184 / 184 |
| Candidate dependency edges | 170 / 170 |
| Explicit dependency edges | 45 / 45 |
| Research verdicts | unchanged |
| Deployed commit | `067bad93` |
| Release base | `cf885509` (still an ancestor) |

## What the freeze means

The laboratory's behaviour, wording, limits and records at this commit are
settled, and change only on an explicit instruction naming them.

## What it does not mean

It is **not** a claim that any mathematics here is verified, that a proof
backend works, or that the repository's history was cleaned.

- `RH`, `GRH`, `PROPOSITION_47_1` = `NOT_ESTABLISHED`
- `HISTORICAL_SOURCE_EXPOSURE` = `RECORDED` — 20 public commits,
  `6930334a`..`f10b7af3`, still carry the removed fragments
- `HISTORICAL_REMEDIATION` = `PENDING_DECISION` — history was not
  rewritten and nothing was force-pushed; that is Alvin's call
- `HISTORICAL_RUM_POST_BODY` = `UNVERIFIED` — closing the beacon removed
  the question; it did not answer it

## The eight times a check failed for the wrong reason

This release's own verification kept matching words instead of behaviour,
so a denial read as a use: G07's Lean disclaimer, G11's "no write access
needed", both privacy scanners in two languages, G06, G09 and G07 again on
production, and finally G10's own re-check, which would have read this
file's note about removed fields as proof the fields were still there.

The eighth was caught before it ran, by walking the data instead of
searching the text. That is the only reason the count stops at eight.

One more belongs beside them: the deployment verification first reported a
hash mismatch for eleven minutes. The file was correct the whole time.
`$(curl …)` strips the trailing newline, so the check was comparing a
truncated copy. The site was never wrong; the measurement was.
