/-
  U8 negative control · a false statement.

  Also not imported by the library. The build MUST fail on this file. If a
  configuration ever lets it through, the kernel is not being consulted and
  every other result in this directory is worthless.
-/
import Mathlib.Data.Matrix.Basic

namespace PcsVerifyControl

/-- False. `1 = 2` is not provable and `rfl` cannot close it. -/
theorem one_eq_two : (1 : Nat) = 2 := by
  rfl

end PcsVerifyControl
