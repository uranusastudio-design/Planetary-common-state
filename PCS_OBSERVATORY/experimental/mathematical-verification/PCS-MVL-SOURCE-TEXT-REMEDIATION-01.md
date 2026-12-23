# PCS-MVL-SOURCE-TEXT-REMEDIATION-01

> **Record of 2026-12-19.** Statuses and counts are those of that day. What is true now: `PCS-MVL-CURRENT-STATUS.md`.

The G10 finding, what was wrong underneath it, and what the removal does
and does not reach.

Authorized by GPT's ruling of 2026-12-19. Local; not deployed at the time
of writing.

## The licence was never checked, and the record was wrong

`PRODUCTION-GATES.md` reported the quoted excerpts as acceptable partly
because "the paper is CC BY 4.0, so redistribution with attribution is
permitted."

arXiv's abstract page for 2611.38136, read 2026-12-19, states the licence
as **arXiv perpetual, non-exclusive licence 1.0**
(`arxiv.org/licenses/nonexclusive-distrib/1.0`). That licence grants arXiv
the right to distribute the work. It grants no third party any right to
redistribute it.

So the justification was not merely weak, it was false. "CC BY 4.0" entered
the record without being checked against the source, and it then did work
in an argument for keeping material. The correction is recorded in
`layers.json` itself, under `licence`, where anyone reading the data meets
it rather than having to find this file.

This is the second time on this release that something I did not verify was
written as though settled, after "a fourth option does not exist". Both
times the unverified claim pointed the same way: toward not having to
change anything.

## What was removed

170 `quotedReference` fields, **20,241 characters** of the paper's own
LaTeX — 0.76% of a 2,653,827-character source, in non-contiguous fragments
of at most 120 characters.

Each is replaced by a `sourceLocator`:

```json
{ "charStart": 3557, "charEnd": 3677,
  "sourceSha256": "8b109d67…9723",
  "note": "Open the source at this range in your own copy. PCS does not redistribute the text." }
```

A reader who holds the same file — identified by that hash — opens the same
window a reviewer saw. PCS carries the position, not the prose.

Nothing was paraphrased. Rewriting the fragments would have kept the
content and lost the audit trail, which is the worse of the two outcomes,
and the ruling forbids it.

## What survived, measured rather than assumed

| | before | after |
|---|---|---|
| candidate edges (L2) | 170 | **170** |
| edges lost | — | **0** |
| edges gained | — | **0** |
| explicit edges (L1) | 45 | 45 |
| L3 | 0 | 0 |
| research verdicts | unchanged | unchanged |

RH, GRH and Proposition 47.1 remain `NOT_ESTABLISHED`. Nothing in the
proof audit, the review ledger or the formula census changed.

## The contract now refuses source text

A rename is not a safeguard. `dependency-layers.mjs` throws
`SOURCE_TEXT_IN_EDGE` when any field of a candidate edge looks like source
text — a `\ref`, `\begin`, `\label`, or inline math — and a test asserts
the refusal rather than the absence. Without that, the next builder quietly
reintroduces the quoting.

A sweep of every JSON result file in the release found five remaining
matches for LaTeX command names. All five are PCS's own prose naming an
environment it defines (`"A \begin{proof} follows the statement
directly."`). No result file carries source text.

## Three surfaces, kept apart

**PUBLIC_REPOSITORY** — `github.com/uranusastudio-design/Planetary-common-state`,
`private: false`. Everything pushed is readable by anyone. No credential
pattern appears anywhere on `main`. Alvin's email address appears in two
files he authored himself, which is his to decide.

**LOCAL_RESEARCH_WORKSPACE** — the scratchpad holding the paper source,
sha256 `8b109d67…9723`, 2,653,827 bytes. **It has never been committed.**
A search of every commit on every branch for `RH_Dirichlet`, for any
`.tex` matching the paper, and for its hash finds nothing. The `.tex`
files that are in history are PCS's own documents.

**PRODUCTION_OBSERVATORY** — `planetarycommonstate.org`. Serves what the
repository holds; the laboratory's own analytics beacon is closed by a
Cloudflare Configuration Rule on that path.

## What the removal does not reach

The excerpts were published in **20 commits**, from `6930334a`
(2026-12-18) to `f10b7af3` (2026-12-19), all on public `main`. Git keeps
them.

Removing the content from the current files does not remove it from
history, and this record does not claim it does. History was not
rewritten, nothing was force-pushed, and neither was attempted: that is a
decision about a public repository's record, and it is Alvin's.

Anyone who cloned the repository between those commits holds the
fragments. The remediation reduces what PCS publishes going forward. It
cannot unpublish.

## Not claimed

That the quoting caused harm. 20,241 non-contiguous characters at 0.76%
of a source would likely survive a fair-dealing argument in most
jurisdictions, and no rights holder has objected.

The reason to remove it anyway is not that it was large. It is that PCS
told itself the licence permitted it without reading the licence, and a
project whose purpose is to examine other people's claims cannot hold its
own to a lower standard than that.
