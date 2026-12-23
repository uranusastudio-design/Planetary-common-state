/-
  CAP-04 class B · negative control: a false claim taken as an axiom.

      lake env lean controls/ClaimedAxiom.lean

  Not imported by `Cap04.lean`, so not part of the library. It compiles, and
  that is the point: Lean accepts whatever it is told to assume. What gives it
  away is the audit below, which must name `two_eq_one_if_claimed`.
-/
import Cap04.ClassB

namespace Cap04Control

/-- The claim class B's argument reaches. False, and assumed, not proved. -/
axiom two_eq_one_if_claimed : (2 : Nat) = 1

/-- What an assumed falsehood buys: another one, with no complaint. -/
theorem three_eq_two : (3 : Nat) = 2 := congrArg Nat.succ two_eq_one_if_claimed

end Cap04Control

#print axioms Cap04Control.three_eq_two
