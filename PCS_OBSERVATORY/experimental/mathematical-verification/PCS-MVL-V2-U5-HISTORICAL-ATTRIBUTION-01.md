# PCS-MVL-V2 — U5 historical regression attribution

> **Record of 2026-12-22.** Statuses and counts are those of that day. What is true now: `PCS-MVL-CURRENT-STATUS.md`.

2026-12-22 (Asia/Taipei). Written on Alvin's authorization, after GPT ruled
`U5 IMPLEMENTATION REVIEW = CONDITIONALLY ACCEPTED` and required that the
historical differences be attributed rather than ignored.

    HEAD              beee2b4c
    design baseline   74cd016d
    U5 FREEZE         HOLD
    proofValidity     NOT_ASSESSED
    CAP-04            NOT_ESTABLISHED

**No historical output was overwritten.** Every earlier round's stored file
stays where it was written. The re-runs live in `u5-acceptance/raw/`.

## 1. What was re-run

All 102 recorded historical controls, each by its own script, under one
rebuilt venv (SymPy 1.14.0, mpmath 1.3.0):

| round | cases | script | re-run output |
|---|---|---|---|
| U2 | C01-C09, 9 | `u2-acceptance/run-c01-c09.mjs` | `raw/run-c01-c09.out` |
| U3 external | S01-S18, 18 | `u3-external-acceptance/run-s01-s18.mjs` | `raw/run-s01-s18.out` |
| U3 second | T01-T24, 24 | `u3-second-acceptance/run-t01-t24.mjs` | `raw/run-t01-t24.out` |
| U3 final | V01-V12, 12 | `u3-final-acceptance/run-v01-v12.mjs` | `raw/run-v01-v12.out` |
| U3 closure | F01-F06, 6 | `u3-closure-acceptance/run-f01-f06.mjs` | `raw/run-f01-f06.out` |
| U4 | G01-G12, 12 | `u4-acceptance/run-g01-g09.mjs` | `raw/run-g01-g09.out` |
| U4 external | H01-H13, 13 | `u4-external-acceptance/run-h01-h13-after.mjs` | `raw/run-h01-h13-after.out` |
| U4 final | J01-J08, 8 | `u4-final-acceptance/run-j01-j08-after.mjs` | `raw/run-j01-j08-after.out` |

The K01-K07 and L01-L15 probes were re-run from `u5-inventory/` and
completed without error.

## 2. Timing-only versus substantive

Normalisation applied before comparison: ISO timestamps, 32-64 hex digit
hashes, and the numeric value of `wallClockMs`, `peakRssBytes`, `elapsedMs`,
`durationMs`, `rssBytes` and `ms`.

| round | after normalisation | classification |
|---|---|---|
| S01-S18 | identical | — |
| T01-T24 | identical | — |
| V01-V12 | identical | — |
| H01-H13 | identical | — |
| J01-J08 | identical | — |
| F01-F06 | differs only in `"ms"` | **timing-only** |
| C01-C09 | `basis` wording differs | **substantive** |
| G01-G12 | one extra `SOURCE` | **substantive** |

Both substantive differences are attributed below, and **neither is caused
by U5**.

## 3. The independent baseline comparison

A separate worktree was checked out at `74cd016d` and the two scripts were
re-run there against the same venv.

### G01-G12 — settled by hash, not by diff

    c2bb144264f3cb341f490620dc263af9ca62a158c51f05fcdf64ec3a3c4270b7  baseline-g01-g09.out
    c2bb144264f3cb341f490620dc263af9ca62a158c51f05fcdf64ec3a3c4270b7  run-g01-g09.out

Byte-identical at the design baseline and at HEAD. Whatever the difference
from the stored file is, every line of it was already present before the
first line of U5 was written.

### C01-C09

Baseline and HEAD differ in 18 lines, and all 18 are the trailing `NNNms`
of a summary table. Statuses, witnesses and `basis` values are identical
character for character:

    <  C01  UNDEFINED_IN_STATED_DOMAIN  lhs:{2}  [-]  665ms
    >  C01  UNDEFINED_IN_STATED_DOMAIN  lhs:{2}  [-]  387ms

