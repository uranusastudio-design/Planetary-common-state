# PCS-MVL · the papers that claim a Millennium problem, read by PCS

**Date:** 2026-12-24 (Asia/Taipei) · **Laboratory:** `e726ec8e`, on the
development branch. The frozen release on the site is unchanged.

Alvin asked for this on 2026-12-24: 「跑目前說宣稱解開的論文」, and to keep repairing
until it runs through: 「沒跑過 跑通 就繼續除錯」.

```
A_PROOF_WAS_VERIFIED_BY_PCS         = NO
A_MISTAKE_WAS_FOUND_IN_A_PROOF      = NO
SCIENTIFIC_CAPABILITY               = PARTIALLY_DEMONSTRATED
ORIGINAL_SCIENTIFIC_ACCEPTANCE_GATE = FAIL
```

Neither NO says anything about whether the claims are true. PCS cannot judge a
proof written in prose, and most of these papers is prose.

**Conflict of interest.** Claude did this work. The Riemann claim was produced with
Claude, and the Lean text rebuilt here was written by Claude at Anthropic. The
other papers are by OpenAI, whose GPT reviews this laboratory. Nobody here is a
neutral judge of these claims.

## 1 · What was read

`claimed-papers-01/run.mjs` fetches each paper from its authors, refuses it unless
the SHA-256 is the recorded one, and reads it. It ran on Alvin's Mac and on GitHub
with the same result, kept in `claimed-papers-01/RESULTS.json`. No text of a paper is
stored here.

| | Navier–Stokes | Riemann, Dirichlet GRH | Riemann, Dedekind ERH | BSD, rank part |
| --- | --- | --- | --- | --- |
| who, when | OpenAI, 2026-09-08 | B. Liu, arXiv 2611.38136v2, after Alpöge with Claude | OpenAI, 2026-12-11 | OpenAI, 2026-12-19 |
| PCS could read it | **no**, PDF only: held | yes | yes | yes |
| statements · proofs | | 80 · 56 | 77 · 60 | 596 · 162 |
| dependencies found | | 85 | 201 | 856 |
| references to nothing | | 0 | 0 | 0 |
| proofs PCS did not locate by itself | | 0 | 7 | 15 |
| rings of references | | 0 | 2 | 4 |
| instructions hidden for an AI | | 0 | 0 | 0 |
| formulas · checkable without help | | 2,869 · 0 | 498 · 0 | 2,110 · 0 |

BSD here means that the rank equals the order of vanishing. The paper itself says
that the leading coefficient is not determined in general.

## 2 · The proofs not located, and the rings

Claude followed each one in the text. This is a reading by an AI of where things
stand, not of whether they are right.

**22 statements.** 20 have a proof the paper announces in ordinary sentences, one
is a known theorem with its citation (`u:st`, Sato–Tate), and one is an assumption
(`u:fold-hyp`). "Not located" never meant "not proved", and in no case here did it.

**6 rings.** None was found to be a circular argument.

| Ring | What closes it |
| --- | --- |
| BSD `u:fold-hyp`, `u:bridge` | An assumption made at line 22003 and discharged later, at 27805 to 28249. The discharge takes from the results that rest on the assumption only their set-up, and from section `u:app:translations-10` only definitions that stand before it. |
| BSD `u:fold-transfer`, `u:fold-emit` | the second names the first for its objective and its sector, not for its conclusion |
| BSD `u:ab`, `u:insert:choice`, `u:insert:data` and `u:ab`, `u:insert:returns` | the later statements say "the estimates of `u:ab`" to name what they establish |
| ERH `a:target`, `a:oneinterval` | one proof for both |
| ERH `r:bose`, `r:scalarpressure` | the special case is proved first and then used |

This was checked at the level of citations. A hidden use without a citation would
not have been seen.

## 3 · A few steps, computed

Transcribed by Claude, with domain and variables declared by Claude. That is the
help PCS needs: without it, none of 5,477 formulas could be checked.

