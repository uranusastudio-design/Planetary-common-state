# CAP-04 · the three control classes as Lean theorems

Core Lean 4 only. **No mathlib**, deliberately: the three classes need none of
it, and a mathlib dependency here would cost ~7 GB and tie this evidence to a
cache that has had to be deleted twice to keep the disk alive.

This is the FORMAL KERNEL VERIFICATION column of
`experimental/mathematical-verification/final-delivery/cap04-three-forms.json`.
It is a third **input form**, not a third opinion on the same input: each class
had to be re-stated by hand as a Lean proposition. What that hand-statement
costs is exactly what separates this column from the PROSE REVIEW column.

No reviewer has certified that these propositions are the prose arguments. That
is U8 step 4, which is `NOT_COMPLETE`. Layer 5 stays `NOT_ESTABLISHED`.

Build: `lake build` (under 5 s, ~192 KB). Toolchain pinned in `lean-toolchain`.

## Controls, outside the library

`controls/` is imported by nothing.

| Run | Must show |
| --- | --- |
| `lake env lean controls/Audit.lean` | six theorems, resting on `propext` and `Quot.sound` or on nothing |
| `lake env lean controls/ClaimedAxiom.lean` | it compiles, and the audit names `two_eq_one_if_claimed` |

The false claim of class B used to be an axiom inside `Cap04/ClassB.lean`. No
theorem used it, but anyone importing the library could have. It was moved out on
2026-12-24 (CROSS-08); the theorems did not change. The build record in
`final-delivery/raw/cap04-lean.out` is of the version before that.
