# PCS-MVL-V2 — U6 implementation, acceptance and freeze

> **Record of 2026-12-22.** Statuses and counts are those of that day. What is true now: `PCS-MVL-CURRENT-STATUS.md`.

**Module** U6 — general counterexample search over a declared index set
**Specification** `PCS-MVL-V2-CAPABILITY-UPDATE-PLAN.md` §U6 (`P3`, gap 7),
read from the repository and not restated from the directive.
**Status** `IMPLEMENTATION_FROZEN` · `ACCEPTED_WITH_DECLARED_LIMITATIONS`
**Baseline** this commit, on `feature/pcs-mvl-01`
**Authorization** Alvin, 2026-12-22, master implementation directive §4

---

## 1. The specification, as written in the repository

> **Code path and defect.** `counterexample.mjs:searchZeros({sigmaRange,
> tRange, …})` grid-scans a **complex rectangle** for zeros of an analytic
> function. It is correct and well-guarded, and it is the only search PCS has.
> There is no way to ask "is this claim false somewhere in ℕ?" — so for CAP-04
> class C, PCS could not look for `n = 40`, and the audit found `1681 = 41²` by
> calling SymPy directly, outside PCS.

That last clause is the whole defect. A capability exercised by stepping
around the system is not a capability of the system.

**Acceptance condition**, verbatim:

> Given "n²+n+41 is prime for all n ∈ ℕ" and the range `0 ≤ n ≤ 100`, PCS
> returns `CONFIRMED_COUNTEREXAMPLE` at **n = 40** with the factorization
> `1681 = 41²` as exact evidence — found by PCS, through its own interface.

**Controls**, verbatim: n²+n+41 over `0…39` → `NO_COUNTEREXAMPLE_FOUND` with
the bound attached and no claim of truth · the same over `0…100` → n = 40 · a
true claim over a large range → no counterexample, no truth claim · a claim
false only at a non-integer point searched over ℤ → nothing found, bound
stated · a floating-point near-miss that must **not** be promoted.

## 2. What was built

`search-index-set.mjs`, beside `searchZeros` and not inside it.
`counterexample.mjs` is unchanged: its tests are a frozen regression surface
and the two searches answer different questions.

| export | what it is |
|---|---|
| `INDEX_SET_KINDS` | `INTEGER_RANGE`, `ARITHMETIC_PROGRESSION`, `RATIONAL_GRID` |
| `enumerateIndexSet` | the points, as exact `BigInt` pairs — never a float |
| `EVALUATION` | `EXACT` may promote, `NUMERICAL` may not |
| `EXACT_WITNESS_KINDS` | the three evidence kinds this module can check itself |
| `verifyExactWitness` | checks them, in integer arithmetic |
| `POINT_VERDICT` | `HOLDS`, `FAILS`, `NOT_DECIDED` |
| `searchIndexSet` / `searchIndexSetAsync` | the search, sync and async |
| `classifyIndexSearch` | the verdict table, pure, shared by both |
| `integerIsPrime` | trial division in `BigInt`, which yields a factor |

### Three decisions worth stating

**No unbounded set has a shape here.** There is deliberately no
`ALL_NATURAL_NUMBERS`. A search over an unbounded set cannot terminate, and a
search that cannot terminate cannot report the bounds it covered — and the
bounds are the only thing a negative result is worth. A set over the limit is
**refused**, not truncated: a truncated search reports bounds it did not cover.

**Exactness is recomputed, not accepted.** The caller does not pass
`exact: true`. They pass *evidence* — a factorization, an exact rational
inequality — and this module verifies it here before anything is promoted.
That is U4's discipline applied to a search: a caller who says "this is exact"
has stated their own confidence, which is not a mathematical fact. A caller
who declares `EXACT` and offers nothing checkable gets
`CANDIDATE_COUNTEREXAMPLE`, and U6-07 tests exactly that.

