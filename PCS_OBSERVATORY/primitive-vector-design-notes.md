# 11 Vector — design notes

Source: GPT, ChatGPT conversation 「分支 · 列舉數位幾何圖」, reply of 2026-09-25 to
the 11 Vector request. Recorded before any 11 code. Status: **FROZEN v1.0** — accepted by
Alvin 2026-09-25 (11.1–11.11 run in his Chrome with the tab in front, all
PASS; 11.1 and 11.6 failed first and were fixed before the re-run). Text spec
is canonical: in particular components are never the vector, and a left-handed
frame is legal while an unstated orientation is not.

**The first reply carried no schematic** although its text referred to one
repeatedly and even listed "示意圖裡有三點不要照抄". Asked about it, GPT supplied
the figure in the follow-up of the same day and restated that the figure is a
visual reference only and this text spec is canonical. The three "do not copy
from the figure" warnings are kept, because each states a real invariant.

## The line this entry holds

    Vector ≠ (vₓ, v_y, v_z)

A vector is an element of a vector space V. Three numbers are its
**components in a declared basis**, nothing more. Change basis and the
components change while the geometric vector does not. This is 11's most
important invariant, and the reason bare components must never be promoted to
a vector on their own.

11 is where the dictionary crosses from "what geometry occupies" (01–10) to
"which way, how much, how it changes" (11–16).

## Free vs bound: separated in the data layer, not only in the renderer

| kind | carries | identity |
|---|---|---|
| `FREE_VECTOR` | (V, v) | translation-invariant; the arrow's tail is a `DISPLAY_ANCHOR`, not part of the object |
| `BOUND_VECTOR` | (P, v) | tied to P; tip is Q = P + v, and (P, v) ≠ (P′, v) for P ≠ P′ |

12 Vector Field is literally F : P ↦ v_P, so this distinction is a hard
requirement there, not a nicety here.

## Point, position vector, displacement stay apart

P ∈ A (affine points), v ∈ V. `P + v = Q` and `Q − P = v` are legal;
**P + Q is not** — `VECTOR_TYPE_MISMATCH`.

## Basis is required, and dimension is two different things

`dim V = 3` is the space's dimension; (vₓ, v_y, v_z) is a representation in a
3D basis. Given `dim V = 3`, an input of (1, 2) is refused
`VECTOR_COMPONENT_DIMENSION_MISMATCH` — never quietly padded to (1, 2, 0)
unless an embedding ℝ² ↪ ℝ³ was explicitly declared.

## The zero vector is valid

0 = (0,0,0) is a legal vector with ‖0‖ = 0. What does not exist is its
direction:

    zero vector        VALID
    direction(zero)    REJECT   VECTOR_ZERO_DIRECTION_UNDEFINED
    normalize(zero)    REJECT   VECTOR_NORMALIZE_ZERO

(GPT flagged that any figure placing the zero vector under "Invalid" is wrong.)

## Units: supported, never required

Pure geometry v = (2,1,3) is legal. A physical binding v = (2,1,3) m/s is also
legal. The data layer reserves `physical_dimension` and `unit`, but UNIT
BINDING v0.1 is **not** in 11's freeze gate — an unratified binding rule must
not block a pure-geometry primitive. Within one vector, all components must
share one physical dimension: (2 m, 3 s, 4 m) is `VECTOR_UNIT_DIMENSION_MISMATCH`.

## Norm, and what 11 actually claims

11 is a **Euclidean 3D visualization primitive**. The Euclidean norm belongs
to that metric layer; a general vector space carries no norm, and 11 does not
claim otherwise.

v1.0 operations: u+v, u−v, λv, ‖v‖, v̂, and the dot product (the Euclidean
metric is explicit). **Cross product is a supported operation, not part of
Vector identity** — it depends on oriented 3D Euclidean structure and is not a
general vector-space operation.

## Rejection reasons (fixed names)

