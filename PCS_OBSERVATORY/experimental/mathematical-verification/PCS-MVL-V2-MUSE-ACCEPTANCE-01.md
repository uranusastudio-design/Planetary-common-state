# PCS-MVL V2 · independent acceptance, for Muse

**What to test:** a limited engineering release. The software is finished and
frozen; its scientific limits are kept, not solved. Please try to break it. A
result that contradicts ours is the most useful thing you can send back.

> **For the second run · 2026-12-24.** Your first run, on `ae65d454`, found a real
> defect in the memory limit and a real fault in a browser test. Both are repaired,
> and looking into the first uncovered a worse one: see
> `PCS-MVL-V2-CROSS-PLATFORM-01.md`. The cause was Linux against macOS, not Node 24
> against 26. Please run everything again on **one** commit, the newest on `main`,
> and send its hash with the results. Results from two commits cannot be added up.
>
> **For the third run · 2026-12-24.** You reported 498 of 498 on `6b154b4b`. Since then
> eight more defects were found by reading real papers, and repaired:
> `PCS-MVL-V2-CLAIMED-PAPERS-01.md`. The newest commit on `main` has 509 tests. Please
> paste the output itself, not only the counts.
>
> **For the fourth run · 2026-12-24.** One page is new, the research axis:
> `PCS-MVL-V2-RESEARCH-AXIS-01.md`. The newest commit on `main` has 531 tests. Please
> also read the table of seven problems against its sources, and say where an entry
> claims more than its source does. That is the part no test can check.
>
> **After the fourth run · 2026-12-24.** You sent seven points. Six led to a repair and
> one did not; the reasons are in `PCS-MVL-V2-RESEARCH-AXIS-01.md`. The newest commit on
> `main` has 533 tests. If you still think the seventh is wrong, say so.
>
> **For the fifth run · 2026-12-25.** The reader of papers and the check of formulas were
> repaired: `PCS-MVL-V2-CLAIMED-PAPERS-02.md`. The newest commit on `main` has 550 tests.
> Please also try to make PCS call a true formula false, or a false one true. That is the
> kind of mistake that was found this time.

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
| **Open the research axis** | ten checks computed in your browser, `10 of 10 agree`, and four answers: supported, supported in part, refuted, not established |

A counterexample search, SymPy and Lean do **not** run on the website.

## 2 · On your own computer

Needs Git, Node, Python, and Chrome or Chromium. Run here: Node 24.22 and 26.7,
Python 3.12 and 3.14. A difference is a finding.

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

Expect 550 tests, 0 failed, 0 cancelled and **0 skipped**. Skipped tests mean
`MVL_PYTHON` is not set, and the run does not count. Cancelled ones mean that no
browser was found or it could not start: set `MVL_BROWSER` to its path **before**
the run, so that all of it is one run. The first line of the browser's own error is
in the output.

The same browser tests against the live site:

```bash
MVL_BASE_URL=https://planetarycommonstate.org node --test browser-e2e.test.mjs
```

Expect 18 passed and 4 skipped. The four serve a broken page on purpose, so they
run only locally.

If your browser cannot get out through a proxy, say **not tested** for this step.
You can still show that the site serves the files you tested, which is less than
using the page but not nothing:

```bash
NODE_USE_ENV_PROXY=1 node compare-deployment.mjs https://planetarycommonstate.org HEAD
```

## 3 · U8: Lean and Mathlib

Install Lean once from <https://lean-lang.org/install/>. The pinned version,
4.35.0, is fetched for you. From the folder you cloned:

**Three control classes. Core Lean, no Mathlib, a few seconds.**

```bash
cd PCS_OBSERVATORY/lean/cap04
lake build
lake env lean controls/Audit.lean
lake env lean controls/ClaimedAxiom.lean
```

Expect six theorems resting on nothing, or on `propext` and `Quot.sound`. The last
command is a control: it compiles, and must name `two_eq_one_if_claimed`.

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
| CAP-05 | your first run was the first by someone other than its author on another machine, with one failure and the live page not tested. A complete one is what you are being asked for. It is not an outside academic review |
| G-U7-01 | some tests depend on how busy the machine is: mitigated, still **OPEN** |
| U8 step 4 | needs a named human reviewer |

PCS has not verified a proof of any research paper, and nothing here bears on
whether a Millennium Prize problem is solved.

## 5 · Reporting

<https://github.com/uranusastudio-design/Planetary-common-state/issues/new/choose>

Please include the commit (`git rev-parse HEAD`), your system, the full output,
and `uptime` before and after if a SymPy test failed. The findings are yours to
make: nobody at PCS will fill in this result for you.
