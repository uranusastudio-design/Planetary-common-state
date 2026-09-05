# Phase L — End-to-End Scientific Reconstruction Acceptance

Document: **QuantumInvariants.pdf** — 12 pages, 5,503 positioned tokens.

Every figure below was produced by the live pipeline and then judged by an
independent validator, so the coverage figure is not the pipeline marking its
own work.

## Totals

| | |
|---|---|
| Structure candidates | 95 |
| Accepted | 2 |
| Rejected (no matrix evidence) | 93 |
| Extraction failed | 0 |
| Figures | 5 |
| Evidence complete / partial / missing | 5 / 0 / 0 |
| Provenance coverage | 100% |
| Claims raw / accepted / rejected | 9 / 9 / 0 |
| EXPLICIT / DERIVED / INFERRED | 8 / 1 / 0 |
| Claim totals reconcile | True |
| False COMPLETE evidence | 0 |
| Unsupported EXPLICIT claims | 0 |
| False-positive structure promotions | 0 |

## Figures and their evidence

### Mat_n(A) — MATRIX_SPACE

- **State**: COMPLETE · page 3 · 3. The Observables
- **Method**: MATRIX_SPACE_RULE (TEXT_RULE) · support EXPLICIT
- **Claims**:
  - `EXPLICIT` Mat_n(A) is the set of n × n matrices (p.3)
  - `EXPLICIT` entries of Mat_n(A) lie in A (p.3)

### (ab)_ij — MATRIX_MULTIPLICATION

- **State**: COMPLETE · page 3 · 3. The Observables
- **Method**: MATRIX_PRODUCT_RULE (TEXT_RULE) · support EXPLICIT
- **Claims**:
  - `EXPLICIT` (ab)ij = nk=1 a_ik b_kj (p.3)

### a — SYMBOLIC_MATRIX

- **State**: COMPLETE · page 3 · 3. The Observables
- **Method**: MEMBERSHIP_BINDING (TEXT_RULE) · support EXPLICIT
- **Claims**:
  - `EXPLICIT` a ∈ Mat_n(A) (p.3)
  - `EXPLICIT` a = {a_ij} (p.3)
  - `EXPLICIT` a_ij ∈ A (p.3)
  - `DERIVED` drawn as a symbolic n × n grid (p.3)

### Q — BLOCK_MATRIX

- **State**: COMPLETE · page 2 · 2. The Supercharge
- **Method**: LAYOUT_RECONSTRUCTION (LAYOUT_RECONSTRUCTION) · support EXPLICIT
- **Token region**: page 2, x 33–39, 4 tokens
- **Claims**:
  - `EXPLICIT` Q = [0 Q∗+ ; Q+ 0] (p.2)

### γ — DIAGONAL_BLOCK_MATRIX

- **State**: COMPLETE · page 2 · 2. The Supercharge
- **Method**: LAYOUT_RECONSTRUCTION (LAYOUT_RECONSTRUCTION) · support EXPLICIT
- **Token region**: page 2, x 52–57, 4 tokens
- **Claims**:
  - `EXPLICIT` γ = [I 0 ; 0 −I] (p.2)

## Confidence distribution

| Axis | HIGH | NONE |
|---|---|---|
| structure | 5 | 0 |
| dimension | 4 | 1 |
| entry | 4 | 1 |
| relation | 5 | 0 |
| provenance | 5 | 0 |
