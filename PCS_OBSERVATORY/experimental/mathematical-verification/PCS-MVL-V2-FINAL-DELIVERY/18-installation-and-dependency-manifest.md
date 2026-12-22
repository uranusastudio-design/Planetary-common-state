# 18 · Installation and dependency manifest

**Status: COMPLETE** as a record of the environment used — see the limit at the end.
Date 2026-12-23 (Asia/Taipei). Computed and UNVALIDATED.

## Measured environment — every result in this layer was produced here

| | |
| --- | --- |
| OS | Darwin 25.6.0, arm64 |
| CPU cores | 6 |
| Node | **v26.7.0** |
| Python | **3.14.7** |
| SymPy | **1.14.0** |
| mpmath | **1.3.0** |
| Lean | **4.35.0**, commit `eb6cafb7290e8bd5f2937522d8d804f58f02bafc` |
| mathlib | **`56a005855ea17e0b0958f73ec801ae140b0a1679`** (tag v4.35.0) |
| elan | installed via Homebrew `elan-init` |

## Install

```bash
# Python side
python3 -m venv mvl-venv
./mvl-venv/bin/pip install 'sympy==1.14.0' 'mpmath==1.3.0'
export MVL_PYTHON="$PWD/mvl-venv/bin/python"     # REQUIRED - see below

# Tests
cd PCS_OBSERVATORY/experimental/mathematical-verification
node --test --test-concurrency=1 *.test.mjs

# Lean, CAP-04 classes only - core Lean, no mathlib, 192 KB
cd PCS_OBSERVATORY/lean/cap04 && lake build

# Lean, U8 PcsVerify - needs mathlib
cd PCS_OBSERVATORY/lean && lake exe cache get && lake build
```

Keep the virtual environment **out of the repository**, or exclude it locally
(`git rev-parse --git-common-dir`/`info/exclude`). Do not commit it.

## Traps that cost time here, recorded so they cost no one else any

1. **`MVL_PYTHON` must be exported.** Without it `proof-local.test.mjs` silently
   **skips** 23 cases and `execution-binding.test.mjs` fails 9. A green run with
   it unset is not a green run. **Check `skipped` reads 0.**
2. **Do not put the environment somewhere volatile.** Seven test files used to
   hardcode a path into the session scratchpad; a reboot cleared it and turned
   their SymPy tests into skips while the suite still reported green.
3. **`--test-concurrency=1` matters.** The suite shells out to SymPy; parallel
   workers contend and push stages past their wall-clock budgets.
4. **Resource requirements are lopsided.** The JS and Python side is a few hundred
   MB. `~/.elan` is **2.8 GB**, `~/.cache/mathlib` **452 MB**, and the mathlib
   `.lake` build tree **7.2 GB** — the last is `.gitignore`d and had to be deleted
   twice during development to keep the disk alive. **Budget ~11 GB free** before
   building `PcsVerify`. `cap04/` needs essentially none.
5. **`timeout(1)` does not exist on this macOS shell.**
6. **`curl` needs `-L` for arXiv e-prints**, or you get a 221-byte redirect page.

## Limit, stated plainly

This is a record of **one** environment, not a verified support matrix. No run
has established that the suite passes against a freshly resolved dependency set —
see `../PCS-MVL-V2-CAP05-FINAL-01.md`, reproduction kind 5, **NOT RUN**. The
exact versions above are what was used, not what is known to be required or
sufficient.

## Added 2026-12-23

Google Chrome is required for `browser-e2e.test.mjs`; 159.0.8154.113 was used.
`PcsVerify` can be built with about 1.5 GB instead of 11: see `17-reproduction-guide.md`.
