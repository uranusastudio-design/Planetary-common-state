# 16 · Developer guide

Date 2026-12-23 (Asia/Taipei).

## Layout

`PCS_OBSERVATORY/experimental/mathematical-verification/` — the layer. Flat:
modules are `*.mjs`, tests are `*.test.mjs` beside them, evidence lives in dated
directories (`u7-acceptance/`, `u8-acceptance/`, `final-acceptance/`,
`final-delivery/`), each with a README and `SHA256SUMS`.
`PCS_OBSERVATORY/lean/` — `PcsVerify` (mathlib) and `cap04/` (core Lean only).

## Module map

| Module | Unit | Does |
| --- | --- | --- |
| `formulas.mjs` | U1 | extraction, role, inferred domain, **the checkability contract** |
| `domain_analysis.py`, `sympy_check.py` | U1/U2 | the engine |
| `execution_budget.py` | U2 | wall clock and sampled RSS |
| `sympy-runner.mjs` | U2 | spawns the engine under `DEFAULT_BUDGET` |
| `proof-check.mjs` | U2/U8 | `checkWithSympy`, `checkWithLean`, `interpretLeanReport` |
| `semantic_fidelity.py` | U3 | semantic preservation |
| `source-contract.mjs`, `execution-record.mjs` | U4 | evidence contract |
| `dependency-graph.mjs`, `build-dependency-layers.mjs` | U5/U7 | statement graph, L1/L2/L3 |
| `counterexample.mjs`, `search-index-set.mjs` | U6 | witness search over a declared set |
| `scope-reading.mjs`, `load-bearing.mjs` | U7 | scope kinds, hypothesis discharge |

## Rules that are not negotiable

1. **Frozen modules are byte-identical or they are reopened on the record.**
   Three controlled reopens exist; each has a before-copy and a diff. There is no
   fourth kind of change.
2. **Never relax an assertion to get a pass.** When G-U7-01's two tests failed,
   the budget was sized and the margin stated; the expected verdicts were not
   touched.
3. **Never overwrite a failure record.** `afe65f14`, `9ae12806`, `f97ea762`,
   `3e901112` and every before-fix raw output stay as they are. A superseded
   diagnosis gets a new document, not an edit.
4. **A probe may not grep its own fixture.** CAP-04 reported a capability it did
   not have because its detector matched the word "gap" in a label the probe
   itself wrote. Decide by reading the **field**, never the serialized blob.
5. **A repair needs a test of its mechanism.** Mutation m2 — making
   `createSympyRunner` ignore its options — survived the whole suite, and that
   was precisely the mechanism the G-U7-01 repair relied on.
6. **No absolute paths to volatile directories.** Seven test files pointed at a
   venv in the session scratchpad; when it was cleared they turned into skips
   while the suite still reported green. Read `MVL_PYTHON`.
7. **Test material is self-authored.** `PCS-TEST-BODY-ALPHA…ZETA`, plus the
   canary `PCS-RESTRICTED-CANARY-7f3a21`, which is asserted **absent** from every
   publishable view. No third-party paper text in fixtures.
8. **Layers 1–6 do not promote.** Compiling is not kernel-checking is not
   correspondence is not a proof of the research claim.

## Testing

`export MVL_PYTHON=...` first, then `node --test --test-concurrency=1 *.test.mjs`.
Mutation testing is per unit: copy the tree, apply a line-anchored `sed`, run,
and a mutation whose expression does not apply is reported **NO-OP or SKIP, never
counted as caught**.

**Record the load average with every suite result.** The suite's determinism
under load is an open question — and note that synthetic CPU load up to 109.55
did *not* reproduce the one failure on record, so the operative variable is not
yet known. See `../PCS-MVL-V2-G-U7-01-CLOSURE-01.md`.

## Environment traps

- `timeout(1)` does not exist on this macOS shell.
- zsh applies `:P` as a path modifier inside double quotes: `"$commit:PCS_.../f"`
  silently becomes garbage. Put the path in its own variable.
- Building `PcsVerify` needs ~11 GB free; `cap04/` needs none.

## The page is a browser program

Every module that `mvl.mjs` reaches, at any depth, must load in a browser: no
`node:` import, no package name, no `Buffer` or `process` without first asking
whether it exists. `browser-graph.test.mjs` and `browser-e2e.test.mjs` enforce
this. Hash with `sha256.mjs`. G-REL-01 is what happens otherwise.

Set `MVL_BROWSER` to use a browser other than an installed Chrome.
