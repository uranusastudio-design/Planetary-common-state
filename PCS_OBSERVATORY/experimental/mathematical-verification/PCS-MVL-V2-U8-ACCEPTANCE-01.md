# PCS-MVL V2 · U8 — Lean formalization, actually run

> **Record of 2026-12-22.** Statuses and counts are those of that day. What is true now: `PCS-MVL-CURRENT-STATUS.md`.

**Status:** IMPLEMENTED — the Lean backend is no longer `BACKEND_NOT_AVAILABLE`
**Date:** 2026-12-22 (Asia/Taipei)
**Values are computed and UNVALIDATED.** No independent human expert review.

---

## 1 · What U8 establishes, and the five things it does not

The master directive requires six layers be kept apart and forbids promoting a
pass at one into a pass at the next. Here is where this run actually sits:

| Layer | | Status |
| --- | --- | --- |
| 1 | Lean environment available | **YES** — Lean 4.35.0, arm64-apple-darwin24.6.0, commit `eb6cafb7` |
| 2 | Code compiles | **YES** — `lake build` exit 0, 1289 modules |
| 3 | Formal proposition passes the kernel | **YES, for five named theorems** |
| 4 | Axioms within the stated standard | **YES** — exactly `propext`, `Classical.choice`, `Quot.sound`; nothing else |
| 5 | Formal statement means the research statement | **NOT_ESTABLISHED** |
| 6 | The research problem is settled | **NOT_ESTABLISHED** |

**Layers 5 and 6 are not partially done. They are not done.** The five theorems
are the qubit Pauli identities. They say that in mathlib's complex 2×2
matrices, `X² = 1`, `Z² = 1`, `ZX = −XZ`, `Y = iXZ` and `XY = iZ`. They are
true, the kernel says so, and they are **not** a claim about any submitted
paper and have **nothing whatsoever** to do with any Millennium Prize problem.
That sentence is also written into `u8-acceptance/lean-report.json` so a reader
of the JSON alone cannot mistake it.

---

## 2 · What was wrong with the committed project

§0.5 of the capability plan recorded that the committed Lean project could not
build even with Lean present. Running it confirmed that, and found **four**
distinct reasons, not one:

| Missing | Consequence |
| --- | --- |
| `lean-toolchain` | nothing pinned the compiler, so no version was selected |
| `lakefile.toml` | Lake had no package or library to build at all |
| library root `PcsVerify.lean` | `lake build` failed with "no such file or directory" on that exact path, before reading a line of mathematics |
| manifest named `LeanSmoke` | the committed `lake-manifest.json` was a leftover from a smoke-test project, not `PcsVerify`'s |

So the committed artifact was a manifest pinning a mathlib revision that
nothing could use, next to a theorem file nothing would compile. The pins
themselves were good: the toolchain was read off the pinned mathlib revision
(`56a00585…` → `leanprover/lean4:v4.35.0`) rather than guessed, and
`lake update -R` left every dependency revision untouched — the **only** change
to `lake-manifest.json` is the one-line package name.

A file sitting in `PcsVerify/` that nothing imports is not compiled, not
kernel-checked, and must not be reported as either. That is now stated in the
library root itself.

---

## 3 · The five theorems

```
PcsVerify.X_mul_X                 depends on axioms: [propext, Classical.choice, Quot.sound]
PcsVerify.Z_mul_Z                 depends on axioms: [propext, Classical.choice, Quot.sound]
PcsVerify.Z_mul_X_eq_neg_X_mul_Z  depends on axioms: [propext, Classical.choice, Quot.sound]
PcsVerify.Y_eq_I_smul_X_mul_Z     depends on axioms: [propext, Classical.choice, Quot.sound]
PcsVerify.X_mul_Y_eq_I_smul_Z     depends on axioms: [propext, Classical.choice, Quot.sound]
```

Each is reported **separately** through the frozen `interpretLeanReport`, which
returned `COMPILED + THEOREM_KERNEL_CHECKED`, `extraAxioms: []` and
`paperCorrespondence: NOT_ASSESSED` for all five. That function has no
`verified` field and refuses to grow one:

> There is no single "verified" field. A caller that wants one must choose
> which of these outcomes it means and say so.

`proof-check.mjs` was **imported, not modified**, for this (see §5 for the one
line that did change and why).

These same five relations are also checked by the exact Gaussian-integer engine
in `pcs-mpli-algebra.js`. Checking them here is a second witness with a
different trust identity. **The two are compared, not merged** — agreement
between two independent checkers is evidence, and averaging them into one
"verified" would destroy exactly the information that makes it evidence.

---

## 4 · The controls that must fail, and did

A positive result is worth nothing without them.

### Control 1 — a theorem closed by `sorry`

```
controls/SorryControl.lean:16:8: warning: declaration uses `sorry`
'PcsVerifyControl.definitely_not_proved' depends on axioms: [sorryAx]
exit=0
```

**Exit zero.** This is the single most misreportable fact about Lean: a file
containing `sorry` compiles, warns, and succeeds. Anyone reading "the Lean
build succeeded" as "the theorems are proved" is reading this case wrong, and
`interpretLeanReport` is built so they cannot: given `theoremChecked: true`
**and** a sorry, it returns `COMPILED + PROOF_INCOMPLETE + EXTRA_AXIOMS` and
withholds `THEOREM_KERNEL_CHECKED` — the caller's claim is overruled (U8-07).

