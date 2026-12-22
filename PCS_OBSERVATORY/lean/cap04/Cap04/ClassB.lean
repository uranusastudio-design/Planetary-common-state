/-
  CAP-04 class B — an argument with a hidden illegal division.

  Prose form: "For all reals a, b with a = b, we have 2 = 1. From a = b,
  a^2 = ab, so a^2 - b^2 = ab - b^2, hence (a+b)(a-b) = b(a-b). Dividing by
  a - b gives a + b = b, and with a = b this is 2b = b, so 2 = 1."

  The gap is the division by a - b, which is zero under the hypothesis a = b.

  What the formal column shows that the prose column cannot: the conclusion is
  simply NOT PROVABLE, and the step the prose glides over has to be written
  down here - and once written down it cannot be taken.

  The false conclusion is recorded as an AXIOM, never as a theorem, so nothing
  in this file claims to have proved it. `#print axioms` on anything depending
  on it would name it; the audit shows no theorem does.
-/
namespace Cap04.ClassB

/-- The claim class B's proof reaches. It is false; it is stated so the
    dependency audit has something to name, and it is NOT proved here. -/
axiom two_eq_one_if_claimed : (2 : Nat) = 1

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
