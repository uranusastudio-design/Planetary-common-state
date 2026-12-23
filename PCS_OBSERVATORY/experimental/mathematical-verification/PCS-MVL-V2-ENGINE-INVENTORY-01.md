# PCS-MVL-V2 · Existing Engine Inventory (read-only)

> **Record of 2026-12-19.** Statuses and counts are those of that day. What is true now: `PCS-MVL-CURRENT-STATUS.md`.

**Scope:** GPT's §4 — re-verify, read-only, whether 4D / 5D / PCS-GEF
executable engines exist. No branch was checked out, no file written in any
repository, nothing pushed or deployed.

**Verdict: GPT was right and my §2 claim was wrong.** The engines exist, they
are on the public `main`, they execute, their tests pass at exactly the counts
GPT cited — and **MVL already imports one of them**.

---

## 1 · Identity of what was inspected

| field | value |
|---|---|
| Repository URL | `https://github.com/uranusastudio-design/Planetary-common-state.git` |
| Inspected ref | **`origin/main`** @ `4122d921` (2026-12-19 14:44:58 +0800) |
| Working branch | `feature/pcs-mvl-01` @ `2452af59` |
| Method | `git ls-tree` / `git archive` into a scratch directory; no checkout |

### 1.1 Why the first answer was wrong — two separate errors

1. **A pattern that could not match.** I searched
   `find -maxdepth 2 -iname "*gef*" -o -iname "*geometric*"`. The 4D modules
   are named `pcs-primitive-4d-*.js` and the engine lives at
   `experimental/pcs-4d-layered-viewer/geometric-evolution/`, four levels
   down. The search could not have found them whatever was there.
2. **A stale ref read as the truth.** The local `main` in this clone is
   `705fffed`, dated **2026-10-07** — over two months behind. Every "on main"
   statement I made first was read off that ref. `origin/main` is `4122d921`.

Neither error is about what exists. Both are about not checking what I was
looking at — the same class as the eight word-matching failures on v1, and my
own note already says *check git, not ls*. It now needs a second line: **check
which ref.**

---

## 2 · Classification

Using GPT's four classes, per component, against `origin/main`.

| component | path on `origin/main` | class |
|---|---|---|
| **4D primitives** (field, vector, trajectory, point-state + renderers) | `PCS_OBSERVATORY/pcs-primitive-4d-*.js` — 9 modules, 9 test files | **`EXECUTABLE_MODULE_EXISTS`** |
| **4D semantic field adapter** | `PCS_OBSERVATORY/pcs-4d-semantic-field-adapter.js` | **`EXECUTABLE_MODULE_EXISTS`** |
| **4D layered viewer** | `experimental/pcs-4d-layered-viewer/` — 67 files | **`EXECUTABLE_MODULE_EXISTS`** |
| **Geometric Evolution engine** | `…/pcs-4d-layered-viewer/geometric-evolution/` — 40 files | **`REUSABLE_API_EXISTS`** |
| **PCS-GEF** | `experimental/pcs-gef/` — `registry.mjs`, `scenes.mjs`, `demo.mjs`, `gef.test.mjs` | **`EXECUTABLE_MODULE_EXISTS`** |
| **5D library builder** | `experimental/pcs-gef/build-5d-library.mjs` | **`SOURCE_EXISTS`** — present and named; I did not execute it, so I do not claim more |
| **`PCS_ENGINE/`** | 11 files, all `output/*.json` | **`NOT_FOUND_IN_INSPECTED_SCOPE`** for executable code — and this is the narrow fact I over-generalised |

**The correction in one line:** `PCS_ENGINE/` holding only `output/` is true,
and says nothing about the rest of PCS. The mathematics lives under
`PCS_OBSERVATORY/experimental/`, not under `PCS_ENGINE/`.

---

## 3 · Tests actually executed

Run from a `git archive` export of `origin/main`, Node's own test runner.

| suite | result |
|---|---|
| `geometric-evolution/*.test.mjs` (13 files) | **tests 139 · pass 139 · fail 0** — 14.3 s |
| `pcs-gef/gef.test.mjs` | **tests 19 · pass 19 · fail 0** — 291 s |
| `mathematical-verification/reproduce-rh001.test.mjs` | **tests 6 · pass 6 · fail 0** |

**139 and 19 are exactly the figures GPT cited.** Both confirmed by execution,
not by reading a document.

Tree identity, so there is no doubt which code ran:

