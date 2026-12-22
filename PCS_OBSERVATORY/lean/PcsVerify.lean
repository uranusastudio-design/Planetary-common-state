/-
  PCS · PcsVerify — library root.

  Lake's `lean_lib PcsVerify` looks for this module and builds what it imports.
  Without it `lake build` fails with "no such file or directory" on this exact
  path, which is what the committed project did: it had `PcsVerify/PauliB0.lean`
  and no root to reach it from.

  Adding a module here is what puts it in the build. A file sitting in
  `PcsVerify/` that nothing imports is not compiled, is not kernel-checked, and
  must not be reported as either.
-/
import PcsVerify.PauliB0
