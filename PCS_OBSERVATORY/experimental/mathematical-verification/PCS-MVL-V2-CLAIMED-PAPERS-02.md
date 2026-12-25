# PCS-MVL · ten papers by people and by AI, read by PCS

**Date:** 2026-12-25 (Asia/Taipei). Alvin's instruction: 「你盡量做 盡量拿AI發表 或是有人發表的論文檢驗 你除錯 完善」.

```
A_PROOF_WAS_VERIFIED_BY_PCS         = NO
A_MISTAKE_WAS_FOUND_IN_A_STEP       = YES, in two papers their authors have since corrected or withdrawn
SCIENTIFIC_CAPABILITY               = PARTIALLY_DEMONSTRATED
ORIGINAL_SCIENTIFIC_ACCEPTANCE_GATE = FAIL
```

**Conflict of interest.** Claude chose the papers, transcribed the steps and wrote this.
Some of the papers are about proofs by Claude's competitors. PCS had to be told each
step, its variables and its domain. It found none of them alone.

## 1 · What was read

`claimed-papers-02/run.mjs` fetches each paper from arXiv in the version named and
refuses it unless the SHA-256 is the recorded one. Results: `claimed-papers-02/RESULTS.json`.
No sentence of a paper is stored here.

| arXiv | About | Statements (labelled) · proofs | References | Proof not located |
| --- | --- | --- | --- | --- |
| 2601.07421v5 | Erdős 728, proof found by AI, written up by a person | 23 (23) · 20 | 26 | `lem:kummer` |
| 2601.22401v3 | Erdős problems, proofs found by AI, edited by people | 22 (9) · 18 | 3 | none |
| 2603.22807v1 | murmurations, by a person, **theorems withdrawn in v2** | 5 (5) · 2 | 1 | `rem:euler-factor` |
| 2606.18119v1 | tests of AI proofs, by people | held | | |
| 2607.20049v1 | Jacobian counterexample, by a person, **withdrawn in v2** | held | | |
| 2608.14673v3 | an audit of AI proofs, by people | held | | |
| 2609.32011v1 | Erdős–Sós, exposition of a proof found by AI | 5 (5) · 3 | 2 | none |
| 2610.30797v1 | about an AI result on flat polynomials | 2 (2) · 0 | 1 | none: both cite others |
| 2611.37453v2 | Beurling's uniqueness conjecture, by people | 22 (22) · 18 | 167 | `cor_countrexampl` |
| 2612.01502v1 | the DK conjecture, by people | 21 (21) · 17 | 38 | none |

No reference to nothing, no ring of references, no instruction hidden for an AI.

- **Held** means that the paper marks no theorem, lemma or the like. Its claims are in
  ordinary sentences, which PCS does not read. It now says so.
- **A statement without a label is counted but is not in the graph.** In 2601.22401v3
  that is 13 of 22, so its graph shows little of the paper.
- **The three not located**, as Claude read them: a known theorem given by name
  (Kummer), a corollary argued inside its own statement, and a statement set as a
  theorem whose own text is the argument; the last is in the withdrawn version.

## 2 · Thirteen steps and two controls

Transcribed by Claude, who wrote down the expected answer before PCS ran. PCS did not
see it. 14 of 15 came out as written down.

| | Step | PCS |
| --- | --- | --- |
| JAC-1 | 2607.20049v1: the trace of the matrix is 0 | true |
| JAC-2 | the same matrix squared has trace 0 | **false**, for example at (−8, −8, −8, −8, −8) |
| JAC-3 | the determinant is 1, on the first axis | **false**: it is 1 − 900·x⁸ |
| JAC-4 | section 3, one component | true |
| BES-1, 2, 3 | 2603.22807v1, the Bessel barrier | true |
| BES-4 | step 4(a): the leading term is z⁴/16 | **not decided**: PCS does not evaluate limits |
| BES-5, 6, 7 | the same place, by plain algebra | true: with the next term the coefficient is 1/48 |
| ERD-1, 2 | 2601.22401v3, Erdős 397 | true |
| controls | two false steps | both refused |

**2607.20049v1.** A constant determinant is what the paper needs, and on the first
axis it is not constant. The author withdrew the paper for "a crucial mistake in the
proof" and does not say which. Whether it is this one, PCS does not know.

**2603.22807v1.** The printed 1/16 comes from cutting the series one term too early;
the value is 1/48. Both are positive, and the step needs only the sign, so this
mistake does not harm the step. Version 2 withdraws the three theorems; the note on
arXiv gives no reason, and PCS does not claim to know it.

A step that holds does not make a proof right.

## 3 · What reading them repaired in PCS

| | Defect | Now |
| --- | --- | --- |
| D1 | a statement took the label of an equation inside it, and the reading stopped | its own label comes first |
| D2 | `\newtheorem{Th}{Theorem}` was not known, so a paper was held | names a paper defines are read |
| D3 | a held LaTeX paper gave no reason | the reason is given, on the page too |
| D4 | "this proves Theorem 1" was read as leaning on Theorem 1 | read as proving it; "by Theorem 1" still leans |
| D5 | a proof in a new section went to the statement before the heading | it does not cross a heading |
| D6 | "this completes the proof of" was not used | used to say where to look |
| D7 | statements that were commented out were counted | not counted |
| D8 | statements without a label were left out of the report | not a fault of the code: both counts were there, and are now in the record |
| D9 | a proof written inside its statement was not seen | belongs to that statement |
| D10 | a conjecture without a proof was listed as a lost proof | `NOT_CLAIMED_AS_PROVED` |
| LIB-01 | **a true formula was called false** | see below |

A label given twice also stopped the reading. It is now listed.

**LIB-01** was met by sending 284 formulas of Alvin's formula library through PCS, each
as it is and with a mistake added. `jn(0, x) = sin(x)/x` came back as
`FALSE_WITH_WITNESS` at x = 7. The two sides are equal there. SymPy had judged the sign
of their difference from a value with two digits, which was rounding noise. PCS now
computes both sides to 60 digits before it lets a difference count. If they agree to 40,
the answer is undecided, and an equality or an order found that way is withdrawn as well.
In the runs, no formula with a mistake in it was called true.

The three older papers were read again: 845 references for BSD (856 before), 193 for ERH
(201), 84 for GRH (85). The ones that went were "this proves X", D4.

## 4 · Tests

`paper-reading.test.mjs`, 13 tests: 11 fail on the code before the repair. The other
two guard what was already right. `borrowed-digits.test.mjs`, 4 tests: 2 fail on the
code before, 2 guard that true refutations are kept. Every sample is written here.

The whole suite, 550 tests, ran at `ab5fcf58` on GitHub (run 51713057127): 550 passed and
none was skipped on macOS and on three Ubuntu machines. Safari passed 8 of 8 and 3 of 3,
Firefox 7 with 1 skipped and 3 of 3. The mutation run and the neighbouring modules passed.

## 5 · What this does not show

- PCS judged no proof, and no capability status changes. CAP-02 is still 0 of 67.
- Ten papers chosen by Claude are not a sample of anything.
- PCS still does not evaluate limits, integrals or infinite sums.
