# Phase L — End-to-End Scientific Reconstruction Acceptance

Document: **QuantumInvariants.pdf** — 12 pages, 3,820 positioned tokens.

Produced by `scripts/phase-l-acceptance.mjs` on the real PDF through the same
seams the browser upload path uses, then judged by an independent validator, so
the coverage figure is not the pipeline marking its own work.

## Totals

| | |
|---|---|
| Structures accepted | 4 |
| Reconstructed from layout | 2 |
| Gated reconstructions | 0 |
| Relations | 114 |
| Entities | 45 |
| Figures | 4 |
| Evidence complete / partial / missing | 4 / 0 / 0 |
| Provenance coverage | 100% |
| Claims raw / accepted / rejected | 9 / 8 / 1 |
| EXPLICIT / DERIVED / INFERRED | 7 / 1 / 0 |
| Claim totals reconcile | true |

## Gates

| gate | value |
|---|---|
| ALL_TESTS_PASS | true |
| REGRESSION_BASELINE_PRESERVED | true |
| REGRESSION_BASELINE | 51/51 |
| PHASE_L_GATE_TESTS | 38/38 |
| REAL_DOCUMENT_RUN_PASS | true |
| FIGURE_EVIDENCE_TRACEABLE | 100% |
| FALSE_COMPLETE_EVIDENCE | 0 |
| UNSUPPORTED_EXPLICIT_CLAIMS | 0 |
| HARD_CODED_PAPER_SPECIFIC_LOGIC | 0 |
| FALSE_POSITIVE_STRUCTURE_PROMOTIONS | 0 |

## Figures and their evidence

### Mat_n(A) — MATRIX_SPACE

- **State**: COMPLETE · page 3 · 3. The Observables
- **Method**: TEXT_RULE · support EXPLICIT · conditions 8/8
- **Claims**:
  - `EXPLICIT` Mat_n(A) is the set of n × n matrices (p.3)
  - `EXPLICIT` entries of Mat_n(A) lie in A (p.3)

### a — SYMBOLIC_MATRIX

- **State**: COMPLETE · page 3 · 3. The Observables
- **Method**: TEXT_RULE · support EXPLICIT · conditions 8/8
- **Claims**:
  - `EXPLICIT` a ∈ Mat_n(A) (p.3)
  - `EXPLICIT` a = {a_ij} (p.3)
  - `EXPLICIT` a_ij ∈ A (p.3)
  - `DERIVED` drawn as a symbolic n × n grid (p.3)

### Q — BLOCK_MATRIX

- **State**: COMPLETE · page 2 · 2. The Supercharge
- **Method**: LAYOUT_RECONSTRUCTION · support EXPLICIT · conditions 8/8
- **Token region**: page 2, x 247–280, 4 tokens
- **Claims**:
  - `EXPLICIT` Q = [0 Q+ ; Q+ 0] (p.2)
  - `UNSUPPORTED` Q adjoint superscript (p.2)

### γ — DIAGONAL_BLOCK_MATRIX

- **State**: COMPLETE · page 2 · 2. The Supercharge
- **Method**: LAYOUT_RECONSTRUCTION · support EXPLICIT · conditions 8/8
- **Token region**: page 2, x 335–355, 4 tokens
- **Claims**:
  - `EXPLICIT` γ = [I 0 ; 0 −I] (p.2)

## Confidence distribution

| Axis | HIGH | PARTIAL |
|---|---|---|
| structure | 4 | 0 |
| dimension | 4 | 0 |
| entry | 3 | 1 |
| relation | 4 | 0 |
| provenance | 4 | 0 |
