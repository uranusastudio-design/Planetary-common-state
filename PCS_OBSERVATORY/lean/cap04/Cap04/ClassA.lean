/-
  CAP-04 class A — a correct short argument.

  Prose form: "The sum of two even integers is even. Let a = 2m and b = 2n.
  Then a + b = 2(m+n), which is even."

  Stated here as a Lean proposition and proved. This is what a CORRECT class
  looks like through the formal column: it compiles and the kernel accepts it.

  `ring` was tried first and is mathlib-only; `omega` is core.
-/
namespace Cap04.ClassA

def IsEven (n : Nat) : Prop := ∃ k, n = 2 * k

theorem sum_of_evens_is_even (a b : Nat) (ha : IsEven a) (hb : IsEven b) :
    IsEven (a + b) := by
  obtain ⟨m, hm⟩ := ha
  obtain ⟨n, hn⟩ := hb
  exact ⟨m + n, by subst hm; subst hn; omega⟩

end Cap04.ClassA