### Control 2 — a false statement

```
controls/FalseControl.lean:14:2: error: Tactic `rfl` failed: The left-hand side
  1
is not definitionally equal to the right-hand side
  2
exit=1
```

The build fails. If this ever passes, the kernel is not being consulted and
every other result in this directory is worthless. U8-08 asserts it.

Both controls live in `lean/controls/`, **outside the library**, and nothing
imports them. A file with `sorry` inside `PcsVerify/` would be compiled into
the library; U8-13 asserts the root cannot reach them.

### The sorry scan reads code, not comments

`PauliB0.lean`'s own header discusses what a `sorry` would mean. A scan that
counted that would report a complete proof as incomplete, so block and line
comments are stripped before the scan. `native_decide` is scanned for too: it
discharges a goal by trusting a compiled evaluator rather than the kernel, which
is a different trust basis and should not pass silently.

---

## 5 · One frozen line corrected, and why

`BACKEND.LEAN.cannotDo` contained:

> Be installed here. Lean with mathlib is a multi-gigabyte toolchain and is not
> present in this environment.

That was true when written and became **false** during this work. A module that
reports kernel-checked theorems while also stating that Lean cannot be
installed is not being cautious — it is being incoherent, and a reader cannot
tell which half to believe. §2.2 forbids misreporting in both directions.

The caution the line carried is real, so it was kept, split into the two claims
it was conflating:

- Lean **is** installed in the development environment where this layer is
  built and tested; it is **NOT** present in the deployed Worker, which has no
  filesystem to put it on. A Lean result therefore comes from a developer
  machine and a recorded build log, **never from a live request**.
- A reader without the toolchain **cannot** re-run it. Reproducing a Lean
  result means installing the pinned toolchain and mathlib revision and
  building; reading the recorded log is taking this laboratory's word for it.

`modules.test.mjs` asserted the old wording. The assertion was **not relaxed** —
it now requires strictly more: that both claims are present, that the result
never comes from a live request, that reproduction needs the toolchain, and
that the superseded false claim does not come back.

Before-fix copy: `u8-acceptance/raw/proof-check.mjs.before-availability-fix`.
Diff: `u8-acceptance/raw/proof-check-availability.diff`.

`checkWithLean()` with no toolchain still returns `BACKEND_NOT_AVAILABLE`,
unchanged (U8-10). That is correct and was always correct: the function reports
on what it was **given**, which is the only thing it can know. Installing Lean
on this machine does not hand a toolchain to a caller that passed none.

---

## 6 · What is still not done in U8

The capability plan's step 4 — **a Lean statement of one small lemma from a
submitted claim, with a reviewer check that the Lean theorem is the paper's
theorem** — is **NOT DONE**.

This is the honest gap and it should not be glossed. Everything above is layers
1–4 on theorems that PCS wrote for itself. Step 4 is the first point at which
Lean touches a submitted claim, and it is the step that requires a human to
certify layer 5. Nothing in this run produces a layer-5 result, and no amount of
further building will: that correspondence is a human judgement, and it is the
usual place a formalisation goes wrong.

Committing a `lakefile.toml` improved nothing about capability, and §1's note
that it must not be reported as if it had is honoured here. Installing Lean and
checking five self-authored identities improves capability by exactly one thing:
**the backend now exists**. What it has been pointed at is not a paper.

---

## 7 · Reproduction

```
cd PCS_OBSERVATORY/lean
lake exe cache get      # ~7.2 GB, downloads the prebuilt mathlib oleans
lake build              # PauliB0 compiled in 31 s here, after the cache
```

`.lake/` is gitignored: 7.2 GB regenerable from the two committed files that
pin it. `lake exe cache get` reported "No files to download / Already
decompressed 9031 file(s)" on the run recorded here, because an earlier attempt
had already fetched them; a clean machine downloads them.

The first toolchain download **failed** on a stalled transfer (under 10 bytes/sec
for 30 s) and succeeded on the second attempt. Recorded because a reader hitting
the same stall should retry rather than conclude the pin is wrong.

---

## 8 · Declared limitations

1. **Layers 5 and 6 are NOT_ESTABLISHED.** No Lean result here says anything
   about a submitted paper.
2. The five theorems are PCS's own, about 2×2 complex matrices. They are not
   hard, and proving them is not evidence that this layer can formalize
   anything hard.
3. A Lean result comes from a recorded build on a developer machine. The
   deployed Worker has no Lean and never will.
4. A reader without the toolchain is taking this laboratory's word for the log.
5. `lake exe cache get` fetches **prebuilt** oleans from a Lean community
   server. Those were compiled elsewhere. Trusting them is trusting that
   service; building mathlib from source locally would not, and takes hours.
6. The sorry scan is a text scan over stripped source plus a build-log check.
   A tactic that introduces `sorryAx` by a route neither sees would be missed —
   which is why the axiom list is read per theorem, since `sorryAx` shows up
   there regardless.
7. Formal-proof code existing is not a formal proof completed, and a
   kernel-checked Lean theorem is not an independent human expert review.
