# U7 acceptance run · 2026-12-22 (Asia/Taipei)

Gaps 8, 9 and 10 of the capability audit. Full write-up:
`../PCS-MVL-V2-U7-ACCEPTANCE-01.md`. Freeze record:
`../PCS-MVL-V2-U7-FREEZE-01.md`.

**Values are computed and UNVALIDATED.** No independent human expert review.

| File | What it is |
| --- | --- |
| `run-cap03c.mjs` | the nine CAP-03 controls, re-run after U7. `../capability-audit/run-cap03b.mjs` is untouched — it is the only record of what PCS could not do before. |
| `cap03c-results.json` | its output: (c) and (e) now fail the paper, (a) (b) (d) (f) unchanged, (g) (h) no false positives, (i) gap 9 caught |
| `run-mutations-u7.sh` | 16 mutations, each reinstating one way the audit could be fooled |
| `normalise.sed` | the timing fields erased when comparing control outputs, and why |
| `raw/cap03c.out` | the CAP-03 re-run console output |
| `raw/mvl-regression.out` | **422 / 422**, 92.6 s, load 3.69 before and 3.36 after (both captured inside the file) |
| `raw/mvl-regression-under-load.out` | **420 / 422** at load 32.78 — the run that found G-U7-01, kept as evidence rather than discarded |
| `raw/mutation-u7.out` | round 1: 12 caught, 3 survived (m05, m06, m15), 1 no-op, 1 skip |
| `raw/mutation-u7-round2.out` | round 2 after three tests were added and two expressions repaired: 15 / 16 |
| `raw/mutation-u7-round3.out` | round 3 after the m13 test: **16 / 16** |
| `raw/layers-after.json` | the rebuilt derived artifact: L1 45, L2 170, L3 0 — byte-identical to the committed one, plus two additive keys |
| `raw/hist/*.out` | the 102 historical controls replayed: **0 differing lines in all eight families**, timing excluded |
| `raw/scope-reading.mjs.before-mathbb-fix` | before the unreachable-regex-branch fix |
| `raw/scope-reading.mjs.before-variable-fix` | before the fix that stopped the Riemann Hypothesis reading as `BOUNDED` |
| `raw/load-at-clean-run.txt` | the load average the clean runs were taken at |
| `SHA256SUMS` | hashes of everything above |

## The three mutation survivors were real

Round 1 left m05, m06 and m15 alive. Each was a genuine hole in
`load-bearing.test.mjs`, not a false alarm:

- **m05 / m06** — the tests checked that an undischarged citation was
  *reported*, and never that it stopped being a legitimate root. A citation
  could be listed under `hypothesesUnchecked` while still rooting the whole
  chain. U7-26 and U7-27 close that.
- **m15** — nothing exercised an existential premise under a *bounded*
  conclusion; the universal case is caught by an earlier branch. U7-28 closes
  it.
- **m13** survived round 2 as well. It is the mutation that matters most: it
  removes the requirement that a bound bind the quantified variable, which is
  the fix keeping the Riemann Hypothesis from reading as `BOUNDED`. U7-29
  closes it, with a positive control so the fix cannot be switched off instead.

Two expressions (m13, m14) did not apply in round 1 because the pattern did not
survive escaping through sh, python and sed in turn. Both were repaired to use
line-anchored edits, and both are caught in round 3. A mutation that does not
apply is reported as `NO-OP` or `SKIP`, never counted as caught.

## What this run does not establish

The scope reader read **13 of 80** statements on the submitted paper and
refused 67, comparing **1 of 45** L1 dependencies. The one widening it found is
a flag for a human reader, not a finding that the paper is wrong. Any summary
of U7 that omits those numbers misrepresents it.
