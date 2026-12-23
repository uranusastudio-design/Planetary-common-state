# PCS-MVL-V2 — U5 mutation closure

> **Record of 2026-12-22.** Statuses and counts are those of that day. What is true now: `PCS-MVL-CURRENT-STATUS.md`.

2026-12-22 (Asia/Taipei). GPT's acceptance requirement: 四類變異測試必須成功
捕捉錯誤. Each mutation must make a test fail; a mutation that leaves the
suite green is a finding about the tests.

    Total      18
    Killed     17
    Survived    1

**17/18 is the result. It is not reported as 18/18.** The raw run is
`u5-mutation/mutation-raw-output.txt`, round 1 included.

## 1. The four classes

| class | mutations | killed |
|---|---|---|
| 1. the discharge predicate | 3 | 3 |
| 2. the scope comparison | 8 | 8 |
| 3. the non-vacuity guard | 4 | 3 |
| 4. the connective whitelist | 4 | 4 |

Method: the module directory is copied, one textual mutation is applied to
the copy, and `node --test proof-step.test.mjs` is run there. The anchor must
occur exactly once or the mutation is skipped rather than silently misapplied.

## 2. What round 1 found out about the tests

Two mutations survived round 1. One was a real coverage hole: removing

    if (!mark.reviewedOn) reasons.push('NO_REVIEW_DATE');

from `scopeSourceCheck` left the whole suite green. **Nothing was testing
what makes a scope mark usable at all** — and that check is GPT's required
condition 3, the §2.4 scope source gate.

`Q05b` and `Q05c` were added. Round 2 confirms that each of the five binding
fields (`semanticsHash`, `sourceId`, `sourceVersion`, `reviewer`,
`reviewedOn`), the named-reviewer rule and the open-conditions rule is
load-bearing: mutating any one of them now fails a test.

Round 1 is kept in the evidence as it happened. A suite that was never
challenged is not evidence that it works, and a mutation report rewritten to
its final state would have hidden the only thing the first round taught.

## 3. The surviving mutation

    SURVIVED  an empty obligation set is allowed
              proof-step.mjs, the EMPTY_OBLIGATION_SET assertion

### 3.1 Control-flow analysis — the primary evidence

`generateObligations` has nine terminal branches: the eight recognised rules
and `default`. Each pushes at least one obligation **unconditionally**, with
no guard in front of the push:

| branch | unconditional pushes | conditional extras |
|---|---|---|
| `ALGEBRAIC_REWRITE` | 4 | — |
| `DOMAIN_RESTRICTION` | 2 | — |
| `SPECIALISE` | 3 | — |
| `CASE_SPLIT` | 2 | one per recorded branch |
| `CITE_THEOREM` | 2 | one per recorded hypothesis |
| `COUNTEREXAMPLE` | 2 | — |
| `NUMERICAL_EVIDENCE` | 1 | the universal-sampling obligation |
| `PROSE_INFERENCE` | 1 | — |
| `default` | 1 (`RULE_NOT_RECOGNISED`) | — |

`switch` on `rule` is total: any value not matching a case reaches
`default`. The minimum over all nine paths is therefore 1, and the
`out.length === 0` test at the end of the function is **unreachable**.

The preceding `EXPRESSION_ADMISSIBLE` push is irrelevant to this conclusion:
it is conditional (`recognised && rule !== PROSE_INFERENCE`), so it can add
to the count but never accounts for the minimum.

### 3.2 Input probe — supplementary evidence only

`u5-acceptance/probe-reachability.mjs` ran 348 inputs: all eight rules plus
`undefined`, `null`, `''`, `' '`, `0`, `1`, `NaN`, `false`, `true`, `[]`,
`{}`, `'constructor'`, `'__proto__'`, `'toString'`, `'hasOwnProperty'`,
`'valueOf'`, `'prototype'`, a trailing-space variant, a lowercase variant, a
`Symbol` and a function, each against twelve shapes with empty, null and
absent `branches`, `citedHypotheses`, `premises`, `conclusion` and
`assertionScope`.

    inputs tried            348
    empty sets produced     0
    EMPTY_OBLIGATION_SET    0
    minimum obligations     1

**This is supplementary and is not a formal proof over all possible
inputs.** 348 inputs cannot establish that no input exists; the
control-flow analysis of §3.1 is what establishes unreachability, and the
probe is corroboration that the analysis matches the running code.

### 3.3 Can any public input trigger it?

No, on the §3.1 analysis: every path pushes. Neither a legal rule, an
unrecognised rule, nor a non-string rule value reaches the assertion,
because the `default` branch catches all of them and pushes one obligation.

### 3.4 Why it is kept

It is a **redundant defensive assertion**: the §3.2 non-vacuity invariant
stated in code rather than only in prose. It is **not load-bearing today**,
which is exactly why the mutation survives, and this document says so rather
than letting the count read 18/18.

### 3.5 Future risk

The assertion becomes load-bearing the moment someone adds a branch that
pushes nothing — for example a new rule whose obligations are all
conditional on recorded data, where a step with none recorded would generate
an empty set and pass with nothing asked of it. That is the failure the
assertion exists to catch, and it is the shape of D-U4-05.

Anyone editing `generateObligations` should treat a surviving mutation on
this line as expected **only** while the table in §3.1 still shows an
unconditional push in every branch. If a new branch is added with no
unconditional push, this mutation must start being killed, and a test must
be added that reaches it.

The invariant is additionally tested from the other side: *no rule produces
an empty obligation set* exercises all eight rules plus an unrecognised one.
That test would not catch a new empty branch unless the new rule were added
to `INFERENCE_RULE`, which §3.5 is the warning about.
