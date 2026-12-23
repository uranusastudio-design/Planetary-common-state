# PCS-MVL V2 · independent acceptance, for Muse

**What to test:** a limited engineering release. The software is finished and
frozen; its scientific limits are kept, not solved. Please try to break it. A
result that contradicts ours is the most useful thing you can send back.

## 1 · On the website

<https://planetarycommonstate.org/PCS_OBSERVATORY/experimental/mathematical-verification/>

| Try | Expect |
| --- | --- |
| 中文, then EN | all labels change, and change back |
| **Load the worked example** | `EXTRACTION_VERIFIED`, 2 statements |
| paste `10.48550/arXiv.2611.38136` → **Read it** | recognised as a DOI, not fetched |
| open any PDF | `EXTRACTION_HOLD`: held, not guessed |
| evaluate `sqrt(2)` at 50 digits | 1.4142135623730950488016887242096980785696718753769 |
| evaluate `40^2+40+41`, then `41*41` | 1681 both times: *n² + n + 41 is always prime* is false at n = 40 |
| evaluate `x>0 and y>0`, `1/0`, `alert(1)`, or nothing | a refusal with a reason, never a value |
| **Build report**, then both downloads | the report says it does not establish that a paper is correct |
| evaluate something else after building a report | the report is marked out of date and cannot be downloaded |
| a phone | nothing runs off the side |

A counterexample search, SymPy and Lean do **not** run on the website.

## 2 · On your own computer

Needs Git, Node 26, Python 3.14 and Google Chrome. Other versions may work; a
difference is a finding.

```bash
git clone --filter=blob:none --sparse https://github.com/uranusastudio-design/Planetary-common-state
cd Planetary-common-state
git sparse-checkout set .github PCS_OBSERVATORY/experimental PCS_OBSERVATORY/lean
python3 -m venv ../mvl-venv
../mvl-venv/bin/pip install 'sympy==1.14.0' 'mpmath==1.3.0'
export MVL_PYTHON="$(cd .. && pwd)/mvl-venv/bin/python"
cd PCS_OBSERVATORY/experimental/mathematical-verification
node --test --test-concurrency=1 *.test.mjs
```

This fetches only what the tests need, about 31 MB. An ordinary `git clone` also
works and takes several GB.

Expect 474 tests, 0 failed and **0 skipped**. Skipped tests mean `MVL_PYTHON` is
not set, and the run does not count.

The same browser tests against the live site:

```bash
MVL_BASE_URL=https://planetarycommonstate.org node --test browser-e2e.test.mjs
```

Expect 13 passed and 4 skipped. The four serve a broken page on purpose, so they
run only locally.

## 3 · U8: Lean and Mathlib

Install Lean once from <https://lean-lang.org/install/>. The pinned version,
4.35.0, is fetched for you. From the folder you cloned:

**Three control classes. Core Lean, no Mathlib, a few seconds.**

```bash
cd PCS_OBSERVATORY/lean/cap04
lake build
printf 'import Cap04\n#print axioms Cap04.ClassC.not_all_prime\n' > .lake/audit.lean
lake env lean .lake/audit.lean
```

Expect `does not depend on any axioms`.

**The Mathlib project. About 1.5 GB for the part it imports.**

```bash
cd ..
lake exe cache get Mathlib.Basic.Complex.Basic Mathlib.Data.Matrix.Basic \
  Mathlib.Data.Matrix.Mul Mathlib.LinearAlgebra.Matrix.Notation Mathlib.Tactic.NormNum
lake build
lake env lean controls/SorryControl.lean
lake env lean controls/FalseControl.lean
lake env leanchecker PcsVerify.PauliB0
```

Expect five theorems, each depending on `propext, Classical.choice, Quot.sound`
and nothing else. `SorryControl` compiles **and its audit names `sorryAx`**.
`FalseControl` must fail. `leanchecker` prints nothing when it succeeds.

`lake exe cache get` with no names fetches all of Mathlib, roughly 11 GB.
To run all of this from an empty folder with the checks built in:

```bash
python3 -I ../experimental/mathematical-verification/u8-rebuild-01/rebuild.py /tmp/u8-check
```

### Six different things, often taken for one

| | What it is | State |
| --- | --- | --- |
| Website | import, evaluate, report | runs in the browser, no Lean |
| Local Lean backend | `lake build` on your computer | works |
| Mathlib build | compiled files from the Mathlib project's own cache | fetched, not compiled by us |
| Kernel check | Lean accepts the proof of the statement **as written in Lean** | five Pauli identities and the control classes |
| Axiom audit | what each theorem rests on | standard axioms only |
| Same statement as a paper's | a person confirms the Lean statement *is* the paper's theorem | **NOT_COMPLETE** (U8 step 4) |

## 4 · What has not been shown

| | |
| --- | --- |
| CAP-02 | no formula taken from a real paper reached a verdict unaided: 0 of 67 |
| CAP-04 | reading prose, PCS separated 1 of 3 control arguments. Original gate: **FAIL** |
| CAP-05 | nobody outside PCS has reproduced this, and no second machine has. **That is what you are being asked to do** |
| G-U7-01 | two tests that depend on machine load: mitigated, still **OPEN** |
| U8 step 4 | needs a named human reviewer |

PCS has not verified a proof of any research paper, and nothing here bears on
whether a Millennium Prize problem is solved.

## 5 · Reporting

<https://github.com/uranusastudio-design/Planetary-common-state/issues/new/choose>

Please include the commit (`git rev-parse HEAD`), your system, the full output,
and `uptime` before and after if a SymPy test failed. The findings are yours to
make: nobody at PCS will fill in this result for you.
