# Reading the 27 reachable statements: progress record

arXiv:2611.38136v2, root `thm:rh`. This records what has actually been read,
statement by statement, and stops where the reading stops. **4 of 27 read.**
It is a progress record, not a verdict.

GPT's ruling of 2026-12-18 asked for 實際審查進度 and said plainly that
dependency-edge counts, test counts and page counts are not mathematical
progress. Neither is this file's length. What follows is only the arithmetic
and the logic that was checked by hand.

Nothing here changes `proofValidity`. It stays `NOT_ASSESSED` for all 80, and
RH / GRH / Proposition 47.1 stay `NOT_ESTABLISHED`.

---

## Read: 4

### `lem:positive-mellin-criterion` (L52114, depth 1) — read, no defect found

The one-sided Mellin criterion: given no twisted zeros in
`Re s ≥ β, |Im s| ≤ H₀` and `R_{d,q₀}(x) ≤ x^{β−1}`, the untwisted factors
have no zeros in `Re s > β, |Im s| ≤ H₀`.

Checked:

- The Landau positivity argument is executed correctly. `h(x) = x^{β−1} − R(x) ≥ 0`,
  so the tail transform `H` has a singularity at its abscissa `a`; the Taylor
  expansion about `b = a + δ` reaching `b − 3δ/2` with Tonelli giving
  convergence at `a + δ/2` is the standard contradiction and the exponents
  are consistent.
- The residue formula `Res = Σ(ord F_χ − ord F_{χ(·/d)}) / (φ ρ(1−ρ))` is
  used correctly for **complex** ρ, not only the real case the text
  illustrates. Inside the rectangle the twisted orders vanish by hypothesis,
  so the numerator is the untwisted multiplicity, a non-negative integer,
  nonzero exactly when a zero exists. Holomorphy of `M_R` on `Re s > β` then
  forces it to be zero. The argument does not need the positivity of the
  residue that the text notes for real ρ; that remark is illustrative.
- Scope is correctly tight. `M_R` holomorphic on `Re s > β` forces every
  residue there to vanish, including at twisted zeros outside the box. The
  lemma does not over-claim from this: it concludes only about untwisted
  zeros inside the box, where the twisted orders are known.
- `R_{d,q₀}(x) = O(1 + log x)` from `Σ_{n≤N} Λ(n)⌊N/n⌋ = log(N!)` and
  `0 ≤ λ(n) ≤ 2Λ(n)` is right.

### `prop:real-prime-remainder` (L52419, depth 1) — read, no defect found in the reduction

Checked the algebra of the reduction, which is where this proposition does
its own work:

- From `R/(av) = R_{d,q₀}(x) − R_{d,q₀}(x₁) + (u/v)R_{d,1}(x₁)`, with
  `mR ≤ faB⁵`, `f = φ(q₀)u` and `u/v ≤ B`:
  `R/(av) ≤ faB⁵/(mav) = φ(q₀)uB⁵/(mv) ≤ φ(q₀)B⁶/m`. The stated inequality
  `R_{d,q₀}(x) ≤ φ(q₀)B⁶/m + |R_{d,q₀}(x₁)| + B|R_{d,1}(x₁)|` follows exactly.
- With `B ≤ 2x^ε` and `m ≥ √x`: `φ(q₀)B⁶/m ≤ 64φ(q₀)x^{−1/2+6ε}`. The two
  `x₁` remainders are `≤ x^{−2}`, and `B·x^{−2} ≤ 2x^{ε−2}`. The stated
  constant `64φ(q₀)+3` absorbs these for large `x`. Consistent.
- The integer-to-real passage is correct: `α = −1/2+6ε ∈ (−1,0)` and
  `⌊y⌋ ≥ y/2` give `⌊y⌋^α ≤ 2^{−α}y^α`, and `ε < 1/100` keeps `α < 0`.

The substance is therefore **entirely** in `prop:cancel` (`mR ≤ faB⁵`) and in
the existence, at each large integer `x`, of a datum with `B ≤ 2x^ε`,
`m ≥ √x`, `log x₁ ≥ x^{ε/12}`. `m ≥ √x` is the demanding one.

### `prop:cancel` (L2001, depth 1) — read, arithmetic verified exactly

This is the load-bearing step. Its proof is six lines and every one was
recomputed.

Substituting `c = n(A − mR + L)` and `δ = DI₀` into `prop:marked-determinant`'s
conclusion `D(A − 3L) ≤ c + 2δ`:

```
DA − 3DL ≤ nA − nmR + nL + 2DI₀
  ⟹ nmR ≤ (n−D)A + nL + 3DL + 2DI₀
```

