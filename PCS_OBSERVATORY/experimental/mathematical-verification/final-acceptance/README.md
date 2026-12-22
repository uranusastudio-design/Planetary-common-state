# FINAL acceptance run · 2026-12-22 (Asia/Taipei)

Head `1d82890c`. Full write-up: `../PCS-MVL-V2-FINAL-ACCEPTANCE-01.md`.

**Values are computed and UNVALIDATED.** No independent human expert review.

| File | What it is |
| --- | --- |
| `run-cap04b.mjs` | CAP-04 re-run against the capabilities that now exist, with the grep separated from the capability verdict |
| `cap04b-results.json` | its output: **2 of 3 distinct verdicts by capability**, 3 of 3 only if a word match counts |
| `probe-final-d.mjs` | 17 inputs along the G-U5-08 route |
| `final-d-results.json` | its output: **0 decided** |
| `raw/cap01.out` … `raw/cap04.out` | the committed audit probes, re-run |
| `raw/cap04b.out` | the corrected CAP-04 run |
| `raw/final-d.out` | the bypass probe console output |
| `raw/clean-extraction-regression.out` | **439 / 439** from `git archive HEAD` into an empty directory, 170 s at load 18.53 |
| `SHA256SUMS` | hashes of everything above |

## The finding

CAP-04 is the capability plan's own single acceptance test for the whole
update. It produces **two** distinct verdicts, not three.

The committed `capability-audit/run-cap04.mjs` appeared to detect class B's
hidden gap. It decided that with
`JSON.stringify(a).match(/gap|divide|zero|invalid/i)` — and class B's theorem
was labelled `\label{thm:gap}`. **The probe was matching a word in the fixture
name it had written itself.** It also calls `analyse()` and nothing else: U5,
U6 and U7 did not exist when it was written and it still does not call them.

With a neutral label and the real capabilities called, classes A and B are
indistinguishable. Class B's gap is a division by `a - b` under the hypothesis
`a = b`, inside proof prose, and nothing in PCS reads proof prose for domain
violations. The grep that seems to separate B matches the verb "Dividing" and
would find nothing in a proof saying "cancelling the common factor".

Class C is a real advance — the audit had CAP-04 at zero and U6 now returns
`CONFIRMED_COUNTEREXAMPLE` at n = 40 with `1681 = 41 x 41` recomputed in integer
arithmetic.

`capability-audit/run-cap04.mjs` and its recorded output are **untouched**: they
are the record of what was previously claimed.

## The invalid first attempt, reported as invalid

The clean-extraction run was first done over only
`experimental/mathematical-verification` and `lean`, and 20 tests failed. Every
failure was the extraction being too narrow — `complex.mjs` imports from
`experimental/pcs-4d-layered-viewer/geometric-evolution/`, and several tests
read the Observatory page, the README and the issue templates. None was a
reproducibility defect. Redone over the whole tree: 439 / 439.
