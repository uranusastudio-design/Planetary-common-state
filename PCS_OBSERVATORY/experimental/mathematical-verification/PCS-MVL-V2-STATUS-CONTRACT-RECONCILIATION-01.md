# PCS-MVL-V2 · Status contract reconciliation 01

> **Record of 2026-12-20.** Statuses and counts are those of that day. What is true now: `PCS-MVL-CURRENT-STATUS.md`.

Read-only. Answers one line of the PCS-MVL-V2 Technical Ruling §二:
「上述名稱為候選契約,須核對既有狀態命名,避免重複建立相同語意。」

No code changed. U1 is not authorized; this is the check that must happen
*before* U1 and U2 are allowed to name anything.

## 1. What already exists

Enumerations found in `PCS_OBSERVATORY/experimental/mathematical-verification/`
that carry outcome semantics (not error codes, not domain labels):

| Module | Enumeration | Members |
|---|---|---|
| `counterexample.mjs` | `OUTCOMES` | `CANDIDATE_COUNTEREXAMPLE`, `CONFIRMED_COUNTEREXAMPLE`, `NO_COUNTEREXAMPLE_FOUND`, `SEARCH_INCONCLUSIVE` |
| `counterexample.mjs` | `CERTIFICATION_KINDS` | `EXACT_ALGEBRAIC`, (an unimplemented rigorous-enclosure kind) |
| `counterexample.mjs` | `UNCERTAINTY_KINDS` | `NUMERICAL_UNCERTAINTY_ESTIMATE`, `CERTIFIED_ROOT_ENCLOSURE` |
| `verification-status.mjs` | `VERIFICATION_STATUS` | `SOURCE_VERIFIED`, `EXTRACTION_VERIFIED`, `NUMERICAL_PASS`, `GEOMETRIC_PASS`, `ANALYTICAL_PASS`, `FORMAL_PASS`, `CANDIDATE_COUNTEREXAMPLE`, `CONFIRMED_COUNTEREXAMPLE`, `FAIL`, `HOLD`, `UNSUPPORTED`, `NOT_RUN` |
| `verification-status.mjs` | `EXECUTION_STATUS` | `COMPLETE`, `PARTIAL`, `FAILED`, `NOT_RUN` |
| `proof-check.mjs` | witness statuses | `FALSE_WITH_WITNESS`, `FALSE_AT_WITNESS`, `HOLDS_AT_WITNESS` |
| `sympy_check.py` | `status` field | `TRUE_ON_STATED_DOMAIN`, `FALSE_WITH_WITNESS`, `FALSE_AT_WITNESS`, `HOLDS_AT_WITNESS`, `UNDECIDED`, `NOT_PARSED`, `CONTRACT_REFUSED`, `WITNESS_OUTSIDE_DOMAIN` |
| `formulas.mjs` | `DOMAIN` | `NATURAL`, `INTEGER`, `REAL`, `POSITIVE_REAL`, `COMPLEX`, `UNSPECIFIED` (reported as `DOMAIN_UNSPECIFIED`) |

`RESOURCE_LIMIT` also exists, in `dirichlet.mjs`, `counterexample.mjs`,
`verification-engine.mjs` and `special-functions.mjs` — but it is a **thrown
precondition refusal**, raised *before* a computation starts, never a recorded
outcome of one that ran.

## 2. The five candidate names, checked one by one

| GPT candidate | Verdict | Existing name that already carries it |
|---|---|---|
| `EXACT_COUNTEREXAMPLE` | **DUPLICATE — do not create** | `CONFIRMED_COUNTEREXAMPLE` (region search) and `FALSE_AT_WITNESS` / `FALSE_WITH_WITNESS` (symbolic witness). Both already mean "refuted, and not by a numerical threshold". `counterexample.mjs` already enforces that a candidate may not be promoted without a `certification`. |
| `NO_WITNESS_FOUND` | **DUPLICATE — do not create** | `NO_COUNTEREXAMPLE_FOUND`, whose docstring already states it is not a proof. |
| `UNDECIDED` | **ALREADY EXISTS — reuse verbatim** | `sympy_check.py` emits it today. `proof-check.mjs:102` already states `UNDECIDED_IS_NOT_UNDECIDABLE`. No new name needed; the gap is that nothing *acts* on it. |
| `BUDGET_EXHAUSTED` | **NEW — no existing equivalent** | Nearest neighbours are both wrong: `RESOURCE_LIMIT` refuses *before* running; `SEARCH_INCONCLUSIVE` means the search could not complete its own internal checks, not that it was cut off by a budget. A run that was stopped by a step or wall-clock budget has no name today. |
| `DOMAIN_NOT_ESTABLISHED` | **NEW — no existing equivalent** | `DOMAIN_UNSPECIFIED` means *the paper did not state a domain*. `WITNESS_OUTSIDE_DOMAIN` means *a specific point fell outside a known domain*. Neither means *PCS could not compute the valid common domain*. This is precisely the hole U1 is for. |

## 3. The consequence for U1 and U2

Three of GPT's five candidates are semantic duplicates of names PCS already
uses, so U2 must **not** introduce them. Two are genuinely new and must be
added. The contract U2 should carry:

- reuse `CONFIRMED_COUNTEREXAMPLE` / `FALSE_AT_WITNESS` — not `EXACT_COUNTEREXAMPLE`
- reuse `NO_COUNTEREXAMPLE_FOUND` — not `NO_WITNESS_FOUND`
- reuse `UNDECIDED` as it stands
- add `BUDGET_EXHAUSTED`
- add `DOMAIN_NOT_ESTABLISHED`

This also settles plan finding §0.3 in the direction the engine inventory
already pointed: the budget that `BUDGET_EXHAUSTED` reports is the existing
`RESOURCE_BUDGET` exported by `geometric-evolution/engine.mjs`, not a new one.

`DOMAIN_NOT_ESTABLISHED` must sit **above** `TRUE_ON_STATED_DOMAIN` in
`sympy_check.py`: when the valid common domain cannot be established, the
ruling forbids returning `TRUE_ON_STATED_DOMAIN`, so the only correct answer
is the new name.

## 4. What this does not establish

Naming is not capability. Adding two members to a status contract moves no
capability verdict. `CAP-04` stays `NOT_ESTABLISHED`. Nothing here is
implemented; U1 remains unauthorized.

## 5. Boundaries

Read-only inspection. Not pushed. Not deployed. Lean not installed.
PCS STATE = HOLD · RESIDUAL_PANEL = FROZEN · F_theta = HOLD · STORAGE = P0
RH / GRH / PROPOSITION_47_1 = NOT_ESTABLISHED
