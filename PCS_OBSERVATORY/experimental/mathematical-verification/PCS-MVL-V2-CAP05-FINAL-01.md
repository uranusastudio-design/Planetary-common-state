# CAP-05 · independent reproduction, by kind

> **Amendment 1 · 2026-12-23 · kind 6 has been run.** `PcsVerify` was rebuilt in
> an empty directory: dependencies cloned again, a new Mathlib cache, five theorems
> audited, both negative controls behaving, and `leanchecker` accepting the module.
> The Lean toolchain was then downloaded again and compared with the installed
> one: 17,901 files, none different. Evidence: `u8-rebuild-01/`.
>
> **Limits.** Mathlib's compiled files came from the Mathlib project's cache and
> were not compiled here. It was the same machine and the same operator. The disk
> problem in section 5 was avoided by fetching only what `PcsVerify` imports.
>
> **Amendment 2 · 2026-12-23 · after publication.**
>
> | Kind | Now | What was run |
> | --- | --- | --- |
> | 2 clean worktree | **NOT RUN** | |
> | 3 clean clone · 4 anonymous public clone | **PASS** | cloned from GitHub at `9dba3ad2` with git configuration and credentials disabled: 464 / 464, skipped 0 |
> | 5 clean dependency installation | **PASS for the pinned versions** | a new virtual environment with SymPy 1.14.0 and mpmath 1.3.0 downloaded again. The same Node and Python; other versions were not tried |
> | 6 Lean independent build | **PASS, within the limits above** | |
>
> Evidence: `u4-reopen-g-rel-01/raw/production/public-*.out`. The table in
> section 1 is the state before publication.
>
> `CAP-05` stays `PARTIALLY_DEMONSTRATED`. Every run was made by PCS on one
> computer. Reproduction by someone else has not happened.
>
> **Amendment 3 · 2026-12-24 · other machines.** The last two sentences describe
> 2026-12-23. Since then:
>
> | Who and where | Commit | Result |
> | --- | --- | --- |
> | Muse, a separate Linux machine, Node 24.22.1, Python 3.12.3, Chromium | `ae65d454` | **not a complete reproduction**: 456 of 474 passed, 1 failed, 17 cancelled at first for want of a browser; the live page could not be reached; Lean as expected |
> | PCS, three Ubuntu machines at GitHub, x64 and arm64, two versions of Node and of Python, new dependencies | `a9cc204f` | 498 of 498 on each |
> | PCS, a new Lean project on Ubuntu x64 | `a9cc204f` | as recorded here, with Mathlib's compiled files from its cache |
>
> The failure that Muse found was real and is repaired. PCS's own runs show that
> the result does not depend on one computer, one processor or one operating
> system. They were made by the same team. Neither they nor Muse's are an outside
> academic review, so `CAP-05` stays `PARTIALLY_DEMONSTRATED`. Evidence:
> `PCS-MVL-V2-CROSS-PLATFORM-01.md`.

**Date:** 2026-12-23 (Asia/Taipei) · FINAL DELIVERY CLOSURE item 6
**`CAP-05 = PARTIALLY_DEMONSTRATED`** — one kind of reproduction is done, five are not.

Computed and UNVALIDATED.

---

## 1 · The six kinds, kept apart

Item 6 requires these be distinguished rather than reported as one result. They
are not interchangeable: each removes a different assumption.

| # | Kind | What it would remove | Status |
| --- | --- | --- | --- |
| 1 | Clean extraction | stale working-tree state | **PASS** — `git archive HEAD`, 439/439 |
| 2 | Clean worktree | index and untracked-file state | **NOT RUN** |
| 3 | Clean clone | the local object store and reflog | **NOT RUN** |
| 4 | Anonymous public clone | privileged access to the repository | **PENDING_POST_RELEASE_ACCEPTANCE** |
| 5 | Clean dependency installation | this machine's venv, SymPy and Node | **NOT RUN** |
| 6 | Lean independent build | the pre-existing elan/mathlib cache | **PARTIAL** |

**Only kind 1 is a PASS, and only kind 1 may be quoted as one.**

## 2 · Kind 1 · clean extraction — PASS, with a caveat found afterwards

`git archive HEAD | tar -x` into an empty directory, whole tree, then
`node --test --test-concurrency=1 *.test.mjs`.

