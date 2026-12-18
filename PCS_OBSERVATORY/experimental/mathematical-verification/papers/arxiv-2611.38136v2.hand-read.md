# arXiv:2611.38136v2 — the 25 statements with no attached proof, read

Source: `RH_Dirichlet_short.tex`, sha256 `8b109d67d37f1e22d9c20a624fb6080af75d964f201aa0a97f16d30edb9f9723`.
Read on 2026-12-18. Read by: Claude (automated reader, under PCS-MVL-01).

This is the hand pass GPT asked for after the structural census reported
**80 statements against 56 proof environments**. That difference was never a
count of missing proofs; this note says what it actually is.

## The conclusion, in the only wording that is accurate

**未發現完全無法定位論證的命題。** No statement was found for which an argument
could not be located.

That is deliberately not 「80 條命題全部具有完整證明」. GPT ruled on the
difference on 2026-12-18 and the ruling is right: the two sentences mean
different things. Locating an argument says a region of text exists that
argues the statement. Having a complete proof says that argument is valid and
sufficient. This pass did the first. `proofValidity` is `NOT_ASSESSED` for all
80 and nothing here changes it.

Recorded proof locations, as ruled:

| status | count | means |
|---|---|---|
| `ADJACENT_PROOF` | 55 | a `\begin{proof}` attached to the statement |
| `DEFERRED_PROOF` | 2 | the proof is said to be in a named section, and that section exists |
| `PRECEDING_PROSE` | 23 | the derivation runs in the text before the statement |
| `PROOF_NOT_LOCATED` | 0 | — |

No claim is made that this detects a proof in another paper. The tool reads
one document; a result cited to a reference is outside what it can see.

## What the difference turned out to be

**It is an authorial style, not a gap.** This paper very often derives a
result in running prose and *then* states it, as the conclusion of the
derivation rather than as a claim to be proved afterwards. The tells are
explicit and consistent, in the author's own words immediately before the
statement environment:

- "the following estimate holds"
- "This gives the following two identities in the original Petersson metrics."
- "we obtain the following identity"
- "The covector argument proves the following rank statement."
- "Both estimates are bounded by the expression below"

A parser that looks for `\begin{proof}` *after* `\end{proposition}` cannot see
any of this. The parser was not wrong to report what it reported; quoting its
number as "24 missing proofs" would have been.

## Result of the pass

| Where the argument is | Count |
|---|---|
| `\begin{proof}` attached after the statement | 55 |
| Deferred by name to a section that exists | 2 |
| Argued in running prose, derivation before the statement | 23 |
| **No argument located anywhere** | **0** |

`PROOF_NOT_LOCATED` is zero for this paper. Nothing here says the arguments
are correct — see the last section.

## The two deferrals, both resolving

| Statement | Line | Deferred to | Target exists |
|---|---|---|---|
| `thm:rh` | 82 | `sec:prime-remainder` ("Section ... completes the proof") | yes |
| `prop:marked-determinant` | 1984 | `sec:marked-determinant-assembly` ("The proof is in Section ...") | yes |

The main theorem is stated in the introduction and proved at the end. That is
ordinary, and the deferral target is a real section of this document.

## The 23 argued in prose

Each was read in place: the lines before the statement environment, and the
lines after. In every case the preceding prose carries the derivation and the
statement is its conclusion.