The paper writes `nmR ≤ (n−D)(A+L) + D(4L + 2I₀)`. Expanding:
`(n−D)A + (n−D)L + 4DL + 2DI₀ = (n−D)A + nL + 3DL + 2DI₀`. **Identical.**

Then with `L = faB⁴` and `I₀ = 10 log(1+2b²) faB³` (both defined at L1819),
the two hypotheses are not approximations — they are exactly what the
inequalities need:

| step | reduces to | hypothesis |
|---|---|---|
| `I₀ ≤ 30L` | `log(1+2b²) ≤ 3 log b`, i.e. `1+2b² ≤ b³` | `b ≥ 3` (19 ≤ 27) |
| `128L ≤ faB⁵` | `128 faB⁴ ≤ faB⁵`, i.e. `128 ≤ B` | `B ≥ 128` |

And `n ≥ D/2` with `nmR ≤ D(4L+2I₀)` gives `mR ≤ 8L + 4I₀ ≤ 8L + 120L = 128L`.
All four stated numbers are correct and tight.

**One step is used without being stated.** Dropping `(n−D)(A+L)` requires
`A + L ≥ 0`, since `n ≤ D` makes the factor `≤ 0`. `L = faB⁴ > 0`, so the
step needs `A ≥ −faB⁴`. The proof does not say this, and `A` is a symbol the
document reuses in at least six unrelated senses (L882, L1657, L3267, L3658,
L7445, L10276), so a reader cannot resolve it locally. This is recorded as a
**question for the author**, not a gap: the quantity is almost certainly a
non-negative covolume logarithm, in which case the step is fine. It is listed
because verifying it requires information the proof does not carry.

### `prop:marked-determinant` (L1985, depth 2) — statement read, proof not read

The hypothesis-to-conclusion shape was read because `prop:cancel` consumes it:
`n ≥ (1−4/b²)D`, `Cov(y) ≤ c`, `Ind(y) ≤ δ` ⟹ `D(A − 3L) ≤ c + 2δ`. The
substitution above is valid for that shape. Its proof is deferred to
`sec:marked-determinant-assembly` and **has not been read**.

---

## Not yet read: 23

`prop:ramified-source-codimension`, `prop:shortness-normalization`,
`prop:orbital-diagonal-moment`, `prop:marked-orbital-span`,
`lem:weighted-lower-equivariance`, `prop:translated-norm-and-index`,
`prop:mixed-gram-inequality`, `prop:common-period-adjoint`,
`prop:chain-determinant-height`, `prop:marked-completion-vectors`,
`lem:marked-source-freeness`, `lem:integral-finite-type-projection`,
`lem:ramified-short-generators`, `prop:upper-terminal-norm`,
`prop:full-orbital-stabilizer-bounds`, `lem:upper-tensor-class-sum`,
`lem:terminal-class-count`, `lem:upper-factorial-sums`,
`lem:terminal-branching-norm`, `lem:auxiliary-residue-class`,
`prop:zero-free-auxiliary-twist`, `prop:marked-upper-estimates`, and
`thm:rh`'s own deferred assembly in `sec:prime-remainder`.

Two of these are depth 1 and were deliberately left for the next pass:
`lem:auxiliary-residue-class` (the splitting conditions the whole modulus
choice rests on) and `prop:zero-free-auxiliary-twist` (whose proof ends with
a divergence-of-reciprocals argument that was skimmed, not checked).

## What this record does not establish

1. **Nothing about whether the paper proves RH.** Four statements were read.
   The automorphic machinery — where the paper's actual claim to novelty
   lives — is untouched.
2. **Not even that the four read are correct.** "No defect found" is a report
   about a reading, by one reader, at one sitting. `prop:cancel`'s algebra was
   recomputed and is exact; that is the strongest thing said here, and it is a
   statement about six lines.
3. **The reading order is the tool's, not the mathematics'.** Depth comes from
   explicit references, which `dependency-layers.mjs` records as references
   and not as dependencies. Reading in this order may well be the wrong order.
   The 27 are the statements the explicit-reference walk reached; for the
   other 53 the status is `REACHABILITY_NOT_ESTABLISHED`, meaning the walk
   did not reach them, not that nothing reaches them.
4. **No new dependency edges were added.** None were found that the explicit
   layer had missed. Had any been, they would go to L3 with this reader named
   and a reason, not into L1.

Read by: Claude (Opus 5), on behalf of PCS, 2026-12-18. Values UNVALIDATED.
