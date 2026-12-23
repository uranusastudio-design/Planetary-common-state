# PCS-MVL V2 · U7 — assumptions, cited hypotheses, and load-bearing scope

> **Record of 2026-12-22.** Statuses and counts are those of that day. What is true now: `PCS-MVL-CURRENT-STATUS.md`.

**Status:** IMPLEMENTED — acceptance run recorded below
**Scope:** gaps 8, 9 and 10 of the capability audit
**Date:** 2026-12-22 (Asia/Taipei)
**Values are computed and UNVALIDATED.** Nothing here has had independent human
expert review.

---

## 0 · Baseline divergence, recorded rather than overwritten

§1 of the master implementation directive requires the actual repository state
to be checked against the baseline the directive states, and any difference to
be **recorded with its reason, not silently overwritten**. There is a
difference, and it is this:

| The directive states | The repository actually holds |
| --- | --- |
| HEAD `a4da0be7` | `2ddecce1` |
| U5 freeze = HOLD | U5 frozen, record `5f86f850` |
| MVL suite 371 / 373 | 397 / 397 before U7, 422 / 422 after |
| Main regression 529 / 531 | 555 / 555 |
| Mutation 17 / 18 | 18 distinct historical + 12 (U6) + 4 (U3 reopen) + 6 (round 3) |

**Reason:** the directive was written against the state at the time it was
drafted. Between then and now, and under the same authorization, four commits
landed: the deterministic regression-test repair (`161f3f62`), the U5 freeze
record (`5f86f850`), the controlled U3 reopen that fixed the G-U5-08 root cause
(`02260e37`), and U6 (`2ddecce1`). The two test failures the directive counts
are the two timing-dependent tests that `161f3f62` repaired; they are not
outstanding. No baseline was rewritten and no earlier failure record was
altered to produce these numbers.

---

## 1 · What was wrong

Three gaps, and they share a shape worth naming: **in each one the graph
recorded the paper perfectly accurately, and nobody asked the follow-up
question.** Every arrow was correct. The audit was still blind.

### Gap 8 — a relabelled lemma vanished

`SELF_STANDING` contained `ASSUMPTION`, and both `derivationBreaks()` and
`unrootedChains()` skipped every self-standing node. So:

```
thm:main  --REQUIRES-->  hyp:unproved  (type: ASSUMPTION)
```

produced `derivationBreaks: []` and `unrootedChains: []`. A hard lemma, retyped
as an assumption, disappeared from the audit completely. This was the cheapest
possible route past the module's strongest check, and it cost one word.

### Gap 9 — a citation nobody read

`EXTERNAL_REFERENCE` was also self-standing. A cited theorem was therefore
accepted as a legitimate premise with **no check that its hypotheses hold in the
citing context** — which is where most real citation errors live. A theorem is
not wrong because it was cited; it is misapplied because its conditions were not
met here.

### Gap 10 — a lemma too small to carry the theorem

Nothing compared the set a premise was established over with the set the
conclusion asserts. A lemma proved for `n ≤ 10⁶` supporting a theorem about
every integer recorded a correct edge and raised no flag.

---

## 2 · What changed

### 2.1 The assumption split

`NODE_TYPES` went from eleven to thirteen. `ASSUMPTION` left; three kinds
arrived:

| Type | Self-standing? | Means |
| --- | --- | --- |
| `ASSUMPTION_GRANTED` | yes | the paper is entitled to this — a setting, a convention, a standing hypothesis |
| `ASSUMPTION_LOAD_BEARING` | **no** | the paper owes a proof of this; it is an unrooted chain |
| `ASSUMPTION_UNCLASSIFIED` | **no** | the distinction could not be read |

`ASSUMPTION` is still accepted on input and recorded as `ASSUMPTION_UNCLASSIFIED`,
with the spelling the caller used kept in `typeAsGiven`. The rule the plan sets
is that **where the distinction cannot be read the burden falls on the claim,
not on the reader** — so unclassified is treated exactly as load-bearing. U7-05
asserts the two produce identical findings.

### 2.2 A citation carries its hypotheses

`EXTERNAL_REFERENCE` is no longer self-standing by type. It is self-standing
only when **every** hypothesis it carries is discharged in the citing context.
Discharge is decided by the module, not supplied by the caller — the U4
discipline, kept:

| Kind | What the module checks |
| --- | --- |
| `DISCHARGED_BY_NODE` | the named node is in **this** graph and is itself established or self-standing |
| `DISCHARGED_BY_REVIEWER` | a named person (not a tool), a date, and ≥ 30 characters of stated reasoning |
| `OUTSTANDING` | nothing has met it |