| ref | `geometric-evolution` tree |
|---|---|
| `origin/main` | `828ceafdf7de71e6d41ebdbaef86e15bd3adcdf7` |
| `feature/pcs-mvl-01` | `828ceafdf7de71e6d41ebdbaef86e15bd3adcdf7` — identical |
| `claude/pcs-gef-geometric-evolution` | `df0e9779578e829940b09a39d6615f0e83f10394` — **differs** |

The development branch is not the released tree. An earlier count of 133 came
from that branch and is not the figure for `main`.

---

## 4 · PCS-RH-001 — MVL already depends on the GEF engine

`reproduce-rh001.mjs`, lines 15–16:

```js
import { runExperiment } from '../pcs-4d-layered-viewer/geometric-evolution/engine.mjs';
import { createContext } from '../pcs-4d-layered-viewer/geometric-evolution/expression.mjs';
```

So the reproduction that CAP-05 verified — hashes matching, 99/99 samples,
`EXACT` every row, the 50-vs-70-digit cross-check at 3.41 × 10⁻⁵³ — **runs on
the geometric-evolution engine.** The import chain is live on `origin/main` and
passes here.

This is the sharpest correction. I did not merely miss a reusable engine: I
wrote that there was none to reuse while the module I was auditing was
importing it.

---

## 5 · The reusable API, and what it changes in the v2 plan

| module | exports | bears on |
|---|---|---|
| `expression.mjs` | `parseExpression`, `createContext({precision=50})`, `MathError` | **arbitrary-precision expression parsing and evaluation** — U1, U2, U6 |
| `geometry.mjs` | `buildGeometry`, `applyTransforms`, `classifyTimeDependency`, 17 primitive types, `MAX_VERTICES` | U6 |
| `analysis.mjs` | `analyzeGeometry`, `compareGeometry`, `analyzeEvolution`, `asymptoticAnalysis`, `analyzeDeclaredFrequencies` | U5, U6 |
| `engine.mjs` | `runExperiment`, `parseExperiment`, `EXPERIMENT_SCHEMA`, **`RESOURCE_BUDGET`** | U2, U5 |
| `vendor/decimal.mjs` | vendored arbitrary-precision decimal, with `provenance.json` and licence | U1, U2, U6 |

### 5.1 The budget I proposed inventing already exists

`engine.mjs` exports:

```js
export const RESOURCE_BUDGET = Object.freeze({
  objects: 128, vertexEvaluations: 200000, retainedVertices: 200000,
  sequenceTerms: 2048, inputBytes: 262144,
});
```

§0.3 of the plan said the `UNDECIDED` escalation needs a step and wall-clock
budget, and proposed a new status. **The budget pattern is already established
in this repository and must be followed rather than re-invented** — GPT's
不得重建相同功能 applies to it directly.

### 5.2 `experiments.mjs` and `pcs-gef-experiments.mjs`

A declarative experiment schema (`pcs-geometric-experiment-v0.1`) with a
parser, a runner and a budget already exists. U5's derivation chain should be
examined against it before any new module is written: it may be the right
host, or at minimum the right shape to copy.

---

## 6 · What this does not establish

- **I did not execute `build-5d-library.mjs`.** It is classified
  `SOURCE_EXISTS` for that reason and nothing stronger.
- **Passing 139 + 19 tests says these engines do what their own tests check.**
  It is not evidence about proof verification. None of those tests is a
  mathematical-proof control case, and the capability audit's verdicts are
  untouched by this inventory.
- **`CAP-04` remains `NOT_ESTABLISHED`.** Finding a geometry engine does not
  move it. Per GPT: 不得因為 U1 通過就提升 CAP-04 判定 — the same holds here,
  and more so, since nothing was even implemented.
- **No conclusion about branches other than `origin/main`** beyond the tree
  hashes recorded in §3.
- `RH` / `GRH` / `PROPOSITION_47_1` = `NOT_ESTABLISHED`, untouched.

---

## 7 · Consequences for the v2 plan

1. **§2 of `2452af59` is retracted and replaced by this document.** The
   sentence "there is no 4D / 5D / GEF code in this repository" is false.
2. **U1, U2, U6 gain a dependency on `expression.mjs`** and the vendored
   decimal, instead of reaching for SymPy alone where exact arbitrary-precision
   arithmetic already exists in-repo.
3. **U2's budget follows `RESOURCE_BUDGET`.**
4. **U5 is examined against `experiments.mjs` before a new module is written.**
5. The reuse table in §2 of the plan was not wrong about the MVL-internal
   modules; it was incomplete, and it was wrong about everything outside MVL.

Nothing in this inventory is authorized work. It is read-only verification,
requested as such, and it changes the plan rather than the code.
