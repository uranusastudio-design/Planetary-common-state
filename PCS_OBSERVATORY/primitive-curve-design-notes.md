# 07 3D Curve — design notes before building

Status: **FROZEN v1.0** — accepted by Alvin 2026-09-23 (7.1–7.9 run in his
Chrome with the tab in front, all PASS).

Source: a GPT consultation on 2026-09-22, reviewed here.

## The change of kind

06 is an unordered set of points. 07 is the first primitive with order and
one-dimensional continuity. Order is not time.

    r(t) = (x(t), y(t), z(t)),  t ∈ I ⊂ ℝ

`t` is a parameter. Unless the source declares t = time (with a time scale),
it has no seconds, speed or motion: **a parameterised curve is not a
trajectory** (that is entry 15). Reparameterising a curve must not change its
geometric image; r′(u) is a parameter derivative, not a velocity.

## Two representations, never merged

| representation | what it is |
|---|---|
| `ANALYTIC_CURVE` | a known r(t); derivatives analytic or numerical |
| `POLYLINE` | an ordered list p₀ … pₙ joined by segments |

A polyline sampled from r(t) is an approximation of it, not the curve.
A point cloud is never ordered into a curve by the software: the same points
admit many curves. Point clouds have no adjacency; curves do.

## Arc length — two quantities

Analytic: L = ∫ ‖r′(t)‖ dt. Polyline: L_P = Σ ‖p_{i+1} − p_i‖. A sampled
polyline's length is an approximation of the analytic length and is never
labelled as it.

## The Frenet frame and where it is refused

| situation | T | N | B | κ | τ |
|---|---|---|---|---|---|
| regular, curved | ✓ | ✓ | ✓ | ✓ | defined |
| straight stretch, κ = 0 | ✓ | ✕ | ✕ | 0 | undefined |
| r′(t) = 0 | ✕ | ✕ | ✕ | undefined | ✕ |
| cusp / non-regular point | ✕ | ✕ | ✕ | ✕ | ✕ |
| polyline segment interior | segment direction | ✕ | ✕ | not smooth κ | ✕ |
| polyline vertex | left and right tangents may differ | ✕ | ✕ | ✕ | ✕ |

κ = ‖r′ × r″‖ / ‖r′‖³; κ = 0 is a valid curve with no unique N or B — the
same rule as the cone's normal and the point cloud's principal axes: when it
is not unique, it is not claimed. A tangent at r′ = 0 is never filled in from
neighbouring points. τ is not forced to 0 where its denominator vanishes. A
discrete curvature, if ever wanted, is a separately named method.

## Closed curves and self-intersection

`CLOSED_POSITIONALLY` (r(a) = r(b)) is distinct from `SMOOTHLY_CLOSED`
(derivatives also match at the seam). Self-intersection — r(t₁) = r(t₂) with
t₁ ≠ t₂ — is valid and never deduplicated: one position, two parameter
locations. (Unlike a point cloud's duplicates, these are two places on one
curve.)

## Acceptance gates

1. Representation: analytic curve and ordered polyline kept apart.
2. Ordering: a polyline keeps the source order; no nearest-neighbour sorting.
3. Arc length: analytic integral and polyline sum kept apart.
4. Regularity: at r′ = 0 no Frenet frame.
5. κ = 0: the curve is valid; T may exist, N and B are not claimed.
6. Torsion domain: a vanishing denominator is not written as τ = 0.
7. Polyline vertices do not pose as a smooth Frenet frame.
8. Closed and self-intersecting curves are valid; self-intersections kept.
9. Parameter ≠ time: without time metadata, no trajectory or velocity wording.
10. Projection and rendering: line width and colour never change the geometry.

Invariant: *changing a valid parameterisation must not change the curve's
image.*

## Binding

    DATA
     ├── coordinate roles  x / y / z
     ├── unit metadata
     ├── coordinate system
     ├── attributes
     └── topology semantics
          ├── NONE     → Point Cloud
          └── ORDERED  → Curve / Polyline

Coordinates + relations = different geometry. A CSV's row order is not a
geometric order unless something declares it: a t / parameter / sequence /
index column, a source sentence ("the points are ordered"), or the reader's
explicit choice. File order ≠ geometric order unless declared.

Sequence recommended by the consultation, and followed: bind CSV → Point
Cloud now (it must not use row order to build any topology), then add the
ordered binding CSV → Polyline once 07 exists.

## Additions from the scope review (GPT, 2026-09-22) — agreed

v1.0 scope as proposed is enough: ANALYTIC_CURVE (helix, circle, line
segment, one curve with a cusp) and POLYLINE kept apart; two arc lengths;
the Frenet refusal table; POSITIONALLY / SMOOTHLY closed; self-intersections
kept; parameter ≠ time. Three additions:

1. **Reparameterisation invariance is tested.** The same regular curve under
   different monotone parameterisations gives the same image, arc length, κ
   and τ. Parameterisation is not geometry.
2. **An `index` column is not a geometric order by name.** A CSV becomes a
   POLYLINE only when metadata, the paper, or the reader declares the order.
   `t` is an ordering parameter unless the source declares it is time.
3. **Scale-aware thresholds for T and τ, never a fixed constant.** With
   v = ‖r′‖ and c = ‖r′ × r″‖: v ≤ ε_v ⇒ NON_REGULAR, T undefined;
   c ≤ ε_c ⇒ τ = UNDEFINED (not 0). ε_v, ε_c are relative, built from the
   derivative norms / a characteristic length and machine precision — or
   the test is done in normalised working coordinates, leaving the geometry
   unchanged. Near-degenerate family r_ε(t) = (t, εt², ε²t³), ε → 0: as the
   conditioning crosses the threshold the result switches stably to
   `TORSION_UNDEFINED_NEAR_ZERO_CURVATURE` and never emits a huge τ.

Principle: mathematically a zero denominator is undefined; numerically an
ill-conditioned one refuses a reliable τ — the same rule as repeated
eigenvalues for the point cloud.