| | Step | PCS |
| --- | --- | --- |
| NS-1 | Navier–Stokes, Lemma 8.6: the small divisor times its conjugate is an integer form | true |
| NS-2 | the bound of the conjugate | undecided: two variables |
| NS-3 | four extra derivatives leave exponent −3 | true |
| NS-4 | the resulting series is bounded by a convergent one | true |
| BSD-1, BSD-2 | two exponents in the discharge above | true |
| BSD-3 | the Sato–Tate density has mass 1 | not established: PCS does not evaluate integrals |
| controls | two false steps | both refused |

Lemma 8.6 is the one that arXiv:2610.08144 discusses. Its authors do not call the
estimate false. They show that the Lean proof uses five extra derivatives where the
paper says four, so Lean checked a weaker estimate than the one in the paper. The
steps above agree with the paper's four. They do not settle what Lean's version is
good for later in the argument.

## 4 · The Lean proofs

Rebuilt from source on GitHub, run 51436098390, with Mathlib's published compiled
files. Mathlib itself was not rebuilt.

| | Navier–Stokes | Riemann and Dirichlet GRH |
| --- | --- | --- |
| source | `openai/NavierStokesAndEuler@f9e8bc5b` | `lsernau/grh-lean@72fead10`, `grh-compact` |
| result | **built**, 9,371 jobs, no warning, 26 minutes | **built**, 9,843 jobs, 299 warnings, none of them about a gap, 3 hours 14 minutes |
| `sorry`, `axiom`, `native_decide` in the source | none | none |
| axioms the theorems rest on | `propext`, `Classical.choice`, `Quot.sound`, the usual three | the same three |
| Lean's kernel, once more from the compiled files | 609 of 609 modules accepted | 794 of 794 modules accepted |
| a second kernel, `nanoda`, written separately in Rust | 94,715 declarations, no error, only the three axioms | 209,639 declarations, no error, only the three axioms |

What Lean accepted for Navier–Stokes is this: for every viscosity above zero there
are a smooth starting velocity and a smooth outside force for which there is no
solution for all time of the kind the problem asks for, in space and in the periodic
case. These are alternatives (C) and (D) of the Clay problem. The case without an
outside force is not claimed. The definitions are those of the challenge file in the
same repository, line for line; only comments differ. The two theorems are stated in the
same words as there, and both files import Mathlib and nothing else.

That is the kernel accepting a statement written in Lean. It does not show that the
Lean statement says what the Clay problem means, nor that the paper's own argument is
the one that was checked: arXiv:2610.08144 says that in places it is not. People have
to judge both. The Clay Mathematics Institute was reported on 2026-09-11 as saying that
the problem "has apparently been settled", naming nobody; no prize has been awarded.

What Lean accepted for Riemann is `RiemannHypothesis` as the public library Mathlib
defines it: every zero of zeta other than -2, -4, -6, … has real part one half. It also
accepted that L(s, χ) has no zero to the right of one half, for every Dirichlet
character of every modulus. The project does not redefine any of these words, writes
no axiom, and uses none of Lean's means of changing its own rules; the word "admit"
occurs twelve times, each time as English in a comment. The Mathlib version it names is
in the official history of Mathlib. Its README says that it was written by Claude, that
it follows the method of the proof by Levent Alpöge, and that many steps are proved in
another way. So this is not a check of the original proof, which is far longer, nor
of any paper's own steps.

Others have checked the original. The press reports that on 2026-11-21 the Lean FRO and
the Mathlib Initiative said that several independent checkers accept it and that its
statement is Mathlib's. It also reports that on 2026-12-04 the Clay Mathematics
Institute called the announcement "a moment of enormous historic significance", that no
prize has been decided, and that mathematicians have to understand and accept the proof
first. Claude, which writes this record, is made by Anthropic, where Alpöge works.

The list of axioms is not enough by itself. A false theorem slipped past the kernel on
purpose is reported by Lean as "does not depend on any axioms". For that reason the
compiled proofs were sent through the kernel once more, module by module, and through
`nanoda`. That false theorem went with them each time and was refused each time, and a
true one was accepted. The first of the two checks trusts Mathlib as published. The
second does not: it went through everything the theorems use, Mathlib's share included,
from the axioms up. PCS's own Lean adapter runs only its own templates
and takes no Lean text from outside, so this trick has no way into it.

