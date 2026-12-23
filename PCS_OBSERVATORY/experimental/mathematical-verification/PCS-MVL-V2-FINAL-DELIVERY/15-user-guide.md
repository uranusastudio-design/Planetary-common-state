# 15 · User guide — for a researcher

Date 2026-12-23 (Asia/Taipei). Computed and UNVALIDATED.

## What PCS-MVL will do for you

- Hold the dependency structure of a paper's statements, and tell you which
  statements carry the weight.
- **Refuse** a claim it cannot read, and say why, rather than guessing.
- Decide a formula you transcribe — given the expression, its domain and its free
  variables — and hand you an **exact counterexample** when it is false.
- Search a declared index set for a counterexample to a universal claim, and
  confirm a witness by recomputation.
- Run a Lean kernel check and report the axioms it depended on.

## What it will NOT do, and you should not expect it to

- **It does not read proofs for mathematical error.** A gap written in prose — a
  division by something the hypothesis makes zero — passes it unremarked. This is
  measured, not supposed: see `../PCS-MVL-V2-CAP04-FINAL-01.md`.
- **It has verified no proof.** A clean audit means the bookkeeping of an
  argument is consistent.
- **It will not accept a formula without a domain.** Of 2869 formulas extracted
  from a real paper, 2802 had no recorded domain. The other 67 had one guessed
  from nearby words, not declared by the author, and all 67 were still
  refused for want of a declared variable list. You supply those, or nothing
  happens.
- **It says nothing about any Millennium Prize problem.**

## The three ways in, and what each one costs you

| Form | What you give | What you get |
| --- | --- | --- |
| **prose review** | the paper | structure, scope flags, refusals. **No mathematical error-finding.** |
| **structured** | expression + domain + free variables | a decided verdict, with an exact witness if false |
| **formal** | a Lean proposition | a kernel check and an axiom audit |

The second and third require you to have understood the mathematics first. That
is not a defect being apologised for; it is what the tool is.

## Reading a verdict

- `TRUE_ON_STATED_DOMAIN` — on **that** domain, and only that one.
- `FALSE_WITH_WITNESS` / `FALSE_AT_WITNESS` — with a point you can check yourself.
- `UNDEFINED_IN_STATED_DOMAIN` — not false; undefined there. Different thing.
- `CONTRACT_REFUSED`, `SEMANTICS_NOT_ESTABLISHED`, `DOMAIN_NOT_ESTABLISHED`,
  `BUDGET_EXHAUSTED` — **no answer**, for four different reasons. None of them
  means "probably fine".
- `CANDIDATE_COUNTEREXAMPLE` vs `CONFIRMED_COUNTEREXAMPLE` — the second has been
  recomputed and certified; the first has not.

## Getting started

```bash
python3 -m venv mvl-venv
./mvl-venv/bin/pip install 'sympy==1.14.0' 'mpmath==1.3.0'
export MVL_PYTHON="$PWD/mvl-venv/bin/python"     # REQUIRED
cd PCS_OBSERVATORY/experimental/mathematical-verification   # inside your clone
node --test --test-concurrency=1 *.test.mjs
```

Without `MVL_PYTHON` exported, a large part of the suite **skips** rather than
fails. A green run with it unset is not a green run.

## If you disagree

The issue templates ask for the disagreement and the grounds. Contradiction is
the point: this layer exists to be checked, including by you, and a report that
it got something wrong is the most useful thing it can receive.

## Independent testers

Start from `../PCS-MVL-V2-MUSE-ACCEPTANCE-01.md`: what to try on the website, the
full local commands, and the Lean and Mathlib steps with the expected output.
