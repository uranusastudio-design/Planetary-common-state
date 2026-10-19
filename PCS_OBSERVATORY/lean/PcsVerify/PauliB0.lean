/-
  PCS · MPLI B0 — the qubit Pauli identities, formalized.

  These are the five relations the exact Gaussian-integer engine in
  pcs-mpli-algebra.js already checks. Checking them again here is not
  redundancy: it is a second, independent witness with a different trust
  identity, and the two are compared without merging.

  Conventions, stated rather than assumed, and matching B0_CONVENTIONS:
    H = C^2, standard basis
    X = !![0, 1; 1, 0]      Z = !![1, 0; 0, -1]
    Y = !![0, -I; I, 0]     and the standard convention Y = i X Z

  A successful compilation of this file does NOT establish that these
  theorems represent any particular claim a user typed. That correspondence
  is a separate record.
-/
-- Narrow imports on purpose. `import Mathlib` pulls the whole library and
-- took over seventeen minutes here without finishing; these four are what
-- the five theorems actually need, and a reader can see exactly what the
-- proofs are allowed to lean on.
import Mathlib.Data.Complex.Basic
import Mathlib.Data.Matrix.Basic
import Mathlib.Data.Matrix.Notation
import Mathlib.Tactic.NormNum

namespace PcsVerify

open Complex Matrix

/-- The Pauli X matrix, written out. -/
def X : Matrix (Fin 2) (Fin 2) ℂ := !![0, 1; 1, 0]

/-- The Pauli Z matrix, written out. -/
def Z : Matrix (Fin 2) (Fin 2) ℂ := !![1, 0; 0, -1]

/-- The Pauli Y matrix, written out. -/
def Y : Matrix (Fin 2) (Fin 2) ℂ := !![0, -Complex.I; Complex.I, 0]

theorem X_mul_X : X * X = 1 := by
  simp [X, Matrix.mul_fin_two, ← Matrix.one_fin_two]

theorem Z_mul_Z : Z * Z = 1 := by
  simp [Z, Matrix.mul_fin_two, ← Matrix.one_fin_two]

/-- Anticommutation: the sign is the content of the statement. -/
theorem Z_mul_X_eq_neg_X_mul_Z : Z * X = -(X * Z) := by
  simp [X, Z, Matrix.mul_fin_two]

/-- The Y convention this file rests on. -/
theorem Y_eq_I_smul_X_mul_Z : Y = Complex.I • (X * Z) := by
  simp [X, Z, Y, Matrix.mul_fin_two, Matrix.smul_of]
  norm_num [Matrix.of_apply]

theorem X_mul_Y_eq_I_smul_Z : X * Y = Complex.I • Z := by
  simp [X, Y, Z, Matrix.mul_fin_two, Matrix.smul_of]
  norm_num [Matrix.of_apply, Complex.I_mul_I]

end PcsVerify

#print axioms PcsVerify.X_mul_X
#print axioms PcsVerify.Z_mul_Z
#print axioms PcsVerify.Z_mul_X_eq_neg_X_mul_Z
#print axioms PcsVerify.Y_eq_I_smul_X_mul_Z
#print axioms PcsVerify.X_mul_Y_eq_I_smul_Z
