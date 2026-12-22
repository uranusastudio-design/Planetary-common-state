/-
  U8 negative control · a theorem closed by `sorry`.

  This file is NOT imported by `PcsVerify.lean`, so it is not part of the
  library and nothing in the audit treats it as a result. It exists to be
  compiled on purpose and to demonstrate the one thing about Lean that is
  easiest to misreport: a file containing `sorry` COMPILES. It emits a warning
  and exits zero. Anyone reading "the Lean build succeeded" as "the theorems
  are proved" is reading this case wrong.
-/
import Mathlib.Data.Matrix.Basic

namespace PcsVerifyControl

/-- Deliberately unproved. The kernel accepts the declaration via `sorryAx`. -/
theorem definitely_not_proved (n : Nat) : n + 0 = n := by
  sorry

end PcsVerifyControl

#print axioms PcsVerifyControl.definitely_not_proved