A hypothesis carrying `discharged: true` from the caller is **not consulted**;
U7-13 asserts that asserting it does not discharge it.

A citation with **no hypotheses recorded is also not discharged**
(`HYPOTHESES_NOT_RECORDED`). An empty list is a citation nobody has read, not a
theorem without conditions.

### 2.3 Scope

New module `scope-reading.mjs`. Every node carries a `scope`, declared or read
from its statement, and `scopeSource` says which. The comparison runs over
premise relations and reports:

- `scopeWidening` — the premise was established over a strictly smaller set.
  **Counts against `clean`.**
- `scopeNotEstablished` — one of the two scopes could not be read, so no
  comparison was made. **Does not count against `clean`.**

That asymmetry is deliberate and is stated in the report itself: refusing to
compare is not a finding of over-reach, and flagging every statement the reader
cannot parse would make the audit useless.

---

## 3 · Two defects found in U7's own code, during U7

Both were found by running the new reader against real input rather than only
against its own fixtures. Both are recorded here because the evidence rules
forbid deleting the record of a failure, and because each is a genuine lesson.

### 3.1 A regex branch that could never match

`UNBOUNDED_PHRASE` was one alternation with a leading `\b`. In `$s \in
\mathbb{C}$` the position before `\mathbb` sits between two non-word
characters, so there is no word boundary there and the `\mathbb{...}` branch
**could never fire**. A statement quantified over all of ℂ was read as
unreadable — ℂ being the setting of most of the analysis this layer exists to
examine. Fixed by splitting the alternation into a list of patterns, each
carrying only the anchoring it needs.

Before-fix copy: `u7-acceptance/raw/scope-reading.mjs.before-mathbb-fix`.

### 3.2 A bound on a value read as a bound on a scope

The first reader accepted any finite upper bound appearing anywhere in the
statement. Run against the submitted paper, it read **the Riemann Hypothesis as
`BOUNDED`**, because the statement bounds the real part of a zero to the
critical strip and the reader took `< 1` for a finite index set.

This is a false positive of the worst kind: a bound on the *value* a statement
talks about says nothing about *how many things* it talks about, and left in
place it would have this layer reporting a widening under essentially every
analytic theorem it ever read — which is the same as reporting nothing, but
noisier.

Fixed: a bound counts only if it bounds the **quantified variable**, which is
itself read from the quantifier phrase. Where the quantified variable cannot be
identified, the scope is `NOT_ESTABLISHED`, never `BOUNDED`.

Before-fix copy: `u7-acceptance/raw/scope-reading.mjs.before-variable-fix`.
After the fix, `thm:rh` reads `UNIVERSAL` and no statement in the paper reads
`BOUNDED`.

---

## 4 · Acceptance

### 4.1 The CAP-03 controls

Re-run by `u7-acceptance/run-cap03c.mjs`. `capability-audit/run-cap03b.mjs` and
its recorded output are **untouched**: they are the only record of what PCS
could not do before U7.

| Control | Before U7 | After U7 | Required |
| --- | --- | --- | --- |
| (a) missing dependency | refused, `MISSING_NODE` | identical | unchanged ✓ |
| (b) circular reasoning | cycle detected | identical | unchanged ✓ |
| (c) relabelled assumption | **slipped through** | unrooted chain + derivation break | must now fail ✓ |
| (d) AI proof as author's | refused, `MISATTRIBUTION` | identical | unchanged ✓ |
| (e) finite → infinite | **no flag** | `SCOPE_WIDENING` | must now fail ✓ |
| (f) citation vs dependency | 1 explicit, 1 candidate `UNREVIEWED` | identical | unchanged ✓ |
| (g) granted hypothesis | — | not flagged | must not fire ✓ |
| (h) discharged citation | — | clears | must clear ✓ |
| (i) unchecked citation | accepted silently | `HYPOTHESES_NOT_RECORDED` | gap 9 ✓ |

**One correction to the historical probe's reading.** `run-cap03b.mjs` decided
(e) with `JSON.stringify(L).includes('GENERALIZ')` — a grep for a word. U7's
finding is named `SCOPE_WIDENING`, as the capability plan specifies, so that
grep reads **false even with the widening sitting in the report**. `run-cap03c.mjs`
reads the field and records the old heuristic's answer beside it, so the
difference between "the capability is absent" and "the grep missed it" stays on
the record. A test that looks for a word rather than for the contract will
mis-state a capability in whichever direction the wording happens to fall.

