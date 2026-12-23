/-
  CAP-04 class B — an argument with a hidden illegal division.

  Prose form: "For all reals a, b with a = b, we have 2 = 1. From a = b,
  a^2 = ab, so a^2 - b^2 = ab - b^2, hence (a+b)(a-b) = b(a-b). Dividing by
  a - b gives a + b = b, and with a = b this is 2b = b, so 2 = 1."

  The gap is the division by a - b, which is zero under the hypothesis a = b.

  What the formal column shows that the prose column cannot: the conclusion is
  simply NOT PROVABLE, and the step the prose glides over has to be written
  down here - and once written down it cannot be taken.

  The false conclusion is not in this library, in any form. Until 2026-12-24 it
  was recorded here as an axiom that no theorem used. Anyone importing the
  library could have used it, and from `2 = 1` everything follows. It is now in
  `controls/ClaimedAxiom.lean`, which nothing imports.
-/
namespace Cap04.ClassB

/-- The legal part of the argument, which does go through: from `a = b`,
    `(a+b)*(a-b) = b*(a-b)`. Division is not applied. -/
theorem up_to_the_illegal_step (a b : Nat) (h : a = b) :
    (a + b) * (a - b) = b * (a - b) := by
  subst h
  simp [Nat.sub_self]

/-- The illegal step, stated honestly: cancelling `(a - b)` requires
    `a - b ≠ 0`, and the hypothesis `a = b` gives exactly `a - b = 0`. -/
theorem the_hypothesis_makes_the_divisor_zero (a b : Nat) (h : a = b) :
    a - b = 0 := by
  subst h
  exact Nat.sub_self a

end Cap04.ClassB
