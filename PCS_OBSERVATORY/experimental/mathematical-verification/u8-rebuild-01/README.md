# U8 · independent rebuild of the Mathlib project

Run 2026-12-23 (Asia/Taipei) from commit `e05554c0`, on the machine that built it.

| File | What it shows |
| --- | --- |
| `rebuild.py`, `raw/rebuild.out` | `PcsVerify` built from an empty directory: five theorems, standard axioms only; `sorry` named by the audit; the false statement rejected; `leanchecker` exit 0 |
| `fresh-toolchain.py`, `raw/fresh-toolchain.out` | Lean 4.35.0 downloaded again: 17,901 files, 0 different from the installation used before; `cap04` built with it |
| `raw/leanchecker-control.out` | `leanchecker` fails for a module that does not exist, so its silence on success is not blindness to the module name. It is not a test that it catches a bad proof |

Not shown: Mathlib was not compiled here, only fetched. No other machine or person
was involved. That a Lean statement *is* a paper's theorem is U8 step 4, which is
**NOT_COMPLETE** and needs a named human reviewer.

The original U8 build record in `../u8-acceptance/` is unchanged.