### 4.2 The layers.json rebuild

`NODE_TYPES` changed, so the committed derived artifact was rebuilt from source
and compared, as `067bad93` did.

| | before | after | |
| --- | --- | --- | --- |
| L1 explicit edges | 45 | 45 | **byte-identical** |
| L2 candidate edges | 170 | 170 | **byte-identical** |
| L3 confirmed edges | 0 | 0 | **byte-identical** |
| keys lost | — | none | |
| keys added | — | `scope`, `scopeNote` | additive only |

Nothing was lost. `buildLayers` does not read `NODE_TYPES`, and the comparison
confirms that rather than assuming it.

The source was re-downloaded from arXiv for this rebuild (the earlier working
copy was in a scratchpad that has since been cleared). The derived artifact
still withholds the text; `redistributionByPcs: NOT_AUTHORIZED` is unchanged and
no paper text has entered the repository.

### 4.3 What the scope reader actually found on the submitted paper

This is the number that matters, and it is not flattering:

| | |
| --- | --- |
| statements whose scope was read | 80 |
| `UNIVERSAL` | 7 |
| `SINGLE_POINT` | 6 |
| `NOT_ESTABLISHED` | **67** |
| L1 edges compared | 1 of 45 |
| L1 edges **not** compared | **44 of 45** |
| widenings found | 1 |

**The reader could not read the scope of 67 of 80 statements, and did not
compare 44 of 45 dependencies.** The capability is real — U7-15 through U7-25
show it works on statements it can parse — and on this paper it is close to
silent. Any report that quotes "one widening found" without this table beside it
is misrepresenting the result.

The single widening is `thm:rh ← prop:zero-free-auxiliary-twist`, an
existential premise under a universal conclusion. **This is not a finding that
the paper is wrong.** `thm:rh` has five L1 premises; four of them were not read
at all, so the universality may be carried by any of them. An existential
premise standing beside others is routinely legitimate. The module says this in
the finding's own `detail` text, so it cannot be quoted out of context.

### 4.4 Tests

| Suite | Result |
| --- | --- |
| `load-bearing.test.mjs` (U7-01 … U7-25) | 25 / 25 |
| Full MVL suite | see `u7-acceptance/raw/mvl-regression.out` |
| `registry-and-graph.test.mjs` | 16 / 16 |

One existing test changed: `the eleven node types …` is now `the thirteen node
types …`, asserting 13, asserting `ASSUMPTION` is gone, and asserting the three
new kinds are present. Its substance — unknown types refused, relation checks —
is unchanged. **No assertion was relaxed to obtain a pass.**

One existing fixture changed: `A1` in `sampleGraph()` went from `ASSUMPTION` to
`ASSUMPTION_GRANTED`. "χ is a primitive Dirichlet character" is the setting the
statement is made in, not a gap, so `GRANTED` is the correct reading; left as a
bare `ASSUMPTION` it would have been recorded as unclassified and treated as
load-bearing, which for that node would be wrong. Before/after for that graph:

```
ASSUMPTION         nodes 4 edges 3 | unrooted ["A1"] | breaks 1 | clean false
ASSUMPTION_GRANTED nodes 4 edges 3 | unrooted []     | breaks 0 | clean false
```

(`clean` is false in both because `T1` is `NOT_RUN`, which is the pre-U7
behaviour and unrelated.) The classification was made by reading the statement
and is recorded in a comment beside it so a reader can disagree with it.

---

## 5 · Declared limitations

1. **The scope reader does not understand mathematical English.** It reads
   quantifier phrasing and bound notation. On the submitted paper it read 13 of
   80 statements and refused the rest. This is a weak reader with a loud
   failure mode, not a strong one.
2. A `SCOPE_WIDENING` finding is **a flag for a human reader**, not a finding
   that a derivation is invalid.
3. An empty `scopeWidening` list is **not** an all-clear while
   `scopeNotEstablished` is non-empty. Both numbers must be reported together.
4. `ASSUMPTION_GRANTED` is a classification **a human makes**. PCS does not
   decide what a paper is entitled to assume; it records the decision and makes
   the unclassified case cost something.
5. `DISCHARGED_BY_REVIEWER` checks that a named person, a date and stated
   reasoning are present. It cannot check that the reasoning is correct.
6. `DISCHARGED_BY_NODE` checks the discharging node's recorded status. If that
   status is wrong, the discharge inherits the error.
7. A clean audit still means **the bookkeeping of the argument is consistent**.
   It does not mean the proof is correct. U7 widens what the bookkeeping covers;
   it does not change what a clean result means.