| Statement | Line | How the argument reaches it |
|---|---|---|
| `prop:marked-petersson-blocks` | 5211 | Normalisation computed above; the block identity is the result. |
| `prop:orbital-truncation-error` | 12955 | Preceded by "the following estimate holds". |
| `lem:representatives-fixed-lattice` | 13726 | The displayed bound `b^{2000n^6(l+1)f}` is derived immediately above and restated. |
| `lem:discriminant-pair-lattice` | 14347 | Dimension count above; the text after attributes the first inequality to two equations by `\eqref`. |
| `prop:adjacent-paired-unfolding` | 17584 | Fubini and quotient integration applied just above. |
| `lem:seesaw-ramified-sandwich` | 18816 | Closes with a contradiction argument above the statement. |
| `prop:measured-seesaw` | 19129 | "This proves equality of the terminal forms" precedes it. |
| `prop:source-hecke-colength` | 23650 | Chain of size bounds ending "Hence ...". |
| `lem:marked-gluing-period-vanishing` | 34116 | Construction of the tuples and the residue test precedes. |
| `prop:first-lift-gram` | 35729 | "This gives the following two identities". |
| `lem:common-real-slice` | 36944 | Two contradiction cases settled above. |
| `prop:normalized-period-exchange` | 39863 | Local Hilbert 90 argument above. |
| `prop:four-block-numerator` | 41787 | Local factor analysis above. |
| `prop:main-critical-height` | 43116 | Allowance bound derived above via `eq:display-rt3`. |
| `prop:common-period-adjoint` | 44552 | Operator identity obtained above by nondegeneracy. |
| `lem:carrier-uniform-approximation` | 46418 | Integral estimate above gives `eq:display-cp6`. |
| `prop:measured-deep-terminal-period` | 50324 | "we obtain the following identity". |
| `prop:chain-determinant-ratio` | 50843 | Quotient of the two factorisations computed above. |
| `prop:chain-determinant-height` | 50999 | Upper bound displayed above. |
| `lem:period-basis-full-rank` | 53571 | "The covector argument proves the following rank statement." |
| `prop:tame-cup-exponent` | 55456 | Vanishing argument above. |
| `prop:crystalline-filtration-cup-exponent` | 56979 | The exponent `51κ` and both regime bounds derived above, ending "Consequently". |
| `prop:crystalline-off-level-colength` | 57997 | "Both estimates are bounded by the expression below". |

`prop:crystalline-filtration-cup-exponent` is the one the automated locator
missed on its first run: its derivation ends with "Consequently", which was
not in the connective list. The list gained that word and the classification
moved. The word is a standard mathematical connective, not a term chosen to
make this paper pass — but it is recorded here because a reader is entitled
to know a detector was changed after seeing the case that broke it.

## What this pass does **not** establish

1. **Nothing here was checked for correctness.** `proofValidity` is
   `NOT_ASSESSED` for all 80 statements. Locating an argument and checking an
   argument are two passes; only the first has run.
2. **"The derivation precedes it" is a reading of layout, not of logic.** That
   prose argues toward the statement is clear; that it argues *validly*, and
   that it establishes the statement *as stated*, is not checked here.
3. **Nothing here supports or refutes GRH.** The paper claims the generalized
   Riemann hypothesis for Dirichlet L-functions. This note is about where its
   arguments are written.
4. **Reachability is `REACHABILITY_NOT_ESTABLISHED` for 53 of the 80.** The
   walk reaches 27 from `thm:rh` by following `\ref` and `\eqref` inside
   statements, their attached proofs, and deferral target sections. For the
   other 53 reachability was **not established** — which is not the same as
   establishing that they are unreachable. A result invoked in prose by
   name, without its label, is invisible to the walk, and a dependency the
   author never wrote down is invisible to every parser. The 53 are a limit
   of the tool, not a finding about the paper, and the status word is chosen
   so that the limit cannot be read as the finding.

## What to read next

By dependency depth from `thm:rh`, not by page order:

1. `sec:prime-remainder` — where `thm:rh` is actually completed.
2. Depth 1: `lem:positive-mellin-criterion`, `prop:zero-free-auxiliary-twist`,
   `prop:real-prime-remainder`, `prop:cancel`, `lem:auxiliary-residue-class`.
3. Depth 2: `prop:marked-upper-estimates`, `prop:marked-determinant`.

The 23 prose-argued statements are **not** the priority. They are the ones
whose location was unclear, and their location is now clear. Priority goes to
the statements the main theorem rests on, whether or not their proofs were
easy to find.
