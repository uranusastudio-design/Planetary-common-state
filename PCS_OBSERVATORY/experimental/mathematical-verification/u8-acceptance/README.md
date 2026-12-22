# U8 acceptance run · 2026-12-22 (Asia/Taipei)

Lean formalization, actually run. Full write-up:
`../PCS-MVL-V2-U8-ACCEPTANCE-01.md`. Freeze: `../PCS-MVL-V2-U8-FREEZE-01.md`.

**Values are computed and UNVALIDATED.** No independent human expert review.

| File | What it is |
| --- | --- |
| `run-lean-report.mjs` | feeds a real build through the frozen `interpretLeanReport`, one theorem at a time |
| `lean-report.json` | its output, with the six-layer separation written into the artifact |
| `run-mutations-u8.sh` | 13 mutations, each an overstatement of a Lean result |
| `raw/lake-build.out` | `lake build` — **exit 0**, 1289 modules, all five theorems' axioms printed |
| `raw/lean-report.out` | the console summary of the report run |
| `raw/lean-controls.out` | the two negative controls: `sorry` → **exit 0** with `sorryAx`; a false statement → **exit 1** |
| `raw/mvl-regression.out` | **439 / 439**, 75.9 s, load 2.49 before and 2.44 after |
| `raw/mutation-u8.out` | **13 / 13 caught** |
| `raw/proof-check.mjs.before-availability-fix` | before the one frozen line U8 corrected |
| `raw/proof-check-availability.diff` | that correction as a diff |
| `SHA256SUMS` | hashes of everything above |

## The number that matters

| Layer | Status |
| --- | --- |
| 1 environment available | **YES** — Lean 4.35.0, commit `eb6cafb7` |
| 2 compiles | **YES** — exit 0 |
| 3 kernel-checked | **YES, five named theorems** |
| 4 axioms within standard | **YES** — exactly the three ambient ones |
| 5 formal statement = research statement | **NOT_ESTABLISHED** |
| 6 research problem settled | **NOT_ESTABLISHED** |

The five theorems are the qubit Pauli identities, written by this laboratory.
They say nothing about any submitted paper and nothing whatsoever about any
Millennium Prize problem. That sentence is inside `lean-report.json` too, so a
reader of the JSON alone cannot mistake it.

## What the controls demonstrate

A file containing `sorry` **compiles, warns, and exits zero**. It is the single
most misreportable fact about Lean, and it is why "the Lean build succeeded" is
not a statement about whether anything is proved. `interpretLeanReport` overrules
a caller that claims `theoremChecked: true` alongside a sorry (U8-07).

A false statement fails the build. If that ever stops being true, nothing else
here means anything (U8-08).

Both controls are in `../../lean/controls/`, **outside the library root**, and
nothing imports them — a `sorry` inside `PcsVerify/` would be compiled into the
library (U8-13).

## Not done in U8

Step 4 of the capability plan — a Lean statement of one small lemma from a
**submitted** claim, with a reviewer certifying that the Lean theorem is the
paper's theorem — is **NOT DONE**. Everything here is layers 1–4 on theorems
PCS wrote for itself. Step 4 is the first point at which Lean touches a
submitted claim, and no amount of further building produces it: layer 5 is a
human judgement.