Runs 51471500102 and 51477155491. In the first, `nanoda` did not start for
Navier–Stokes: Lean 4.34, which that project uses, does not ship it. The second run took
it from Lean 4.35 and the export tool from its official source for 4.34.

The first attempt was recorded by GitHub as a failure. The build had ended, but the
script then searched its log for errors and took finding none for one. The run,
51430544831, is left as it is.

The Lean text for BSD, 2.09 million lines, is too large for the free machines and was
not tried.

## 5 · What was wrong with PCS

The papers, and the tests run because of them, found eight defects of the laboratory.
All are repaired, each with a test that failed first.

| | Defect | Effect |
| --- | --- | --- |
| PAPER-01 | a claim about positive numbers could be refuted at a negative one | **a correct claim was called false** |
| PAPER-02 | a declared assumption did not bind the counterexample | the same |
| PAPER-03 | an assumption PCS could not apply was dropped and still listed as used | the answer was to another question |
| PAPER-04 | some claims in two variables ended in a crash | no answer |
| PAPER-05 | a proof headed "Proof of Theorem A" went to the statement that stood before it | 13 proofs of three papers under the wrong statement |
| PAPER-06 | labels made by a paper's own macros were unknown | 117 references of the BSD paper reported as missing |
| PAPER-07 | the second name of a statement was unknown | 12 statements of the BSD paper |
| PAPER-08 | a file the browser could not read was passed over in silence | the page went on showing the paper opened before |

**All eight were in the release before this one**, `c8b81a8e`. The website does not run
SymPy, so no visitor could meet PAPER-01 to PAPER-04 there; anyone who ran the
laboratory at home could. PAPER-08 was on the page itself. None of
the 31 recorded result files holds a counterexample outside its domain.

**PAPER-05 reached a published record.** In `papers/arxiv-2611.38136v2.proof-audit.json`
the proof at line 51981 of the GRH paper is given to `prop:marked-completion-vectors`.
It is the proof of `prop:marked-determinant`. The record therefore shows the two
depending on each other. They do not: there is no ring in that paper. The file is
kept as it was written, and this is its correction.

## 6 · Tests of the repaired laboratory

One commit, `e726ec8e`, on GitHub's machines, run 51437921603. The output of this run
and of the Lean runs is in `claimed-papers-01/raw/`:

| | |
| --- | --- |
| macOS 15 and three Ubuntu machines | 509 of 509 on each, none skipped |
| mistakes put in on purpose | 31 of 31 that apply on Linux caught |
| Firefox | 7 of 7; the eighth check is for Safari only |
| Safari 27.2 | 8 of 8, **the first time Safari was tested** |

The first Safari run failed. A machine cannot hand Safari a file that a page may
read, not even one of 26 bytes, and the page said nothing about it, which is
PAPER-08. In the new test the text reaches the page as a file made there. Whether a
file that a person picks in Safari's own dialog is read is still `NOT_TESTED`.

Muse reported on 2026-12-24 that the released version, `6b154b4b`, passes 498 of 498,
with the live site not tested. That is a message; its raw output has not been seen.

## 7 · Release

The release commit is `a3bf49ba`. Its code is that of `e726ec8e`. It was tested again as
a whole before it went out, run 51504683659: 509 of 509 on macOS and on all three Ubuntu
machines, Safari 8 of 8, Firefox 7 of 7, mutations 31 of 31, none skipped but the one
check that is for Safari only. Then, on <https://planetarycommonstate.org>:

| | |
| --- | --- |
| files | 561 of 561 of the laboratory and 451 of 451 of other PCS pages identical to git, two minutes after the push |
| Chrome, from macOS and from Ubuntu | 17 of 17; four more break the page on purpose and run only locally |
| Firefox, from Ubuntu | 7 of 7 |
| Safari 27.2, from a Mac at GitHub | 8 of 8 |

Two comparisons before that found the old files still being served, and are kept. The
live runs from other machines are run 51505874753. Evidence: `claimed-papers-01/raw/`.
The way back to the release before this one was rehearsed: `ROLLBACK.md`.

## 8 · Not done

- No proof was judged. No human expert took part.
- The 896 pages of BSD were not read. Only the places named above were.
- Navier–Stokes was not read as a paper: its source text is not published.

Values computed and **UNVALIDATED**.
