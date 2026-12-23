# PCS-MVL V2 · U7 freeze record

> **Record of 2026-12-22.** Statuses and counts are those of that day. What is true now: `PCS-MVL-CURRENT-STATUS.md`.

**Status:** IMPLEMENTATION_FROZEN
**Date:** 2026-12-22 (Asia/Taipei)
**Acceptance:** `PCS-MVL-V2-U7-ACCEPTANCE-01.md`
**Values are computed and UNVALIDATED.**

---

## 1 · What is frozen

| File | What is frozen in it |
| --- | --- |
| `scope-reading.mjs` | the whole module: `SCOPE_KIND`, `SCOPE_SUPPORT`, `readScope`, `scopeSupports`, `scopeAudit` |
| `dependency-graph.mjs` | `NODE_TYPES` (13), `DEPRECATED_NODE_TYPES`, `SELF_STANDING` (3), `HYPOTHESIS_DISCHARGE`, `hypothesisStatus`, `externalReferenceIsDischarged`, `premiseIsSelfStanding`, `hypothesesUnchecked`, `scopeWidening`, `scopeNotEstablished`, and the `clean` composition |
| `build-dependency-layers.mjs` | the `scope` and `scopeNote` keys and the L1-only edge selection that feeds them |
| `load-bearing.test.mjs` | all 25 cases |
| `u7-acceptance/` | the run directory, its raw outputs and `SHA256SUMS` |

`dependency-graph.mjs` and `build-dependency-layers.mjs` remain shared files.
Changes for other work must leave the behaviour above intact.

---

## 2 · Invariants that may not be weakened

1. **Only `ASSUMPTION_GRANTED` is self-standing among the three assumption
   kinds.** Adding `ASSUMPTION_UNCLASSIFIED` or `ASSUMPTION_LOAD_BEARING` to
   `SELF_STANDING` restores gap 8 exactly.
2. **`ASSUMPTION` maps to `ASSUMPTION_UNCLASSIFIED`, never to
   `ASSUMPTION_GRANTED`.** Mapping it to granted would make every pre-U7 graph
   silently self-standing again — the gap, restored by a migration.
3. **Unclassified is treated exactly as load-bearing.** The burden falls on the
   claim, not on the reader.
4. **`EXTERNAL_REFERENCE` is not self-standing by type.** It is self-standing
   only when every hypothesis it carries is discharged.
5. **A citation with no hypotheses recorded is not discharged.** An empty list
   is a citation nobody read.
6. **The caller does not supply a discharge verdict.** `hypothesisStatus`
   decides; a `discharged: true` field is not read.
7. **A tool is not a reviewer**, and a reviewer discharge needs a name, a date
   and stated reasoning.
8. **A bound counts only if it bounds the quantified variable.** This is what
   keeps the Riemann Hypothesis from reading as `BOUNDED`; removing it makes the
   layer report a widening under nearly every analytic theorem.
9. **`NOT_ESTABLISHED` is never promoted to `UNIVERSAL`.** An unread scope must
   not be treated as an unbounded one.
10. **`scopeWidening` counts against `clean`; `scopeNotEstablished` does not.**
    Refusing to compare is not a finding of over-reach.
11. **`scopeNotEstablished` is always reported beside `scopeWidening`.** An
    empty widening list is not an all-clear on its own.
12. **The scope audit in `buildLayers` runs over L1 only.** A candidate edge is
    a reference the tool guessed at; a widening claimed on a guessed dependency
    is two guesses stacked.

Mutations m01–m16 in `u7-acceptance/run-mutations-u7.sh` reinstate these one at
a time.

---

## 3 · Declared limitations, carried forward

The seven limitations in §5 of the acceptance document are part of this freeze,
in particular:

- The scope reader **read 13 of 80 statements** on the submitted paper and
  refused 67. It is a weak reader with a loud failure mode. Any report of what
  U7 found must carry that number.
- A `SCOPE_WIDENING` finding is a flag for a human, not a verdict on a
  derivation.
- `ASSUMPTION_GRANTED` is a human's classification. PCS records it; PCS does
  not decide what a paper may assume.

---

## 4 · What U7 does not establish

U7 does not verify any proof. It widens what the bookkeeping covers — from
"are the arrows consistent?" to "are the things the arrows point at big enough,
granted, and applicable here?". A clean audit after U7 still means the recorded
graph is internally consistent, and nothing more.

U7 is not a formal proof of anything, has had no independent human expert
review, and its test pass rate is a test pass rate — not a percentage of
mathematical verification capability.

---

## 5 · Known open item carried out of U7

`PCS-MVL-REGRESSION-TEST-TIMING-DEPENDENCY-03.md` records two further
load-dependent regression tests found during this work
(`proof-local.test.mjs` N08 and `shared-contract.test.mjs` "each relation head
is decided by its own semantics"). They are **not repaired**, both runs are
recorded with their load averages, and no assertion was relaxed. The decision
on how to repair them is left explicit rather than inherited.