| code | condition |
|---|---|
| `VECTOR_COMPONENT_NON_FINITE` | any component NaN or ±∞ |
| `VECTOR_COMPONENT_DIMENSION_MISMATCH` | component count ≠ declared dimension |
| `VECTOR_COMPONENTS_WITHOUT_BASIS` | components claimed as a vector with no basis/frame |
| `VECTOR_BASIS_DIMENSION_MISMATCH` | basis dimension ≠ vector dimension |
| `VECTOR_BASIS_DEGENERATE` | basis vectors linearly dependent |
| `VECTOR_NORMALIZE_ZERO` | normalizing the zero vector |
| `VECTOR_ZERO_DIRECTION_UNDEFINED` | asking the zero vector's direction |
| `VECTOR_TYPE_MISMATCH` | a point used as a vector, or an illegal affine operation |
| `VECTOR_BOUND_POINT_INVALID` | a bound vector's point missing, non-finite or wrong dimension |
| `VECTOR_UNIT_DIMENSION_MISMATCH` | components' physical dimensions disagree |
| `VECTOR_OPERATION_SPACE_MISMATCH` | operating across spaces/frames with no legal transform |
| `VECTOR_FRAME_TRANSFORM_INVALID` | frame transform non-finite, wrong dimension or unusable |

Each gets one single-fault specimen plus guard ablation. GPT restated the rule
in the form we need it: **do not test NON_FINITE and DIMENSION_MISMATCH with
one (NaN, 1) specimen.**

## Hand-computable witnesses (required before freezing)

With the standard orthonormal basis B = (e_x, e_y, e_z):

    v = (3, 4, 0)        ‖v‖ = 5
    v̂ = (3/5, 4/5, 0)
    P = (1, 2, 3)        P + v = (4, 6, 3)

    u = (1, 0, 0)        u·v = 1(3) + 0(4) + 0(0) = 3
    ‖u‖ = 1              cos θ = (u·v)/(‖u‖‖v‖) = 3/5

The angle is carried along on purpose: it makes the dot product cross-checkable
against the magnitude–angle relation, rather than only "the code printed 3".

    u × v = 4 e_z        in the right-handed standard frame

**Correction, mine:** GPT wrote this witness as u × v = e_z. With u = (1,0,0)
and v = (3,4,0) the product is (0, 0, 4) — the direction is e_z, the magnitude
is 4 = ‖u‖‖v‖ sin θ = 1 · 5 · (4/5). The test uses 4 e_z. A witness whose job
is to be hand-computable has to be right in the magnitude too, which is the
whole reason we write them down before the code.

Basis witness — the one that stops "components = geometry":

    B′ = (e_y, e_x, e_z)
    the same geometric vector:  [v]_B = (3,4,0)   [v]_B′ = (4,3,0)

after transforming both back to the world frame, the two arrows must coincide
exactly.

**Raised by me, confirmed by GPT 2026-09-25.** B′ swaps two basis vectors, so
it is *left-handed*: det[B′] = −det[B]. The witness is correct, and it is
precisely why "components are not the vector" has to be locked — a cross
product computed from components alone flips sign between B and B′.

GPT's ruling, which is narrower than my first draft and is the one implemented:

- the cross product **is** offered in v1.0, but as an optional derived
  operation, never part of Vector identity;
- a **left-handed frame is perfectly legal** and is not refused. Only an
  **unknown orientation** is refused, as
  `VECTOR_CROSS_REQUIRES_ORIENTED_FRAME`;
- a frame that declares LEFT_HANDED must be handled by that frame's own
  orientation convention — the code must not quietly assume right-handed.

      cross product = metric + 3D + orientation-dependent operation

The cross witness must compare the **geometric result after transforming back
to a common frame**, never the component triples. GPT's words: this is what
catches the bug where the code has been silently using the right-handed
component formula all along.

## Projection is a visibility boundary, not a rejection

Under orthographic projection along a unit viewing direction d̂:

    v_proj = v − (v·d̂) d̂

