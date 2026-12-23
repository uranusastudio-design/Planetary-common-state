/-
  What each theorem of the library `Cap04` rests on.

      lake env lean controls/Audit.lean

  Not imported by the library. Only `propext`, `Quot.sound` and
  `Classical.choice` may appear. That the library declares no axiom of its own
  is checked from its source by `lean-integration.test.mjs`, without Lean.
-/
import Cap04

#print axioms Cap04.ClassA.sum_of_evens_is_even
#print axioms Cap04.ClassB.up_to_the_illegal_step
#print axioms Cap04.ClassB.the_hypothesis_makes_the_divisor_zero
#print axioms Cap04.ClassC.witness_at_40
#print axioms Cap04.ClassC.f40_is_composite
#print axioms Cap04.ClassC.not_all_prime
-- The false claim is gone from the library: this name must not resolve.
/-- error: Unknown constant `Cap04.ClassB.two_eq_one_if_claimed` -/
#guard_msgs in #print axioms Cap04.ClassB.two_eq_one_if_claimed
