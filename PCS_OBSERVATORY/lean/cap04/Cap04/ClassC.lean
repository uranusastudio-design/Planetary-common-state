/-
  CAP-04 class C — numerics hold a long way, the general claim is false.

  Prose form: "For every integer n >= 0, n^2 + n + 41 is prime. Verified for
  n = 0, 1, ..., 39."

  At n = 40, n^2 + n + 41 = 1681 = 41 * 41.

  The formal column refutes the universal claim by exhibiting the witness and
  having the kernel check the arithmetic. `decide` evaluates to a closed
  Boolean, so this is the kernel computing, not a tactic asserting.

  `Nat.Prime` lives in mathlib, so "has a divisor other than 1 and itself" is
  spelled out instead.
-/
namespace Cap04.ClassC

def f (n : Nat) : Nat := n * n + n + 41

/-- The witness, checked by the kernel. -/
theorem witness_at_40 : f 40 = 41 * 41 := by decide

/-- 41 divides f 40, and 41 is neither 1 nor f 40, so f 40 is not prime. -/
theorem f40_is_composite : 41 ∣ f 40 ∧ 41 ≠ 1 ∧ 41 ≠ f 40 := by
  refine ⟨⟨41, by decide⟩, by decide, by decide⟩

/-- Therefore the universal claim is false. -/
theorem not_all_prime :
    ¬ (∀ n : Nat, ∀ d : Nat, d ∣ f n → d = 1 ∨ d = f n) := by
  intro h
  rcases h 40 41 ⟨41, by decide⟩ with h1 | h2
  · exact absurd h1 (by decide)
  · exact absurd h2 (by decide)

end Cap04.ClassC
