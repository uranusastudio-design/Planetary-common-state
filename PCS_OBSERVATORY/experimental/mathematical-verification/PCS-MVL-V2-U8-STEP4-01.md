# U8 · Step 4 — status

**Date:** 2026-12-23 (Asia/Taipei)
**Status: NOT_COMPLETE**
**Step 4 is NOT redefined, and the five passing Lean theorems are NOT offered in its place.**

FINAL DELIVERY CLOSURE item 4. Computed and UNVALIDATED.

---

## 1 · The specification, quoted

From `PCS-MVL-V2-CAPABILITY-UPDATE-PLAN.md`, U8 "Change, in order", step 4:

> 4. Only then: a Lean statement of one small lemma from a submitted claim, with
>    the reviewer check that the Lean theorem **is** the paper's theorem — the
>    failure mode `LEAN_OUTCOME` exists to prevent.

Its dependency line: *"U4 for the statement correspondence in step 4."*

Two halves, both required:

| | |
| --- | --- |
| (a) | a Lean statement of one small lemma **from a submitted claim** |
| (b) | **a reviewer check** that the Lean theorem *is* the paper's theorem |

## 2 · Steps 1–3 complete; step 4 is not

| Step | Status |
| --- | --- |
| 1 · commit `lean-toolchain` and `lakefile.toml` | COMPLETE (`1d82890c`) |
| 2 · install elan + Lean + mathlib | COMPLETE — Lean 4.35.0, mathlib `56a00585…` |
| 3 · re-run and report all five claims separately | COMPLETE — five theorems kernel-checked on exactly `[propext, Classical.choice, Quot.sound]` |
| **4 · a submitted claim's lemma, correspondence certified** | **NOT_COMPLETE** |

## 3 · Why (b) cannot be completed here

**The reviewer check is a human judgement, and substituting for it is forbidden.**

The six-layer separation puts the correspondence between a formal statement and
a research statement at **layer 5**, and §6 of the governing directive forbids
promoting a lower layer into it. The same directive forbids
*「將 AI 審閱宣稱為獨立人類專家審閱」*.

A Lean file I write and then certify myself as matching the paper is not a
reviewer check. It is the same claim twice, and `LEAN_OUTCOME` exists precisely
to stop that being recorded as a correspondence. Producing it would manufacture
the appearance of step 4 while leaving its substance undone — worse than the gap
it fills.

**This is not an environmental or resource limit.** Lean is installed and
building; this session built and axiom-audited six fresh theorems in
`lean/cap04/`. The blocker is that step 4 terminates in a person, and no person
has reviewed it.

## 4 · A second, independent blocker on (a)

The only submitted claim registered in this repository is **arXiv:2611.38136v2**,
licensed under the arXiv perpetual non-exclusive licence 1.0 with
`redistributionByPcs: NOT_AUTHORIZED`. Every derived artifact withholds its text.

Transcribing one of its lemmas into a committed Lean file is at minimum an open
licensing question that has not been put to Alvin. A mathematical statement may
well not be protected expression, but "may well not be" is not the standard this
layer has applied to that paper anywhere else, and FINAL-E would have to be
reopened to answer it.

## 5 · What was deliberately NOT done

- The five Pauli identities were **not** offered as step 4. They are this
  laboratory's own theorems about 2×2 complex matrices; no paper submitted them,
  and `paperCorrespondence` reads `NOT_ASSESSED` for every one.
- The three CAP-04 Lean classes were **not** offered as step 4 either. They are
  fixtures this laboratory wrote, not a submitted claim, and
  `reviewerCertified: false` is recorded against them.
- Step 4 was **not** rewritten to use a PCS-authored claim. "From a submitted
  claim" is the operative phrase; swapping in our own work would be redefining
  the step, which item 4 forbids.
- No self-certification of correspondence was written.

## 6 · What would complete it

1. Alvin's decision on whether one lemma statement from arXiv:2611.38136v2 may be
   transcribed into the repository, or the registration of a submitted claim
   under a licence that permits it.
2. Then the Lean statement of that lemma.
3. Then a **named human reviewer** recording, under U4's statement-correspondence
   contract, that the Lean theorem is the paper's theorem — with their name, the
   date, and what they checked.

Until (3) exists, layer 5 stays `NOT_ESTABLISHED` and step 4 stays `NOT_COMPLETE`.

---

`U8_STEP_4 = NOT_COMPLETE` · `BLOCKER = REQUIRES_HUMAN_REVIEWER` (plus an
unresolved licensing question) · `RELEASE_IMPACT = STATED_LIMITATION`
