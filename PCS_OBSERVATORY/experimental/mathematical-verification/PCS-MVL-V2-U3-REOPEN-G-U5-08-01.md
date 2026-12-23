# PCS-MVL-V2 — U3 controlled reopen · G-U5-08 root cause

> **Record of 2026-12-22.** Statuses and counts are those of that day. What is true now: `PCS-MVL-CURRENT-STATUS.md`.

**Status** `FIXED`
**Module** U3, `IMPLEMENTATION_FROZEN` since `47471533`
**Reopen reason** G-U5-08, a confident wrong verdict on a logical connective.
Recorded as `PENDING_AUTHORIZATION` at U5 closure and owed, at the latest,
before public-release acceptance. FINAL-D requires it closed with no
alternative entry left open.
**Authorization** Alvin, 2026-12-22, master implementation directive §0 and
§6 U6-B: a frozen module may be reopened under control, with the reason, the
original baseline, a limited scope, an independent commit, re-run acceptance,
and a new freeze record.
**Preserved baseline** `47471533` (U3 implementation), `a4da0be7` (U5 closure)

---

## 1. The defect, reproduced against the pristine engine

Reproduced here by extracting `HEAD` with `git archive` into a separate
directory and running the probe against it, so the "before" column is the
committed engine and not a reconstruction. Raw:
`u3-reopen/raw/g-u5-08-before-fix.out`.

| claim | before | after |
|---|---|---|
| `Implies(x>1, x>2)` | `FALSE_ON_STATED_DOMAIN`, scope `CLOSED_STATEMENT_DECIDED_EXACTLY` | `SEMANTICS_NOT_ESTABLISHED` |
| `Or(x<=1, x>2)` | same | `SEMANTICS_NOT_ESTABLISHED` |
| `And(x>1, x>2)` | same | `SEMANTICS_NOT_ESTABLISHED` |
| `Not(x>1)` | same | `SEMANTICS_NOT_ESTABLISHED` |
| `Eq(x, And(x, x))` | **`TRUE_ON_STATED_DOMAIN`** | `SEMANTICS_NOT_ESTABLISHED` |
| `Eq(x, Or(x, x))` | **`TRUE_ON_STATED_DOMAIN`** | `SEMANTICS_NOT_ESTABLISHED` |

The last two were **not** in the original G-U5-08 record. They were found here
while testing the fix for the first four, and they are the worse of the two
forms: the first four are at least false under a universal reading, while
`Eq(x, And(x, x))` is a confident **TRUE** on a statement that treats a real
variable as a truth value.

## 2. The cause

Two mechanisms, one root.

**Outermost.** `relation_sides(text)` returns `None` when the text states no
relation at its outermost level. `statement()` then builds a `Statement` with
no head and no sides, and `side_symbols` — which reads the free symbols *of
the sides* — is empty for want of anywhere to look. The witness check reported
`CLAIM_HAS_NO_FREE_VARIABLE`, the verdict gate read that as "a closed
statement", and decided it. The engine had just declared a free variable absent
from a statement plainly containing it, and the resulting
`FALSE_ON_STATED_DOMAIN` carried no head, no sides and no witness — a verdict
no reader can check.

Worse, the candidate scan had *already found* a refuting point; it was
discarded as illegitimate by the same empty-`side_symbols` test, and the
conclusion asserted anyway without it.

**Nested.** `Eq(x, And(x, x))` reads as a perfectly ordinary `Eq`. SymPy
reduces `And(x, x)` to `x` inside its own constructor, so both sides are `x`,
and the engine correctly decided the statement it was left with — which is not
the statement the author wrote.

## 3. The fix

Three changes, 153 inserted lines, **no line removed or altered**
(`u3-reopen/raw/u3-root-fix.diff`).

1. **`semantic_fidelity.relation_integrity`** — a connective check, ahead of
   everything else, returning `LOGICAL_CONNECTIVE_NOT_SUPPORTED`. This is the
   single gate both forms now pass through.
2. **`semantic_fidelity.witness_legitimacy`** — `RELATION_NOT_READ` is named
   apart from `CLAIM_HAS_NO_FREE_VARIABLE`. Two different absences must not
   share a reason string, because a reader acting on the second concludes the
   statement is closed.
