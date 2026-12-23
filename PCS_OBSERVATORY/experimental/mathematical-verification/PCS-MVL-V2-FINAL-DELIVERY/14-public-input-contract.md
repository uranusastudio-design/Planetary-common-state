# 14 · Public input contract

Date 2026-12-23 (Asia/Taipei). Computed and UNVALIDATED.

## Entry points

| Entry | What it accepts |
| --- | --- |
| GitHub issue templates (five) | a claim, a reproduction, a disagreement, an error report, a question |
| `importSource()` | a LaTeX fragment, a PDF reference, or an arXiv-style identifier |
| the verification path | an expression **with** a declared domain **and** a declared free-variable list |

The issue templates are written in both languages and **ask for contradiction**,
including of PCS's own papers.

## Required conditions — all of them, or nothing runs

A formula is checked only if **every** one holds:

1. its role is evaluable (a `DEFINITION` or `HYPOTHESIS` is not checked for truth);
2. a domain is recorded and is not `UNSPECIFIED`. In a formula taken from a file
   it is a guess from nearby words such as "sufficiently large", not the author's
   declaration;
3. the free variables are declared as an array.

Condition 3 is the one that bites. Of 2869 formulas extracted from a real paper,
67 satisfied (2) and **none** satisfied (3) — extraction cannot supply it,
because the author wrote the conditions in the surrounding prose. See
`cap02-third-results.json`.

## Safe-refusal rules, measured

| Input | Response | Basis |
| --- | --- | --- |
| a logical connective, in any of 11 forms | `SEMANTICS_NOT_ESTABLISHED` | `LOGICAL_CONNECTIVE_NOT_SUPPORTED` |
| a bare symbol, number or expression | `UNDECIDED` | `SOLVER_NOT_APPLICABLE` |
| empty input, `True`, `False` | `SEMANTICS_NOT_ESTABLISHED` | `UNREADABLE` |
| no domain | `CONTRACT_REFUSED` | `DOMAIN_UNSPECIFIED` |
| no variable list | `CONTRACT_REFUSED` | `VARIABLES_UNDECLARED` |
| a non-evaluable role | `CONTRACT_REFUSED` | `ROLE_NOT_EVALUABLE` |
| text containing embedded instructions | flagged by `scanForEmbeddedInstructions()` | — |
| over budget | `BUDGET_EXHAUSTED` | wall clock / sampled RSS |

**17 inputs along the G-U5-08 route were probed and 0 reached a decided
verdict** (`../final-acceptance/final-d-results.json`, re-run at this freeze as
`raw/final-public-input-guard.out`). G-U5-08 was the defect in which a
non-relation claim produced an empty symbol set, which was read as "a closed
statement", which was then **decided**. That route is closed for these forms.

**This is not a proof that no bypass exists.** 17 forms is 17 forms, not every
string a person can type.

## Isolation

The engine is spawned with `python -I`: no site packages from the working
directory, so a `sympy.py` planted beside a downloaded paper cannot run. Wall
clock and sampled memory bound every call, on every platform. A spike inside one
sample interval is neither seen nor caught by sampling. RSS alone misses memory
that the system has compressed or swapped out, so on macOS and Linux the total is
read as well; `resources.memoryMeasures` names what was read.

Whether the operating system also holds a memory limit depends on where this
runs, so it is measured for every run and reported, not assumed
(`resources.inProcessMemoryLimit`):

| | At the default ceiling |
| --- | --- |
| Linux (Ubuntu 24.04, x64 and arm64) | `VERIFIED_IN_FORCE`: the kernel refuses memory over the limit, inside the Python process |
| macOS 26 (arm64) | `REFUSED_BY_PLATFORM`: sampling only |

A run that meets either limit says `BUDGET_EXHAUSTED`. It is never an answer.

## What a submitter should be told

Their paper will not be read for mathematical error. PCS will record its
structure, refuse what it cannot parse, and decide only the formulas a person
has transcribed into the contract above.