| | |
| --- | --- |
| result | **439 / 439, 0 failures** |
| duration | 170 s |
| load average | 18.53 falling to 7.15 — it passed under load |
| PCS-RH-001 | *"a live re-run of the committed materials matches the stored record"* |
| U1 control set | passes |
| evidence | `final-acceptance/raw/clean-extraction-regression.out` |

**The caveat, recorded here rather than left to be rediscovered.** Seven test
files carried a bare absolute path to a virtual environment inside the session
scratchpad. That run therefore passed on the same machine with that exact path
present. Had it been absent, those files' SymPy-dependent tests would have gone
to **SKIP while the suite still reported green**. Six of the seven now read
`MVL_PYTHON` (the seventh already did), and the final regression reports
`skipped 0`. See `PCS-MVL-V2-G-U7-01-CLOSURE-01.md` §6.

So kind 1 is a genuine pass, and it was a weaker pass than it looked. **Kind 5
would have caught this** — which is exactly why kind 5 is listed separately
rather than folded into "it reproduces".

**The invalid first attempt is preserved, not replaced.** It extracted only
`experimental/mathematical-verification` and `lean`, and 20 tests failed. Every
failure was the extraction being too narrow — `complex.mjs` imports
`experimental/pcs-4d-layered-viewer/geometric-evolution/expression.mjs`, and
several tests read the Observatory page, the README and the issue templates. None
was a reproducibility defect.

## 3 · Why kinds 2, 3 and 5 are NOT RUN, and not marked PASS

- **Clean worktree (2)** and **clean clone (3)** are weaker claims than the
  extraction already made for the *code*, but they test something it does not:
  that git metadata, submodule state and ignored files do not matter. They were
  not run, so they are not claimed.
- **Clean dependency installation (5)** is the substantive gap, and §2 shows it
  is not hypothetical. Every run in this layer's history used one virtual
  environment with SymPy 1.14.0, mpmath 1.3.0, Python 3.14.7 and Node v26.7.0
  from this machine. **No run has established that the suite passes against a
  freshly resolved dependency set.** A reader following the README installs their
  own, and nothing here says what happens then.
- Running them would also have meant another multi-gigabyte extraction while the
  disk sat at 98–99% (see §5).

## 4 · Kind 4 · anonymous public clone — not assessable yet

At the time of this assessment HEAD was **33 commits ahead of `origin/main` and
unpushed**, so there was no public object to clone.

**Marked `PENDING_POST_RELEASE_ACCEPTANCE`.** It must not be inferred from
kind 1: a public clone also tests that nothing the suite needs is untracked or
`.gitignore`d — including `PCS_OBSERVATORY/lean/.lake` and the virtual
environment, both ignored on purpose. If a push happens, this is the first thing
to run against it, and until it is run it stays pending rather than passing.

## 5 · Kind 6 · Lean independent build — PARTIAL, and why

| Part | Status |
| --- | --- |
| `cap04/` — core Lean 4.35.0, no mathlib | **built from scratch twice this session**, 192 KB, under 5 s, six theorems audited for axioms |
| `PcsVerify` — the mathlib project of U8 | **NOT rebuilt independently** |

The mathlib `.lake` tree was deleted twice to keep the machine alive, and a
rebuild was **started and deliberately aborted** during this closure: the cache
reached 7.2 GB with free space down to **5.6 GiB on a 99%-full volume**, and
filling it had already stopped the shell dead once earlier. The partial tree was
removed, recovering to 12 GiB.

U8's five Pauli theorems therefore rest on the build log recorded at `1d82890c`,
not on a fresh build. That log is real and was produced by a real build; it is
simply not an independent reproduction, and is not counted as one.

The abort is recorded rather than retried because a second disk-full event is a
worse outcome than a missing re-verification, and because the toolchain pin
(`lean-toolchain`, `lake-manifest.json`) is committed, so the rebuild is
available to anyone with the space.

## 6 · The honest summary

PCS-MVL reproduces **from its own committed tree, on the machine that built it,
against the dependencies that machine already had**. That is kind 1, and it is
genuine: 439/439 under load, with PCS-RH-001 matching its stored record.

It has **never** been reproduced by a stranger, from a public clone, against
dependencies they installed themselves. Until kinds 4 and 5 exist, "independent
reproduction" overstates what has been shown.

---

`CAP-05 = PARTIALLY_DEMONSTRATED` · kind 1 PASS · kinds 2, 3, 5 NOT RUN ·
kind 4 `PENDING_POST_RELEASE_ACCEPTANCE` · kind 6 PARTIAL