**Substantive difference between baseline and HEAD: none.**

## 4. C01-C09 attributed to 751a1da9

The stored file says `EXACT_CANDIDATE_SCAN` and `SIMPLIFY_REDUCED_TO_FALSE`
where both the baseline and HEAD now say `EXACT_RELATION_FAILS_AT_POINT`.

    stored at   3978d705  2026-12-20  docs(mvl): U2 accepted and frozen
    changed at  751a1da9  2026-12-21  fix(mvl): U3 — both decision paths now
                                      share one statement and one gate

The code change, from `git show 751a1da9`:

    +                "basis": "EXACT_RELATION_FAILS_AT_POINT",
    +            out["basis"] = "EXACT_RELATION_FAILS_AT_POINT"

in `semantic_fidelity.py`, with `proof-check.mjs` adjusted in the same
commit. The stored output predates that commit by a day. `47471533` (U3
close-out) and `c46a6468` (U3 freeze) touch the same vocabulary later.

    old (3978d705)  basis: EXACT_CANDIDATE_SCAN / SIMPLIFY_REDUCED_TO_FALSE
    new (751a1da9+) basis: EXACT_RELATION_FAILS_AT_POINT

Every C01-C09 status and witness is otherwise unchanged. The accepted U3
work renamed what the engine reports as its basis; it did not change what
the engine decided.

## 5. G01-G12 attributed to f97ea762

In G03 the re-run lists `SOURCE` as an additional unmet layer:

    re-run   "unmetLayers": [ "SOURCE", "TRANSCRIPTION", "SEMANTICS" ]
    stored   "unmetLayers": [ "TRANSCRIPTION", "SEMANTICS" ]

The verdict is `PASS` in both — expected `HOLD`, observed `HOLD`. The
difference is a **stricter** attribution, not a changed outcome.

    stored at   afe65f14  2026-12-22  feat(mvl): U4 phase 1
    changed at  f97ea762  2026-12-22  fix(u4): the rules lived in the
                                      producer, so the consumer went around them

The code change, from `git diff afe65f14 HEAD -- source-contract.mjs`:

    -    met: Boolean(source?.sha256 && source?.version && licenceOk),
    +    met: Boolean(source?.sha256 && source?.version && licenceOk)
    +         && hashVerification === 'MATCHES',

with, in the same commit:

    +  // this gate checked `Boolean(source.sha256)`, which a stale or
    +  // invented hash satisfies
    +  if (source?.sha256 && (typeof content === 'string' || Buffer.isBuffer(content))) {
    +    hashVerification = contentDigest(content) === source.sha256 ? 'MATCHES' : 'MISMATCH';

The old gate asked whether a hash **existed**. The new one asks whether it
**matches the content**. G03's input supplies no content to hash against, so
the source layer is now correctly unmet. Only `f97ea762` and `2d9e81d5`
touch `source-contract.mjs` between `afe65f14` and HEAD, and both are
accepted U4 fixes.

## 6. Why U5 cannot be the cause

Four independent facts, any one of which is sufficient:

1. `baseline-g01-g09.out` and `run-g01-g09.out` have the same SHA-256.
2. C01-C09 baseline versus HEAD differs only in elapsed milliseconds.
3. No historical script imports `proof-dependency.mjs`, `proof-step.mjs`,
   `expression-guard.mjs`, `obligation-check.mjs` or `proof-audit.mjs`.
4. `git diff 74cd016d HEAD` over the module directory touches only new U5
   files and the three record files; nothing a historical script reads has
   changed.

## 7. Limitations of this report

- It attributes differences between stored outputs and current behaviour. It
  does **not** re-certify the earlier rounds' verdicts.
- The C01-C09 attribution rests on the commit that introduced the new
  wording and on the stored file predating it. The U2-era binary was not
  re-executed at `3978d705`; the baseline comparison was made at `74cd016d`,
  which is what GPT asked for.
- Timing values differ between any two runs and carry no information about
  correctness.
- GPT has not independently read these outputs. This report records what was
  run here.
