# U5 mutation run — 2026-12-22

GPT's acceptance requirement: 四類變異測試必須成功捕捉錯誤. Four mutation
classes, each mutation required to make a test fail. A mutation that leaves
the suite green is a finding about the tests, not about the mutation.

    node --test proof-step.test.mjs        over a mutated copy of the tree
    18 distinct mutations                  17 caught, 1 survived

## The four classes

| class | mutations | caught |
|---|---|---|
| 1. the discharge predicate | 3 | 3 |
| 2. the scope comparison | 8 | 8 |
| 3. the non-vacuity guard | 4 | 3 |
| 4. the connective whitelist | 4 | 4 |

## What round 1 found out about the tests

Two mutations survived round 1. One was a real hole: removing the
review-date requirement from `scopeSourceCheck` left the suite green, which
meant **nothing was testing what makes a scope mark usable at all** — and
that check is GPT's required condition 3. Tests `Q05b` and `Q05c` were added
to close it, and round 2 confirms that every one of the five binding fields,
the named-reviewer rule and the open-conditions rule is now load-bearing.

The mutation run is therefore recorded here as it happened, round 1
included, rather than only in its final state. A test suite that was never
challenged is not evidence that it works.

## The one that survives, and why it is left

    SURVIVED  an empty obligation set is allowed
              proof-step.mjs, the EMPTY_OBLIGATION_SET assertion

This is honest and not repaired. Every branch of `generateObligations`
pushes at least one obligation, and the default branch pushes
`RULE_NOT_RECOGNISED`, so the assertion that the set is non-empty **cannot
currently be reached**. Disabling it changes no observable behaviour, which
is exactly why the mutation survives.

It is kept as a guard against a future edit that adds a branch pushing
nothing — the §3.2 invariant stated in code rather than only in prose. It is
**not load-bearing today**, and this file says so rather than letting the
count read as 18/18.

The invariant itself is tested from the other side: *no rule produces an
empty obligation set* exercises all eight rules plus an unrecognised one.
