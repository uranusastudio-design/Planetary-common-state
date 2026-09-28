# Observatory source binder — progress and acceptance, 2026-09-28

Written at the end of a run that took the binder from five of sixteen to
sixteen of sixteen. Next session resumes at **4D**.

## Where it stands

| | |
| --- | --- |
| 3D dictionary 01–16 | FROZEN v1.0, untouched this run (verified against commit `7b4c76c4`) |
| **Observatory binder** | **16 / 16 reachable** — every entry can be called out of a paper |
| 17 4D Point / State | **FROZEN v1.0**, 2026-09-27, by Alvin's word · general acceptance PENDING |
| Full suite | 2417 tests · 0 fail · 1 skipped (environment-gated, listed as unverified) |
| Live | deploying `binding-17-projections-v1` / pipeline `s3-s5-v16` |

## What the live page shows on the v3 paper

```
SOURCE PRIMITIVES  24 DRAWN · 6 PLACED · 34 NOT BUILDABLE
OF THOSE  5 CONTRADICTION · 12 INCOMPLETE · 11 SILENT · NOT A DEFECT ·
          5 THIS DICTIONARY · 1 NOT SETTLED
```

Confirmed against the generated sheet, card by card, on 2026-09-28.

## Acceptance still owed by a human

These cannot be settled by any count. Claude ran everything automatable and
reports; the looking is Alvin's.

| # | What to look at | Verdict |
| --- | --- | --- |
| A1 | #6 point cloud reads as eight cube corners plus one centre | PASS — seen 2026-09-28 |
| A2 | #16 trajectory is a closed circle | PASS — seen 2026-09-28 |
| A3 | #24 Möbius band reads as one-sided, with a boundary | PASS — seen 2026-09-28 |
| A4 | #12 vector leaves its stated point of application | not yet given |
| A5 | **#15 isosurface draws a sphere at the stage size** | **OPEN — its thumbnail looked empty; check it selected alone** |
| A6 | **#17 region shows interior and a band near ∂Ω** | **re-check — the band was empty until the v2 fix; needs a fresh look** |
| A7 | #18 open mesh looks open where #9 looks closed | not yet given |
| 17.44 | hidden coordinate distinguishable from absent | no individual verdict; accepted under the blanket pass |
| 17.45–17.50 | the rest of entry 17's human gates | accepted under the blanket pass |

## What this run found, in order of weight

1. **Three reading faults, one mistake in three costumes.** A line break, a
   shape reading its neighbour's numbers, and a semicolon — each one the
   reader's own loss, each one reported as the paper's fault.
2. **Refusals now say whose finding they are.** Five attributions:
   contradiction, incomplete, silent (*not a defect*), this dictionary's
   limit, and not settled. `attributionOf()` throws on an undeclared reason,
   so nothing defaults to blaming the source.
3. **The asymmetry.** More written than declared can establish a source
   contradiction; fewer written than declared cannot, because this extraction
   channel has been proven to truncate. GPT's catch, and it was right.
4. **A formula is recognised, never compiled.** Closed lists of forms per
   entry; the evaluator is ours, the source's formula is kept as provenance.
5. **A right count beside a false sentence.** The region's card claimed
   samples near ∂Ω over a sampling that had none. Found by a person looking
   at a card, not by any test.

## Known limits, recorded rather than discovered later

- An attribute stated in a **following** sentence is not read. Cross-sentence
  resolution exists for a named reference (entry 13's field U) and not for an
  attribute.
- Each entry carries a **closed** list of forms. A paper outside it is refused
  as this dictionary's limit, with the offending expression quoted.
- Entry 16's design notes still carry a stale `NOT FROZEN` line. The registry
  is the canonical record and says FROZEN; the notes were not edited, because
  that is a frozen entry's document and the correction is Alvin's call.

## Two guardrails GPT proposed and this run has not built

- **A conservation invariant**: Σ attributions = total classified, checked at
  every stage. It would catch a merge that drops three of five counts, which
  a schema test would pass.
- **One end-to-end witness** carrying 1 contradiction, 1 incomplete, 1 silent,
  1 unattributed all the way to the rendered page. Deployment continuity was
  verified this run; information continuity was not, and a field silently
  dropped in the middle is exactly what went wrong once already.

## Files

- `primitive-binding-test-paper-v3.md` — upload this one, whole
- `primitive-binding-acceptance-report.md` — read beside the page, never fed
- `primitive-binding-test-paper-v3-oracle.md` — never fed
