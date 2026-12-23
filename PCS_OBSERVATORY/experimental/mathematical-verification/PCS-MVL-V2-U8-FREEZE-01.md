# PCS-MVL V2 · U8 freeze record

> **Record of 2026-12-22.** Statuses and counts are those of that day. What is true now: `PCS-MVL-CURRENT-STATUS.md`.

**Status:** IMPLEMENTATION_FROZEN
**Date:** 2026-12-22 (Asia/Taipei)
**Acceptance:** `PCS-MVL-V2-U8-ACCEPTANCE-01.md`
**Values are computed and UNVALIDATED.**

---

## 1 · What is frozen

| File | What is frozen in it |
| --- | --- |
| `PCS_OBSERVATORY/lean/lean-toolchain` | `leanprover/lean4:v4.35.0`, read off the pinned mathlib revision |
| `PCS_OBSERVATORY/lean/lakefile.toml` | the package, the `mathlib` requirement at `v4.35.0`, the `PcsVerify` library |
| `PCS_OBSERVATORY/lean/PcsVerify.lean` | the library root and the rule stated in it: a file nothing imports is not compiled and must not be reported as checked |
| `PCS_OBSERVATORY/lean/lake-manifest.json` | every dependency revision, and the package name `PcsVerify` |
| `PCS_OBSERVATORY/lean/controls/` | both negative controls, and their position outside the library |
| `u8-acceptance/run-lean-report.mjs` | the six-layer separation and the per-theorem reporting |
| `lean-integration.test.mjs` | all 13 cases |
| `u8-acceptance/` | the run directory, raw outputs and `SHA256SUMS` |
| `proof-check.mjs` | the corrected `BACKEND.LEAN.cannotDo` claims (see §3) |

`.lake/` is gitignored: 7.2 GB regenerable from the two committed files that pin
it.

---

## 2 · Invariants that may not be weakened

1. **A sorry blocks `THEOREM_KERNEL_CHECKED`, even when the caller asserts it.**
2. **`sorryAx` is not ambient.** The standard is exactly `propext`,
   `Classical.choice`, `Quot.sound`.
3. **`paperCorrespondence` stays `NOT_ASSESSED`.** No code path sets it.
4. **There is no `verified` field** on the Lean report, and none may be added.
5. **`COMPILED` does not imply `THEOREM_KERNEL_CHECKED`.** A file of
   definitions compiles.
6. **A theorem is reported as kernel-checked only if its axioms were printed.**
   Present in the source is not the same as accepted by the kernel.
7. **Layers 5 and 6 stay `NOT_ESTABLISHED` in the artifact**, and the sentence
   disclaiming any Millennium Prize connection stays in it.
8. **The sorry scan strips comments before scanning** and also reads the build
   log, and it covers `sorry`, `admit`, `sorryAx` and `native_decide`.
9. **The superseded claim "Lean is not present in this environment" must not
   return.** `modules.test.mjs` asserts its absence.
10. **The toolchain pin and the manifest's mathlib `inputRev` must agree.**
11. **The controls stay outside the library root.**

Mutations m01–m13 in `u8-acceptance/run-mutations-u8.sh` reinstate these one at
a time. 13 / 13 caught.

---

## 3 · The one frozen line U8 corrected

`BACKEND.LEAN.cannotDo` said Lean "is not present in this environment". That was
true when written and became false when Lean 4.35.0 and mathlib were installed
for this work. A module reporting kernel-checked theorems while also saying Lean
cannot be installed is incoherent, so the claim was split into the two it was
conflating: installed in development, **not** in the deployed Worker, so a Lean
result never comes from a live request; and a reader without the toolchain
cannot re-run it.

`modules.test.mjs` was updated and **not relaxed** — it now asserts four
properties where it asserted one, plus the absence of the old false claim.
Before-fix copy and diff are in `u8-acceptance/raw/`.

`checkWithLean()` with no toolchain still returns `BACKEND_NOT_AVAILABLE`,
unchanged. It reports on what it was given, which is all it can know.

---

## 4 · What U8 does not establish

- **No Lean result here says anything about a submitted paper.** Step 4 of the
  capability plan — a lemma from a submitted claim, with a reviewer certifying
  the correspondence — is NOT DONE.
- The five theorems are PCS's own and are not hard. Proving them is not
  evidence that this layer can formalize anything hard.
- `lake exe cache get` fetches oleans compiled elsewhere. Trusting them is
  trusting that service.
- Formal-proof code existing is not a formal proof completed. A kernel-checked
  Lean theorem is not an independent human expert review. A Lean pass is not a
  solved Millennium Prize problem.