If v ∥ d̂ then ‖v_proj‖ = 0 and the arrow degenerates to a point on screen.
This is **not** an invalid vector — mark it `PROJECTION_DEGENERATE_POINT`, the
same species of thing as 05 Cone's silhouette generators. Foreshortening
(0 < ‖v_proj‖ < ‖v‖) never rewrites ‖v‖.

## Arrow scale is renderer-only, and the two lengths are stored apart

Any arrowScale (0.5, 1, 10, 10⁶) changes the glyph and nothing else — not v,
not ‖v‖, not v̂, not P + v. GPT asks for two separate stored fields:

    geometryMagnitude      the vector's own magnitude
    glyphLength            what is drawn

so that when 12 Vector Field normalizes glyph lengths to stop arrows
overlapping, it cannot normalize the data along with them.

## Dimensionless tolerance

Never `if length < 0.000001 → zero`. If a numerical zero must be judged, it is
judged relative to a declared reference scale, e.g. η = ‖v‖ / max(L_ref, ‖v‖),
or via a condition number / normalized residual. And: **exact (0,0,0) and
numerically-near-zero are two different problems** — v1.0 uses exact zero
wherever the input is exact, and a tolerance policy only where floating-point
computation produced a residual.

## Acceptance gates (19)

| # | gate |
|---|---|
| V01 | all components finite |
| V02 | declared dimension exact — no padding, no truncation |
| V03 | bare components do not become a vector without a basis |
| V04 | basis has the right dimension and is non-degenerate |
| V05 | free vector keeps identity under anchor translation; bound vector does not under a change of P |
| V06 | P+v and Q−P legal; P+Q refused |
| V07 | zero vector valid, ‖0‖ = 0 |
| V08 | zero direction / normalization refused exactly |
| V09 | Euclidean norm witness (3,4,0) → 5 |
| V10 | normalization witness (3,4,0) → (3/5,4/5,0) |
| V11 | arithmetic witnesses hand-checked |
| V12 | bound endpoint witness P=(1,2,3), v=(3,4,0) → Q=(4,6,3) |
| V13 | basis invariance — different components, same arrow in world frame |
| V14 | pure geometry legal; declared physical dimensions consistent; mixed refused |
| V15 | projection agrees with an independent analytic computation |
| V16 | projection degeneracy is a point on screen, not a rejection |
| V17 | no rendering parameter changes the geometry payload |
| V18 | single-fault mutation + ablation on every guard; dimensionless thresholds hold across 1e-6 … 1e7 |
| V19 | oriented cross-product guard: unknown orientation refused; a declared left-handed frame is legal and handled by its own convention; witnesses on both handednesses compare the geometric result in a common frame, not components |

## GPT's freeze criterion

> 11 Vector 不只是「箭頭畫對了」；而是 PCS 已經能證明自己知道「箭頭只是向量的一種表示」。

The five separations 11 must lock so that 12 does not inherit a mess:

    Point ≠ Vector · Free ≠ Bound · Basis ≠ Vector
    Components ≠ Geometry · Magnitude ≠ Glyph Length

## What the acceptance run found that the tests could not

Both failures were visible only because a person was looking:

- **11.1** — a vector of length 5 ran off a stage whose grid is 1.5, taking
  the component staircase with it. The one thing this entry exists to show was
  off screen. Every automated check passed: none of them knows how big the
  canvas is. Fixed by fitting the drawn scene to the stage, which is a view
  parameter and reaches no geometry.
- **11.6** — the along-view specimen was rebuilt from the camera each frame,
  so it was parallel to the view by construction and orbiting could never
  bring it back. The test asserted "parallel ⇒ degenerate", which was true and
  useless; what the gate claims is that the degeneracy belongs to the *view*,
  and that needs the vector to come back. Fixed by capturing the direction
  once, and 11.6b now records the orbit as its own step.

The rule this adds to `primitive-test-rules.md`: **a guard that can only be
satisfied by construction proves nothing.** If a specimen is built from the
same quantity the check reads, the check cannot fail, and it is not evidence.