3. **`sympy_check`** — the verdict gate refuses a statement with no relation
   head rather than calling it closed. Defence in depth: connectives no longer
   reach it, but a non-relational statement that is not a connective still
   would.

### Why the check reads the source text

This is the opposite of what `relation_integrity` does everywhere else, where
the check is deliberately on the parsed **result** and the file says so. The
reason is measured:

```
Not(x > 1)        parses to   x <= 1     a Relational, no connective left
Eq(x, And(x, x))  parses to   True       a BooleanAtom, no connective left
Implies(x>1,x>2)  parses to   Implies(…) survives
```

SymPy evaluates a connective away inside its constructors. A tree walk catches
the one form that happens to persist and misses the rest — including the
dangerous one. So the text is scanned for applied connective names and for the
infix spellings `>>`, `<<`, `&`, `|`, `~`, and the parsed tree is walked
afterwards as a second net.

This is the same principle as U5's `expression-guard.mjs`, which scans the
written expression rather than the parse. That the root fix had to arrive at
the same answer independently is worth recording: the guard stops U5 from
asking; this stops every other caller from asking.

### An error made and corrected here

The first version of the tree walk tested `isinstance(node, Boolean)`. In
SymPy, `Symbol` subclasses `Boolean`, so **every claim containing a variable
was refused** — `x**2 >= x` and `Eq(sqrt(x**2), x)` among them. The positive
controls caught it immediately. `BooleanFunction` is the correct class:
`Symbol` and `Relational` are both `Boolean` and neither is a connective. The
mistake is kept in this record because the mutation that reinstates it is now
part of the suite.

## 4. Acceptance

| check | result |
|---|---|
| G-U5-08 probe, six connective forms | all refused |
| positive controls, seven ordinary claims | unchanged, verdict for verdict |
| MVL regression, serial | **381 / 381** |
| geometric-evolution | 139 / 139 |
| PCS-GEF | 19 / 19 |
| 4D layered viewer | 45 / 45 |
| main regression total | **539 / 539** |
| 102 historical controls, all eight families | **0 differing lines**, timing normalised |
| mutation rounds 1–3 | 24 distinct, 23 caught, 1 survived — unchanged |
| mutation round 4, this fix | **4 / 4 caught** |

Three tests were added to `relation-integrity.test.mjs` (378 → 381): the
refusal with both forms, the text-versus-parse reason, and the positive
controls including a genuinely closed statement still being decided.

Round 4 in full (`u3-reopen/raw/mutation-round4.out`):

```
caught  connective names are no longer read from the text
caught  the infix spellings are no longer read
caught  the connective is detected and then ignored
caught  the tree walk tests Boolean instead of BooleanFunction
```

The last one fails 27 tests, which is the positive controls doing their job.

### The 102 controls

Zero differing lines in every family, after normalising timestamps, hashes and
timings. The fix is reached only by a statement containing a connective, and
no historical control uses one. C01–C09, which was the family most likely to
move, is identical line for line.

## 5. What is now true, and what is not

1. **PCS does not decide logical connectives, and no longer pretends to.** It
   tests one relation at one point. It has no inference rules. A statement
   built from connectives returns `SEMANTICS_NOT_ESTABLISHED` with the reason
   named.
2. **This is a refusal, not a capability.** Nothing here lets PCS verify a
   claim it could not verify before. It stops PCS from answering a question it
   cannot answer, which is the opposite of an improvement in reach.
3. **Two guards now exist where there was one.** U5's expression guard and
   this root refusal are independent, and either alone would stop the measured
   cases. That redundancy is deliberate: the guard covers U5's callers, the
   root covers everyone else, including a direct caller of the Python engine.
4. **No claim is made that every unsupported input is now refused.** Two forms
   were measured and both are closed. A third form nobody has thought of is
   not covered by that evidence, and the allow-list approach — refuse what is
   not permitted — is what limits the damage, not an enumeration of what is
   wrong.
5. **U3's frozen baseline `47471533` still stands as the record of what was
   accepted then.** This reopen does not rewrite it. The engine as it now
   stands is a later, independently recorded state.

`proofValidity = NOT_ASSESSED` · `CAP-04 = NOT_ESTABLISHED`

— Recorded 2026-12-22 (Asia/Taipei). Computed and UNVALIDATED.