**Two entry points, not one with an `await`.** An async predicate passed to
the synchronous `searchIndexSet` would arrive as a Promise with no `verdict`
field, land in `undecided`, and show up as a hole rather than silently as a
pass. That is survivable but confusing, so there are two names instead.

## 3. Acceptance

16 cases, `search-index-set.test.mjs`, raw in `u6-acceptance/raw/`.

| case | what it establishes |
|---|---|
| U6-01 | **the acceptance condition**: n = 40, `CONFIRMED_COUNTEREXAMPLE`, `1681 = 41 × 41` recomputed here |
| U6-02 | n = 41 fails too (1763 = 41 × 43); `stopAtFirst` reports how far it got, which is not to 100 |
| U6-03 | over 0…39, `NO_COUNTEREXAMPLE_FOUND`, bounds in the answer, **no `establishes` field at all** |
| U6-04 | a true claim over 1000 points: nothing found, nothing claimed |
| U6-05 | false only off the lattice — nothing over ℤ; `1/2` found exactly over a grid of halves |
| U6-06 | a floating-point near-miss stays a candidate |
| U6-07 | a caller cannot promote their own failure by declaring it exact |
| U6-08 | evidence that does not check out names the check that failed |
| U6-09 | an undecided point is not a point that passed |
| U6-10 | a predicate that throws leaves a hole |
| U6-11 | every set is finite and exact; rationals stay numerator/denominator pairs |
| U6-12 | unbounded, empty, oversized and unknown sets are refused |
| U6-13 | no claim or no predicate, no search |
| U6-14 | a certification without a stated argument is not a certification |
| U6-15 | trial division is exact and says when it will not answer |
| U6-16 | **integration**: the search drives the frozen U1–U3 engine as its predicate |

U6-16 is the path a paper's claim would actually travel: U6 chooses the
points, `refuteWithWitness` against the real SymPy backend decides them, and
U6 refuses to promote anything the engine did not establish. Over `0…6` for
`Eq(x**2, 2*x+3)` it confirms 0, 1, 2, 4, 5, 6 and passes 3, with no undecided
points.

### Regression

| suite | result |
|---|---|
| MVL, serial | **397 / 397** |
| geometric-evolution | 139 / 139 |
| PCS-GEF | 19 / 19 |
| 4D layered viewer | 45 / 45 |
| **main total** | **555 / 555** |
| 102 historical controls | **0 differing lines**, all eight families |
| U6 mutations | **12 / 12 caught** |

The twelve mutations break, one at a time: the promotion rule in two ways, the
factor product, a factor of 1, unknown evidence kinds, rational comparison by
division instead of cross-multiplication, a truth claim on a negative result,
the bounds dropped from a negative result, an undecided point counted as a
pass, a thrown predicate counted as a pass, silent truncation, and an empty
range reported as finding nothing. Every one is caught.

## 4. What U6 does not do

1. **It does not establish any claim.** A finite search refutes or it finds
   nothing. There is no code path in this module that produces a field
   asserting a claim is true, and U6-03 asserts that absence rather than
   trusting it.
2. **It is not a decision procedure over ℕ.** It searches the set it was
   given. "n ∈ ℕ" is not a set it can enumerate and it will not pretend to.
3. **`integerIsPrime` is trial division.** O(√n), capped at 10¹², and it
   returns `decided: false` above that rather than guessing. It is not a
   general primality test and the acceptance case does not need one.
4. **The three evidence kinds are a closed list.** Anything else needs a
   certification with a stated mathematical argument, on the same terms
   `counterexample.mjs` already imposes. This module checks integer and
   rational arithmetic; it does not check proofs.
5. **CAP-04 is not closed by this.** U6 closes gap 7 — PCS can now find
   `n = 40` through its own interface. CAP-04 needs three control classes to
   produce three different verdicts, and the third needs U8.

`proofValidity = NOT_ASSESSED` · `CAP-04 = NOT_ESTABLISHED`

— Recorded 2026-12-22 (Asia/Taipei). Computed and UNVALIDATED.
