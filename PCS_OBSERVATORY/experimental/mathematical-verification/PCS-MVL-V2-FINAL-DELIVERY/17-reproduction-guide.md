# 17 · Reproduction guide

Date 2026-12-23 (Asia/Taipei). Read `18-installation-and-dependency-manifest.md`
first.

## The one reproduction that has actually been done

```bash
git archive HEAD | tar -x -C /some/empty/dir
cd /some/empty/dir/PCS_OBSERVATORY/experimental/mathematical-verification
export MVL_PYTHON=/path/to/mvl-venv/bin/python
uptime                                            # RECORD THIS
node --test --test-concurrency=1 *.test.mjs
uptime                                            # AND THIS
```

Expected: **439 / 439** at the commit that was measured (`1d82890c`); **440 / 440**
at this freeze, the extra case being the budget-override test added for mutation
m2. **`skipped` must read 0** — see the warning below.

Measured at 170 s, load average 18.53 → 7.15.

**Record the load average or the number is not reproducible.** The same suite
scored 420/422 at load 32.78 during a 5 GB download. Which machine conditions
matter is genuinely unestablished: a synthetic 18-spinner CPU load reaching
**109.55** did **not** reproduce that failure, even against the unrepaired code.

## Check `skipped`, not just `fail`

Seven test files used to carry a bare absolute path to a virtual environment in
the session scratchpad. With that path absent, their SymPy-dependent tests went
to **SKIP while the suite still reported green**. They now read `MVL_PYTHON`, but
the lesson generalises: **a run with a non-zero `skipped` count has not told you
what you think it has.**

## Reproducing PCS-RH-001

Covered by `reproduce-rh001.test.mjs` inside the run above — the case *"a live
re-run of the committed materials matches the stored record"*. The paper's text
is **not** in the repository: `redistributionByPcs = NOT_AUTHORIZED`. To rebuild
`layers.json` from source you must fetch it yourself:

```bash
curl -sSL -o eprint.tar.gz https://arxiv.org/e-print/2611.38136v2   # NOTE -L
tar -xzf eprint.tar.gz
shasum -a 256 RH_Dirichlet_short.tex
# must equal 8b109d67d37f1e22d9c20a624fb6080af75d964f201aa0a97f16d30edb9f9723
```

Without `-L` you get a 221-byte redirect page that `tar` rejects. The archive is
864297 bytes; the `.tex` is 2653827 bytes.

## Reproducing the Lean results

```bash
cd PCS_OBSERVATORY/lean/cap04 && lake build     # core Lean, 192 KB, <5 s
cd PCS_OBSERVATORY/lean && lake exe cache get && lake build   # mathlib, ~7 GB
```

The first is cheap and gives CAP-04's formal column with its axiom audit. The
second gives U8's five Pauli theorems and **needs roughly 11 GB free**; it was
aborted twice here for want of space. If `elan toolchain install` stalls at
"Less than 10 bytes/sec", **retry** — it succeeded on attempt 2 here. The pin is
not the problem.

Axiom audit:

```bash
cd PCS_OBSERVATORY/lean/cap04
LEAN_PATH=.lake/build/lib/lean lean <(echo 'import Cap04
#print axioms Cap04.ClassC.not_all_prime')
# expect: does not depend on any axioms
```

## What reproducing this does not give you

Kinds 2–5 of `../PCS-MVL-V2-CAP05-FINAL-01.md` have never been run. Following
this guide on this machine's dependencies reproduces the *result*; it does not
establish that the result survives a dependency set you resolved yourself. If you
run it against your own SymPy and Node and it differs, **that is a finding and we
want it.**

## Added 2026-12-23

The suite is now **474** tests: 457 in Node and 17 in Chrome, which must be
installed (464 before the cross-review repairs). Earlier counts in this guide are for the commits they name.

**2026-12-24:** the suite is now **498** tests, 478 in Node and 20 in a browser.
It passes with Node 24.22.1 and 26.7.0, Python 3.12 and 3.14, on macOS and on
Ubuntu 24.04 (x64 and arm64), in Chrome and Chromium. What ran where is in
`../PCS-MVL-V2-CROSS-PLATFORM-01.md`. Chromium needs its sandbox: on Ubuntu 24.04
a Chromium that is not Google's package exits at once unless the machine allows it
(`sudo sysctl -w kernel.apparmor_restrict_unprivileged_userns=0`, on a test
machine only). Firefox and Safari have their own script,
`../cross-platform-01/other-browsers.mjs`.

The Mathlib project no longer needs 11 GB. Fetching only what it imports took
1.5 GB, and `../u8-rebuild-01/rebuild.py` does it from an empty directory with the
audit and both negative controls. Its record is `../u8-rebuild-01/raw/rebuild.out`.
