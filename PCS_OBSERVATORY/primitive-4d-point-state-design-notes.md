# 17 — 4D Point / State — Canonical Specification v1.0

Source: GPT, 2026-09-27, saved verbatim.

The format experiment is settled here. 15 and 16 were damaged because GPT's file
tool converted its own *rendered* answer through pandoc, so anything the
rendering had not treated as math came out mangled — `.md` into ``\$ `\text{…}` \$``
and `.tex` into `\texttt{\textbackslash{}boxed{…}}` twice over. The fix was not
a different output format. It was asking GPT to write the math as plain text
`$...$` in the answer itself, which it did here. This file is that answer; the
only processing is that the page's typeset duplicates were dropped in favour of
the plain form GPT wrote beside them.

GPT declined to emit a file, on the grounds that regenerating seventy-odd
sections risks drift and it has no verbatim-copy path. That was the right
refusal, and its own answer is the canonical source.

Status: spec and schematic received; module, tests and renderer written. Page,
deployment and acceptance still to do.


## Schematic appendix

Twelve panels in `primitive-specs-raw/17-4d-point-state-illustrative-diagrams.pdf`,
redrawn by GPT against this text rather than generated to look like it. Its own
note on the file: *程式重畫的技術示意圖，不是 AI 生成圖；共 2 頁，已實際重新渲染檢查.*

| Panel | What it fixes in place |
| --- | --- |
| A | One source state, two coordinate selections, two different 3D pictures — and the state does not change |
| B | X = (1,2,3,4) and Y = (1,2,3,9) both land on (1,2,3): projected equality ≠ source equality |
| C | Three states differing only in q₄ map to one visible point — hidden, not absent |
| D | q₄ as colour is `PCS_REPRESENTATION`; the object is not that colour |
| E | The canonical heterogeneous state (1 m, 2 m, 3 m, 300 K) is not a Euclidean ℝ⁴ point |
| F | Camera rotation changes the view; a projection change changes the 4D→3D map itself |
| G | Preserve → project → render, in that order |
| H | TIME vs PARAMETER vs UNKNOWN: coordinate position decides nothing |
| I | A missing q₄ is `PARTIAL`, never (1,2,3,0) |
| J | Coordinates ≠ metric; without one, `MISSING_METRIC` |
| K | The projection matrix is representation metadata; changing P does not mutate X |
| L | The chain back: source → semantics → admission → 4D→3D map → camera → screen |

One correction was needed and made. The first version of panel E used
(kg, kg, kg, K) — three masses and a temperature. That proves the same point,
but §51.7's canonical example is (1 m, 2 m, 3 m, 300 K), and the module and its
tests follow the text. GPT redrew E to match before producing the PDF.

---

Status: FROZEN v1.0 — 2026-09-27
Primitive / Layer ID: 17
Canonical Name: 4D Point / State
Stage: 4D Representation Layer
Prerequisite: 3D Primitive Dictionary 01–16 FROZEN v1.0
Freeze Authority: Alvin

Core transition: 3D primitives are complete. Primitive 17 begins representation
of objects whose full declared state cannot be preserved by a 3D spatial
representation alone.

## 1. Purpose

Primitive 17 introduces the smallest object in the 4D Representation Layer:

$$X = (q_1, q_2, q_3, q_4)$$

with $X \in M^4$, where the four coordinates are independent declared
coordinates of the source object or state.

The canonical Euclidean special case is:

$$X = (x_1, x_2, x_3, x_4) \in R^4$$

The purpose of Primitive 17 is not to make a visually convincing picture of four
dimensions. Its purpose is to preserve a four-coordinate identity before any
coordinate is selected, fixed, sliced, encoded, animated, or projected for human
viewing.

Core invariant:

    4D Identity != 3D Projection

If $\pi : M^4 \to M^3$ then generally $X \neq \pi(X)$ as represented
mathematical identities. The projected object is a representation of $X$, not a
replacement for $X$.

## 2. Why Point / State Comes First

The 3D dictionary began with spatial primitives and eventually reached
relational and dynamic objects. The 4D layer must begin more conservatively.

Before defining a 4D vector, trajectory, field, hypersurface, or nD projection,
PCS must first answer:

> What does it mean for one object to possess four independent coordinates, and
> what information is lost when that object is shown in three dimensions?

Primitive 17 therefore establishes the coordinate, semantic-role,
dimensionality, projection, and provenance contracts required by all later
higher-dimensional objects. It is intentionally minimal.

No 4D topology, 4D field dynamics, spacetime geometry, or arbitrary nD
machinery is required to establish Primitive 17.

## 3. Canonical Mathematical Object

The minimum canonical object is an ordered 4-tuple:

$$X = (q_1, q_2, q_3, q_4)$$

Order is part of the coordinate representation. In a declared coordinate system
$C$:

$$[X]_C = (q_1, q_2, q_3, q_4)$$

A change of coordinates may produce a different tuple:

$$[X]_{C'} = (q_1', q_2', q_3', q_4')$$

without changing the underlying state identity, provided the coordinate
transformation is declared and valid. Therefore:

    Coordinate tuple != underlying state identity

but the tuple may be the available representation of that state. Primitive 17
must preserve this distinction.

## 4. Point vs State

The words Point and State are related but not interchangeable.

A **4D Point** is primarily a mathematical coordinate object: $X \in M^4$.

A **4D State** is an object whose four coordinates collectively encode a
declared state.

For example $X = (x, y, z, t)$ may represent a spacetime event if the fourth
coordinate is explicitly declared as time. But $X = (x, y, z, T)$ could instead
represent three spatial coordinates plus temperature. Likewise
$X = (q_1, q_2, q_3, \lambda)$ may use a parameter $\lambda$ as the fourth
coordinate.

Therefore: 4D Point does not imply spacetime event, and 4D State does not imply
four spatial dimensions. The semantic meaning of every coordinate must be
declared or remain unknown.

## 5. Fourth Coordinate Is Not Time by Default

This is a mandatory invariant. Given $X = (x_1, x_2, x_3, x_4)$, PCS must not
infer $x_4 = t$ unless source evidence or an explicit declaration establishes
that semantic role.

The fourth coordinate may represent time, parameter, phase, temperature,
energy, concentration, scale, state variable, another spatial coordinate, or
another source-defined quantity.

If its role is not known, `semantic_role: UNKNOWN` is valid. PCS must not fill
the gap merely because a four-coordinate object resembles common spacetime
notation.

## 6. Coordinate Record

Every coordinate should support a record conceptually equivalent to:

| Field | Meaning |
| --- | --- |
| `index` | Coordinate position 1–4 |
| `symbol` | Source or canonical symbol |
| `value` | Coordinate value |
| `unit` | Unit if applicable |
| `semantic_role` | SPACE / TIME / PARAMETER / STATE_VARIABLE / PHASE / SCALE / OTHER / UNKNOWN |
| `frame` | Coordinate/reference frame if applicable |
| `origin` | Declared origin if applicable |
| `scale` | Coordinate scale if applicable |
| `provenance` | Source of the coordinate value/meaning |
| `uncertainty` | Optional uncertainty |
| `periodicity` | Whether coordinate is periodic if declared |
| `display_encoding` | Optional representation encoding; never identity evidence |

Missing metadata must remain missing or UNKNOWN. Display choices must not
back-propagate into semantic identity.

## 7. Semantic Role Contract

The coordinate role answers: *what does this coordinate mean in the declared
object?* It does not answer: *where should it appear on screen?*

For $X = (x, y, z, t)$ a source may declare:

| Coordinate | Semantic role |
| --- | --- |
| $x$ | SPACE |
| $y$ | SPACE |
| $z$ | SPACE |
| $t$ | TIME |

But a viewer may encode $t$ using animation, color, slider position, labels,
slices, or another visual channel. None of those visual choices changes
`semantic_role = TIME`.

Likewise, assigning a coordinate to the vertical screen axis does not prove that
it is spatial. Therefore:

    Semantic role != Display channel

## 8. Dimensional Contract

Primitive 17 must distinguish at least:

| Dimension field | Meaning |
| --- | --- |
| `source_coordinate_count` | Number of coordinates supplied by source |
| `ambient_dimension` | Dimension of declared ambient space |
| `object_dimension` | Dimension of the point/state object itself where mathematically applicable |
| `representation_dimension` | Dimension of the current rendered representation |
| `screen_dimension` | Final display dimension, normally 2 |

For a point in $R^4$, `ambient_dimension = 4` while the point itself is a
zero-dimensional geometric object: $\dim\{X\} = 0$.

These must not be collapsed. A 4D point means a point embedded or represented in
a four-dimensional ambient coordinate space, not a geometrically
four-dimensional point. This distinction is mandatory.

## 9. 4D Does Not Mean Four Spatial Dimensions

A four-coordinate state can have different signatures of semantic roles:
$(x, y, z, w)$ with four spatial coordinates, $(x, y, z, t)$ with three spatial
and one temporal, or $(x, y, z, \lambda)$ with three spatial and one parameter.

These may all have `source_coordinate_count = 4` but they do not have the same
semantics. Therefore:

    Coordinate count != semantic dimensional interpretation
    4D != spacetime by default

## 10. Units

Coordinates may have identical or different units. For $X = (x, y, z, w)$ all
four might use metres. For $X = (x, y, z, t)$ the first three might use metres
while $t$ uses seconds.

PCS must not numerically treat heterogeneous coordinates as directly comparable
distances unless a declared mathematical model supplies the required metric or
conversion. In particular, PCS must not silently compute

$$\sqrt{x^2 + y^2 + z^2 + t^2}$$

as a physically meaningful distance merely because four numerical values exist.
The formula is valid as a Euclidean norm only when the coordinate space and
metric justify it. Therefore:

    Tuple availability != metric availability

## 11. Metric Is Not Assumed

Primitive 17 requires coordinates. It does not automatically require a metric.

Given $X \in M^4$, PCS must not assume that $M^4$ carries the standard Euclidean
metric. If a metric $g$ is explicitly declared, metric-dependent operations may
use it according to the relevant later contract.

Without such declaration, PCS may preserve coordinate values but must not invent
metric claims such as distance, angle, orthogonality, magnitude, causal
interval, or nearest point. Therefore:

    Coordinates != Metric

## 12. Coordinate System and Frame

A coordinate tuple is meaningful relative to a coordinate system or frame when
such a frame is required by the source. PCS should preserve
`coordinate_system`, `reference_frame`, `origin`, `axis_order`, `handedness`,
`units` and `transform_provenance` when applicable.

Two identical numerical tuples in different frames are not automatically the
same represented state. For example $[X]_A = (1,2,3,4)$ and $[Y]_B = (1,2,3,4)$
do not establish $X = Y$ unless the relation between frames $A$ and $B$ is
known.

## 13. Coordinate Transformation

If a valid transformation $F : M^4 \to N^4$ is declared, then $X' = F(X)$ may
represent the same underlying state in another coordinate system. PCS must
record the transformation provenance.

A coordinate transformation must not silently become a projection. A
transformation preserving four independent coordinates is conceptually different
from $\pi : M^4 \to M^3$, which reduces representation dimension and generally
loses information. Therefore:

    Coordinate transform != Dimensional projection

## 14. Projection Contract

A 4D object cannot be directly displayed on an ordinary 2D screen without a
representation map. A common intermediate operation is $\pi : M^4 \to M^3$
followed by ordinary rendering $\rho : M^3 \to R^2$. The visible result is
$\rho(\pi(X))$, not $X$ itself.

The representation pipeline is:

```
4D Identity
->
Declared Coordinate State
->
Dimension Selection / Encoding / Projection
->
3D Representation
->
2D Screen
```

At no point may PCS relabel the final screen object as the complete original 4D
identity.

## 15. Projection Information Loss

Consider $\pi(x_1, x_2, x_3, x_4) = (x_1, x_2, x_3)$. Then $X = (1,2,3,4)$ and
$Y = (1,2,3,9)$ satisfy $\pi(X) = \pi(Y) = (1,2,3)$ even though $X \neq Y$.

This is the canonical information-loss witness for Primitive 17. It establishes:

    Same 3D projection != Same 4D state

PCS must retain enough source-state information to distinguish $X$ and $Y$ even
when their visible projections overlap exactly.

## 16. Projection Collision

A projection collision occurs when distinct source states map to the same
displayed lower-dimensional representation. Formally, for distinct $X \neq Y$,
if $\pi(X) = \pi(Y)$ then the representation is non-injective at those states.

This is not an error in the source geometry. It is a property of the projection.

PCS must not merge source identities merely because their projected
representations coincide. If relevant to the viewer, the representation should
expose that multiple source states occupy the same projected location.

## 17. Coordinate Selection

A viewer may select three coordinates from four, for example
$P_{123}(X) = (q_1, q_2, q_3)$ or $P_{124}(X) = (q_1, q_2, q_4)$. These are
different views of the same 4D state.

PCS must preserve which coordinates were selected. A displayed 3D axis must
therefore carry coordinate provenance. A viewer labeled simply X / Y / Z is
insufficient when the actual selected dimensions are arbitrary coordinates. The
viewer should be able to establish, for example:

```
display_axis_1 <- q1
display_axis_2 <- q2
display_axis_3 <- q4
hidden_coordinate <- q3
```

## 18. Fixed Coordinate / Slice

Another representation may fix one coordinate, $q_4 = c$, and inspect the
resulting three-coordinate subset. For a single point, the state either
satisfies the slice condition or does not. For later higher-dimensional objects
this becomes a true 3D slice through a 4D object.

Primitive 17 establishes only the semantic distinction:

    Fixing a coordinate != deleting a coordinate

The condition $q_4 = c$ must remain part of the representation provenance.

## 19. Hidden Coordinate

A hidden coordinate remains part of the source state. If $q_4$ is omitted from
the visible geometry, PCS must not behave as though the source object had only
three coordinates.

The state remains $X = (q_1, q_2, q_3, q_4)$ while the visible representation
may be $P_{123}(X)$. Therefore:

    Hidden != Absent
    Not displayed != Not part of identity

## 20. Encoded Coordinate

Instead of dropping $q_4$, a representation may encode it using a non-spatial
visual channel: color, opacity, marker size, glyph shape, label, animation, or
another explicitly declared encoding. But:

    Encoded coordinate != Spatial coordinate

Mapping $q_4$ to color does not transform the fourth coordinate into a physical
color property of the source object. The representation must record:

```
source_coordinate: q4
encoding_channel: COLOR
encoding_function: declared mapping
status: PCS_REPRESENTATION
```

The color is representational metadata unless source evidence independently
establishes physical color.

## 21. Time Encoding

If and only if a coordinate is declared `semantic_role = TIME`, PCS may
represent it through animation or temporal controls. For $X = (x, y, z, t)$ a
viewer may display $(x, y, z)$ at a selected $t$. However:

    Playback time != Source time

The viewer's animation clock is a representation control. It must not overwrite
or redefine the source coordinate $t$. This continues the distinction already
established by Primitive 15 Trajectory.

## 22. State vs Trajectory

Primitive 17 must remain distinct from Primitive 15. A single state
$X = (x, y, z, t)$ is not automatically a trajectory. A trajectory requires an
ordered family or mapping such as $r : I \to R^3$, or equivalently a collection
of states related by the trajectory parameter.

One 4D event/state does not imply motion. Therefore:

    4D Point / State != Trajectory

Likewise, multiple unrelated 4D states do not automatically form a trajectory.
Ordering and relation must be established.

## 23. State vs Vector

A coordinate tuple locating a state is not automatically a vector. Given
$X = (q_1, q_2, q_3, q_4)$, PCS must not infer vector semantics such as
direction, magnitude, tangent, displacement, or force. Those require an
appropriate vector-space or tangent-space contract. Therefore:

    4D Coordinate Tuple != 4D Vector

This distinction must be preserved before Primitive 18 is introduced.

## 24. State vs Field

A single state does not define a field. A field requires an assignment over a
domain: $F : M \to V$ is structurally different from $X \in M^4$. Therefore:

    4D State != 4D Field

Primitive 17 must not infer domain-wide structure from isolated state samples.

## 25. Point Set vs Single Point

A collection $S = \{X_1, X_2, \ldots, X_n\}$ with each $X_i \in M^4$ is a set of
4D states. It is not automatically a 4D curve, trajectory, surface, volume,
field, cluster, probability distribution, or manifold. Those structures require
additional relations or evidence.

Primitive 17 may display multiple states for comparison, but the representation
must preserve their independent identities unless a relation is declared.

## 26. Source Identity

Each 4D state should have a stable source identity independent of its current
projection. Conceptually:

```
state_id
source_coordinates
coordinate_metadata
semantic_roles
source_provenance
representation_history
```

Changing the selected 3D projection must not create a new source state.
Likewise, two source states must not collapse into one identity because a
projection maps them to the same point.

## 27. Provenance Classes

| Provenance | Meaning |
| --- | --- |
| `SOURCE_STATED` | Four-coordinate state explicitly supplied by source |
| `SOURCE_DERIVED` | State derived according to a source-defined operation |
| `PCS_DERIVED` | PCS mathematically derives the state from admitted data |
| `MODEL_INFERENCE` | Model proposes coordinate/state interpretation |
| `PCS_REPRESENTATION` | Display-only transformation or encoding |
| `UNKNOWN_PROVENANCE` | Provenance cannot be established |

`MODEL_INFERENCE` must not silently become `SOURCE_STATED`.
`PCS_REPRESENTATION` must not silently become source geometry.

## 28. Missing Coordinates

A four-coordinate schema with one missing value is not automatically a valid
complete 4D point. For example $X = (1, 2, 3, ?)$ must preserve the missing
coordinate. PCS must not silently substitute $q_4 = 0$ unless zero is explicitly
justified.

Depending on context the object may be represented as:

```
coordinate_completeness: PARTIAL
buildability: PARTIAL / NOT_BUILDABLE
```

A partial state may still be semantically valid as a record. Therefore:

    Incomplete != Invalid identity

but:

    Incomplete may be insufficient for a requested representation

## 29. Unknown Semantic Role

A coordinate may have a known numerical value but unknown meaning. For example
$X = (1.2, 4.5, 7.1, 0.37)$ does not establish what the fourth value
represents. PCS may preserve all four numbers while marking
`q4.semantic_role = UNKNOWN`. This is preferable to guessing.

Core epistemic invariant:

    UNKNOWN remains UNKNOWN

## 30. Periodic Coordinates

A coordinate may be periodic, for example $\theta \sim \theta + 2\pi$. If
periodicity is declared, PCS must preserve it. The values $\theta = 0$ and
$\theta = 2\pi$ may represent the same coordinate state under that declared
identification.

PCS must not infer periodicity merely from a symbol such as $\theta$. Likewise,
periodic wrapping used only for display must not alter source identity.

## 31. Coordinate Domains

Each coordinate may have a declared domain $q_i \in D_i$, so that the coordinate
space may be represented locally as $D_1 \times D_2 \times D_3 \times D_4$ where
appropriate.

Domains may be bounded, unbounded, discrete, continuous, periodic,
categorical-with-numeric-encoding, or otherwise declared. Primitive 17 must not
assume $D_i = R$ for every coordinate.

The special notation $R^4$ is used only when all four coordinates genuinely
belong to a real four-dimensional coordinate space.

## 32. Heterogeneous State Space

Some state tuples combine quantities with different semantics and units. For
example $X = (x, y, z, T)$ may be useful as a four-coordinate state record
without defining a geometric Euclidean $R^4$ in which rotations mixing $z$ and
$T$ are meaningful.

Therefore Primitive 17 must distinguish `FOUR_COORDINATE_STATE` from the
stronger claim `EUCLIDEAN_R4_POINT`. This distinction is mandatory. A four-value
tuple alone does not authorize arbitrary 4D Euclidean geometry.

## 33. Representation Authority

Before rendering a four-coordinate state as a 4D-derived visualization, PCS must
know what representation is authorized. The authority chain remains:

```
Source
->
Semantic Identity
->
Coordinate Semantics
->
Buildability
->
Representation Admission
->
Projection / Encoding
->
Render
```

The frozen Semantic Binding / Representation Authority invariant continues to
apply: **NO ADMISSION -> NO DRAW**. Primitive 17 does not bypass Phase 3B.

A renderer determines how an admitted representation is displayed. It does not
determine whether the source object is semantically a 4D state.

## 34. Minimum Buildability

A complete 4D point/state is buildable when PCS has four coordinate values or
valid coordinate representations, their ordering, sufficient coordinate-system
information for the requested operation, and an admitted representation path.

Semantic roles may remain UNKNOWN if the requested representation does not
require their interpretation. A generic four-coordinate table may be buildable
even when $q_4$ has unknown semantics. But a TIME_ANIMATION representation is
not buildable unless a temporal coordinate has been established.

Thus buildability is operation-dependent:

    Identity admitted != Every representation buildable

## 35. Representation Modes

| Mode | Purpose |
| --- | --- |
| `COORDINATE_RECORD` | Show all four coordinates directly |
| `SELECT_3_OF_4` | Select three coordinates as visible spatial axes |
| `FIX_ONE_COORDINATE` | Show state relative to a declared fixed-coordinate condition |
| `ENCODE_4TH` | Encode one coordinate using a non-spatial visual channel |
| `PROJECTION_4_TO_3` | Apply a declared 4D-to-3D projection |
| `COMPARE_PROJECTIONS` | Show multiple lower-dimensional views of the same state |
| `COLLISION_VIEW` | Reveal distinct states sharing a projected position |
| `PROVENANCE_VIEW` | Show source vs derived vs representational coordinate information |

Not every mode must be implemented in the first renderer. Unsupported modes must
return `REPRESENTATION_NOT_IMPLEMENTED`, not reinterpret the state.

## 36. Projection Types

| Projection type | Meaning |
| --- | --- |
| `COORDINATE_DROP` | Omit one coordinate |
| `COORDINATE_SELECT` | Select an ordered subset of coordinates |
| `LINEAR_PROJECTION` | Apply declared linear map |
| `CUSTOM_DECLARED` | Apply explicitly defined map |
| `NONE` | No geometric projection; coordinate/state record only |

A future nD Projection layer may generalize this machinery. Primitive 17 should
establish the contract without pretending to complete general projection theory.

## 37. Projection Matrix

Where a linear projection $P : R^4 \to R^3$ is used, it may be represented by a
$3 \times 4$ matrix with $X_{3D} = PX$, when the coordinate and metric
assumptions permit this operation.

The projection matrix is representation metadata. It does not redefine the
original source state. Changing $P$ changes the view, not $X$.

## 38. Projection Rank

For a linear projection $P : R^4 \to R^3$ the rank satisfies
$\mathrm{rank}(P) \le 3$. Therefore such a map cannot preserve all four
independent Euclidean coordinate degrees of freedom injectively over all of
$R^4$.

This is a mathematical reason information loss must be treated explicitly rather
than as a rendering accident. Primitive 17 does not need advanced rank analysis
in the UI, but the implementation must not imply that a generic 4D-to-3D
projection is lossless.

## 39. No Fake 4D Perspective

A 3D rendering that visually resembles common tesseract imagery is not evidence
that PCS has represented the source object's fourth coordinate correctly.

Primitive 17 must not use decorative nested cubes, arbitrary rotations,
perspective tricks, or color gradients as generic substitutes for missing 4D
semantics. A tesseract belongs to a later object-specific case if its geometry
is actually declared. Therefore:

    Looks 4D != Represents 4D identity

## 40. Camera Contract

The camera operates after the 4D-to-3D representation step:

$$X_{4D} \to X_{3D}^{\text{representation}} \to \text{camera} \to \text{screen}$$

The 3D camera must never be treated as performing the semantic 4D projection
implicitly. Camera rotation changes the view of the 3D representation. It does
not change the original 4D state or the declared 4D-to-3D projection. Thus:

    4D projection != 3D camera rotation

## 41. Display Scaling

A coordinate may require visual scaling to remain visible. If
$q_1, q_2, q_3 \sim 10^3$ while $q_4 \sim 10^{-6}$, a viewer may apply display
normalization. But normalization must be stored as representation metadata. The
displayed coordinate $q_4' = s\,q_4$ does not replace the source value $q_4$.

Display scaling must not alter source units or semantic identity.

## 42. Numerical Scale Mutation

Primitive 17 must be tested across wide coordinate magnitudes, at minimum
spanning approximately $10^{-6}$ to $10^7$ where numerically applicable.

The tests should detect fixed-epsilon assumptions, clipping, overflow,
underflow, display collapse, false coordinate equality, and projection
instability. As in Primitive 16, arbitrary world-space tolerances must not
silently become universal mathematical tolerances.

## 43. Equality

PCS should distinguish exact source identity, exact coordinate equality,
tolerance-based numerical equivalence, and projected equality. These are not
interchangeable.

$X \neq Y$ may coexist with $\pi(X) = \pi(Y)$. Likewise, two numerically close
tuples need not be the same source state. Projected equality must never be
promoted to source identity equality.

## 44. Representation Collision Is Not Deduplication

If $\pi(X) = \pi(Y)$ the renderer may place both at the same 3D location. The
system must preserve, where appropriate:

```
source_state_count = 2
projected_position_count = 1
```

A rendering optimization must not deduplicate $X$ and $Y$ into one source
object. This is a mandatory adversarial condition.

## 45. Uncertainty

If a coordinate has uncertainty $q_i \pm \sigma_i$, the uncertainty belongs to
the coordinate/state record. A later representation may visualize it, but the
visualization must not be confused with a new geometric dimension. Error-bar
length is not automatically a fifth coordinate.

Primitive 17 only preserves uncertainty metadata; it does not define a general
uncertainty geometry.

## 46. Source Time Systems

If a coordinate is temporal, Primitive 17 inherits the time-system caution
established by Primitive 15. A temporal coordinate should preserve, where
relevant: `value`, `unit`, `epoch`, `time_scale`, `origin`, `provenance`.

UTC, TAI, TT, TDB, simulation time, elapsed time, and arbitrary parameter time
must not be silently merged. The presence of a variable named `t` alone does not
establish any specific time system.

## 47. Synchronization Is Not Prediction

Where Primitive 17 is later used by PCS Deep Space or other synchronized
systems, a state aligned to a common epoch is a reconstructed or calibrated
state representation. It must not be relabeled as direct instantaneous
observation when propagation delay or reconstruction is involved. Likewise:

    Synchronization != Prediction

This is not required for every generic 4D point, but the contract must permit
this provenance distinction.

## 48. Rejection / Status Codes

| Code | Meaning |
| --- | --- |
| `MISSING_COORDINATE` | Required coordinate value absent |
| `INVALID_COORDINATE` | Coordinate value invalid for declared domain |
| `COORDINATE_COUNT_MISMATCH` | Declared 4D state does not contain required coordinate structure |
| `UNKNOWN_COORDINATE_ROLE` | Requested operation requires semantic role that is unknown |
| `UNIT_MISMATCH` | Requested operation requires compatible units but they are incompatible |
| `FRAME_MISMATCH` | Coordinates cannot be combined under current frame information |
| `MISSING_FRAME_TRANSFORM` | Required relation between frames is unavailable |
| `MISSING_METRIC` | Requested metric-dependent operation has no declared metric |
| `INVALID_PROJECTION` | Projection definition malformed or incompatible |
| `PROJECTION_DIMENSION_MISMATCH` | Projection input/output dimensions inconsistent |
| `PROJECTION_COLLISION` | Distinct source states coincide in projection; informational status where appropriate |
| `AMBIGUOUS_TIME_COORDINATE` | Temporal representation requested without established time coordinate |
| `REPRESENTATION_NOT_IMPLEMENTED` | Identity valid, requested representation unavailable |
| `INSUFFICIENT_EVIDENCE` | Semantic claim not adequately supported |
| `UNKNOWN` | Condition cannot be classified further |

A status that describes representation loss must not automatically mark the
source object invalid.

## 49. Rejection Message Contract

Messages must describe the actual failed condition. Valid, when temporal
semantics are missing:

```
Cannot animate this state because no coordinate has been established as TIME.
```

Not an adequate replacement, if the point itself is valid and only the requested
animation is unsupported:

```
Invalid 4D point.
```

Likewise `Two source states share the same 3D projection.` must not become
`Duplicate state removed.` This continues the lesson from Primitive 15.10.

## 50. Single-Defect Specimens

Every rejection guard must have a specimen differing from a valid control by one
relevant defect.

| Valid control | Single defect | Expected result |
| --- | --- | --- |
| Four coordinates present | Remove $q_4$ | `MISSING_COORDINATE` |
| Four-coordinate declaration | Supply five coordinates without matching schema | `COORDINATE_COUNT_MISMATCH` |
| Valid coordinate domain | Put one value outside declared domain | `INVALID_COORDINATE` |
| Declared TIME coordinate | Remove semantic role | `UNKNOWN_COORDINATE_ROLE` for time-only operation |
| Compatible units for requested metric operation | Change one required unit incompatibly | `UNIT_MISMATCH` |
| Same frame | Change one coordinate/frame without transform | `FRAME_MISMATCH` or `MISSING_FRAME_TRANSFORM` |
| Declared metric | Remove metric | `MISSING_METRIC` for metric-dependent operation |
| Valid $3 \times 4$ projection | Change matrix shape | `PROJECTION_DIMENSION_MISMATCH` |
| Implemented coordinate selection | Request unsupported representation | `REPRESENTATION_NOT_IMPLEMENTED` |
| Distinct projected positions | Change only hidden coordinate until projections coincide | `PROJECTION_COLLISION` without identity merge |

Each guard requires true code-level guard ablation. Repairing the input is not
guard ablation.

## 51. Mandatory Canonical Examples

### 51.1 Generic Euclidean 4D Point

$X = (1, 2, 3, 4) \in R^4$. No coordinate is assigned semantic meaning beyond
its declared Euclidean coordinate role. Expected: `ambient_dimension = 4`,
`coordinate_count = 4`, representation may select/project dimensions, no TIME
inference.

### 51.2 3D Space + Time State

$X = (10, 20, 30, 5)$ with explicit declarations `x: SPACE, m`, `y: SPACE, m`,
`z: SPACE, m`, `t: TIME, s`. Expected: TIME semantics admitted, time-aware
representation may be buildable, Euclidean 4D distance is not automatically
physically meaningful.

### 51.3 3D Space + Parameter

$X = (10, 20, 30, 0.4)$ with `q4.semantic_role = PARAMETER`. Expected: $q_4$
must not be interpreted as TIME; animation-by-time not admitted solely from
coordinate position.

### 51.4 Unknown Fourth Coordinate

$X = (10, 20, 30, 0.4)$ with no semantic evidence for $q_4$. Expected:
`q4.semantic_role = UNKNOWN`, four-coordinate state may remain valid,
time-specific representation not authorized.

### 51.5 Projection Collision

$X = (1,2,3,4)$ and $Y = (1,2,3,9)$ with
$P_{123}(X) = P_{123}(Y) = (1,2,3)$. Expected: $X$ and $Y$ remain distinct,
projected locations coincide, collision may be reported, no source
deduplication. **This is a mandatory visual and semantic witness.**

### 51.6 Coordinate Selection

For $X = (1,2,3,4)$ compare $P_{123}(X) = (1,2,3)$ and $P_{124}(X) = (1,2,4)$.
Expected: same source state, different representation, selected coordinate
mapping visible.

### 51.7 Heterogeneous State

$X = (1\,m,\ 2\,m,\ 3\,m,\ 300\,K)$. Expected: `FOUR_COORDINATE_STATE`, not
automatically `EUCLIDEAN_R4_POINT`, no arbitrary rotation mixing spatial axes
and temperature. **This is a mandatory adversarial witness against fake 4D
geometry.**

## 52. Mandatory Adversarial Cases

| Case | Forbidden failure |
| --- | --- |
| Fourth coordinate named `w` | Infer TIME |
| Fourth coordinate named `t` but no semantic declaration | Infer specific physical time system |
| $(x,y,z,T)$ with metres/metres/metres/kelvin | Treat as ordinary Euclidean 4D rotation space without authorization |
| $X \neq Y$ but same 3D projection | Merge identities |
| Coordinate hidden from view | Delete it from state identity |
| Color encodes $q_4$ | Claim source object is physically that color |
| Playback encodes TIME | Replace source time with playback clock |
| Camera rotates 3D view | Claim 4D projection changed |
| Projection matrix changes | Mutate source coordinates |
| Missing $q_4$ | Fill with zero silently |
| Unknown semantic role | Guess PARAMETER or TIME |
| Missing metric | Compute metric distance anyway |
| Different frames, same numeric tuple | Declare states identical |
| Projection collision | Treat as malformed source geometry |
| Very small/large coordinate scales | Collapse or clip silently |
| Point collection | Infer trajectory without ordering |
| One state | Infer vector or field |
| Tesseract-like visual | Claim valid 4D representation without matching identity |
| 3D projection looks spatially plausible | Treat visual plausibility as evidence |
| Rendered point lies at origin | Infer source state is 4D zero vector |

## 53. Acceptance Gates — Identity and Semantics

| Gate | Requirement |
| --- | --- |
| 17.1 | Four-coordinate state preserves ordered source coordinates |
| 17.2 | 4D Point and 4D State remain distinguishable concepts |
| 17.3 | Fourth coordinate is not TIME by default |
| 17.4 | Coordinate semantic roles remain explicit or UNKNOWN |
| 17.5 | Coordinate count does not imply semantic interpretation |
| 17.6 | Point ambient dimension and point intrinsic dimension are not collapsed |
| 17.7 | Four-coordinate heterogeneous state is not automatically Euclidean $R^4$ |
| 17.8 | Coordinates do not imply a metric |
| 17.9 | 4D State does not become Vector, Trajectory, or Field without evidence |

## 54. Acceptance Gates — Coordinate Integrity

| Gate | Requirement |
| --- | --- |
| 17.10 | Units preserved per coordinate |
| 17.11 | Frame/origin/axis ordering preserved where applicable |
| 17.12 | Missing coordinate is not silently zero-filled |
| 17.13 | Unknown semantic role remains UNKNOWN |
| 17.14 | Periodicity only applied when declared |
| 17.15 | Coordinate-domain violations are detected |
| 17.16 | Coordinate transforms remain distinct from projections |
| 17.17 | Display scaling never overwrites source values |

## 55. Acceptance Gates — Projection

| Gate | Requirement |
| --- | --- |
| 17.18 | 4D identity remains distinct from every 3D projection |
| 17.19 | Selected visible coordinates are explicitly recorded |
| 17.20 | Hidden coordinate remains part of source identity |
| 17.21 | Distinct states with identical projection remain distinct |
| 17.22 | Projection collision does not trigger source deduplication |
| 17.23 | Projection metadata is preserved |
| 17.24 | Changing projection changes representation, not source state |
| 17.25 | 3D camera operation remains distinct from 4D projection |
| 17.26 | Encoded fourth coordinate is identified as representation encoding |

## 56. Acceptance Gates — Buildability / Authority

| Gate | Requirement |
| --- | --- |
| 17.27 | Semantic identity and representation buildability remain distinct |
| 17.28 | Time-specific representation requires established TIME semantics |
| 17.29 | Metric-dependent operations require an admitted metric |
| 17.30 | Unsupported valid representations return `REPRESENTATION_NOT_IMPLEMENTED` |
| 17.31 | NO ADMISSION -> NO DRAW remains enforced |
| 17.32 | `MODEL_INFERENCE` cannot silently authorize source semantics |
| 17.33 | `PCS_REPRESENTATION` cannot overwrite source identity |
| 17.34 | Renderer decides HOW, not WHETHER semantic representation is authorized |

## 57. Acceptance Gates — Numerical / Adversarial

| Gate | Requirement |
| --- | --- |
| 17.35 | Scale mutation approximately $10^{-6}$ to $10^7$ remains stable |
| 17.36 | Projection matrix dimensional mismatch is rejected |
| 17.37 | Projection collision witness passes |
| 17.38 | Heterogeneous-unit witness does not become fake Euclidean 4D geometry |
| 17.39 | Every rejection guard has a single-defect specimen |
| 17.40 | Every rejection guard has true code-level ablation |
| 17.41 | Frozen 01–16 contracts remain unchanged |
| 17.42 | Full regression has zero failures; skips are explicitly listed as unverified |

## 58. Human-Visible Acceptance Gates

These gates concern representation truthfulness and must not be replaced by
automated tests.

| Gate | Requirement |
| --- | --- |
| 17.43 | Human can tell which three of four coordinates are currently visible |
| 17.44 | Human can distinguish hidden coordinate from absent coordinate |
| 17.45 | Two distinct 4D states with the same 3D projection can be inspected as two states rather than one |
| 17.46 | Changing projection visibly changes the view without implying source-state mutation |
| 17.47 | Encoded fourth coordinate is visibly labeled as an encoding, not intrinsic screen geometry |
| 17.48 | Heterogeneous state does not visually imply unsupported Euclidean 4D geometry |
| 17.49 | UNKNOWN coordinate semantics are visibly preserved rather than guessed |
| 17.50 | Rejection/status messages truthfully distinguish invalid identity, insufficient semantics, projection loss, and unimplemented representation |

**Automated tests do not substitute for gates 17.43–17.50.**

Agent execution reports may provide evidence for earlier gates, but human-only
gates must remain explicitly distinguishable in acceptance provenance.

## 59. Visual Acceptance Sequence

This section defines what the later acceptance page should eventually make
inspectable. It does not yet prescribe the final visual design.

| Sequence | Witness |
| --- | --- |
| 17.A | Generic $(q_1,q_2,q_3,q_4)$ coordinate record |
| 17.B | Select $q_1,q_2,q_3$ |
| 17.C | Select $q_1,q_2,q_4$ |
| 17.D | Same source state under two projections |
| 17.E | Two distinct states with identical $P_{123}$ projection |
| 17.F | Hidden $q_4$ shown explicitly as retained state data |
| 17.G | $q_4$ encoded by a non-spatial channel |
| 17.H | SPACE+SPACE+SPACE+TIME state |
| 17.I | SPACE+SPACE+SPACE+PARAMETER state |
| 17.J | Fourth coordinate semantic role UNKNOWN |
| 17.K | Heterogeneous units witness $(m, m, m, K)$ |
| 17.L | Missing coordinate rejection |
| 17.M | Invalid projection shape rejection |
| 17.N | Missing metric for metric-dependent request |
| 17.O | Scale mutation |
| 17.P | Provenance-sensitive status messages |

## 60. Registry Contract

```
id: POINT_STATE_4D
ordinal: 17
stage: FOUR_D_REPRESENTATION
identity: FOUR_COORDINATE_POINT_STATE
status: DRAFT_UNTIL_HUMAN_FREEZE

coordinate_count: 4

supports:
- ordered_coordinates
- per_coordinate_semantic_role
- per_coordinate_units
- per_coordinate_domain
- coordinate_frame_metadata
- unknown_semantics
- partial_state_status
- coordinate_selection
- fixed_coordinate_condition
- declared_4d_to_3d_projection
- nonspatial_coordinate_encoding
- projection_collision_preservation
- provenance_tracking

does_not_imply:
- time_as_fourth_coordinate
- four_spatial_dimensions
- euclidean_metric
- spacetime_metric
- vector_identity
- trajectory_identity
- field_identity
- manifold_structure
- physical_distance
- physical_color
- source_animation
- tesseract_geometry
- lossless_3d_projection
```

## 61. Interaction with Frozen 3D Dictionary

Primitive 17 may reuse frozen 3D primitives only as lower-dimensional
representations.

| Frozen primitive | Possible role under 17 |
| --- | --- |
| 01 Point-equivalent display infrastructure / point marker | Projected location of 4D state |
| 06 Point Cloud | Display of multiple projected 4D states where semantics permit |
| 11 Vector | Representation helper only when a true vector relation is separately established |
| 15 Trajectory | May provide states carrying time, but does not make every 4D state a trajectory |
| 16 Boundary / Region | May later represent a slice/projection of higher-dimensional regions, but not required by 17 |

Primitive 17 must not modify any frozen 01–16 identity or mathematical contract.
Reusing a 3D renderer does not turn the 4D source object into that 3D primitive.

## 62. Interaction with Primitive 15 Trajectory

Primitive 15 supplied an important bridge: $r : I \to R^3$ with events
expressible as $(t, r(t))$.

Primitive 17 generalizes the representation question without assuming the fourth
coordinate is time. Thus Primitive 15 and Primitive 17 overlap only in specific
admitted cases.

For a trajectory event $X_t = (x(t), y(t), z(t), t)$, Primitive 17 may represent
the event as a four-coordinate state. But the trajectory identity remains owned
by Primitive 15. Therefore: a trajectory event may be a 4D state
representation; a 4D state does not imply trajectory.

## 63. Interaction with Future Primitive 18

Primitive 17 deliberately does not define a 4D Vector. That requires additional
structure. The expected distinction is $X \in M$ versus something such as
$v \in T_X M$, or, in a declared vector space, $v \in V$.

The exact Primitive 18 contract should be written only after Primitive 17 is
frozen. Primitive 17 must therefore avoid introducing vector operations merely
because its data structure contains four numbers.

## 64. Interaction with Future nD Projection

`ND_PROJECTION` is intentionally outside the completed 3D dictionary. Primitive
17 provides the first real source object against which future generalized
projection can be tested.

The future layer may generalize $P : R^n \to R^k$, but Primitive 17 only needs
enough projection machinery to establish truthful representation of a
four-coordinate source in a lower-dimensional viewer.

Do not prematurely turn Primitive 17 into the complete nD Projection engine.
That would collapse two stages again.

## 65. Non-Goals

Primitive 17 does not attempt to solve general n-dimensional geometry, arbitrary
manifolds, Minkowski spacetime, general relativity, causal structure, Lorentz
transformations, 4D rigid-body visualization, tesseract geometry, 4D surfaces or
hypersurfaces, 4D fields, arbitrary tensor calculus, arbitrary coordinate
atlases, dimensionality reduction algorithms, PCA, machine-learning embeddings,
topology of 4-manifolds, or abstract mathematical representation.

Those may appear in later layers if independently specified. The first objective
is narrower: **preserve one four-coordinate identity truthfully before
representing it in fewer dimensions.**

## 66. Implementation Boundary

The implementation should not begin by asking:

```
How do we draw 4D?
```

It should begin by asking:

```
What is the source state?
What are its four coordinates?
What does each coordinate mean?
What is known and unknown?
What operation is authorized?
What information will that operation lose?
How will the viewer know what was lost?
```

Only after these questions have machine-readable answers should rendering occur.

## 67. Required Information-Loss Record

Any dimensional reduction should be capable of reporting conceptually:

```
source_dimension: 4
representation_dimension: 3

operation:
  type: COORDINATE_SELECT
  retained: [q1, q2, q3]
  hidden: [q4]

loss:
  q4_not_spatially_represented: true

source_identity_preserved: true
```

For a general projection, the record should identify the declared map instead of
pretending that one coordinate was merely hidden. This record becomes important
later when multiple projection layers are composed.

## 68. Representation Chain Must Remain Inspectable

For every visible 4D-derived point, PCS should be able to conceptually answer:

```
What source state produced this?
Which coordinates were used?
Which were hidden or encoded?
Which projection was applied?
Which display transform followed?
What information was lost?
What provenance supports the coordinate semantics?
```

If the system cannot answer these questions, the visible point must not be
treated as a complete representation of the 4D source.

## 69. Canonical Failure to Avoid

The principal failure mode for Primitive 17 is not numerical. It is semantic
compression:

```
4 numbers
->
pick 3
->
draw point
->
forget fourth number
->
system now behaves as if source was 3D
```

That is forbidden. The correct chain is:

```
4D source identity
->
preserve all four coordinates
->
declare representation operation
->
derive 3D representation
->
render
->
retain link back to complete 4D source
```

## 70. Completion Signal

Primitive 17 is successful when PCS can hold two states such as $X = (1,2,3,4)$
and $Y = (1,2,3,9)$, project both to $(1,2,3)$, show them at exactly the same
visible 3D position if that is what the declared projection requires, and still
truthfully answer:

```
There are two source states here.
They are different in q4.
The current projection does not spatially distinguish q4.
No source information has been merged.
```

That is a stronger success condition than producing a visually impressive 4D
picture.

## 71. Freeze Rule

Primitive 17 may become FROZEN v1.0 only after the specification is in the
repository, implementation matches the canonical contract,
semantic/buildability/representation boundaries are tested, single-defect
specimens and true guard ablations pass, projection-collision identity
preservation passes, heterogeneous-coordinate adversarial tests pass, scale
mutation passes, frozen 01–16 remain unchanged, the full regression suite
reports zero failures with every skip explicitly marked unverified, the
acceptance page is deployed, human-only or semantic defects are corrected and
rechecked, and Alvin explicitly declares Primitive 17 frozen.

Declared frozen by Alvin on 2026-09-27.

```
17 POINT_STATE_4D
STATUS: FROZEN v1.0
```

### 71.1 Acceptance provenance

§58 requires that human-only gates stay distinguishable in this record, so
how each one was accepted is written out rather than summarised.

| Gate | How it was accepted |
| --- | --- |
| 17.43 | Walked on the deployed page with Alvin present; his verdict, "pass" |
| 17.44 | Set up and never given an individual verdict. Accepted under the blanket declaration below, not by a separate look |
| 17.45–17.50 | Accepted by Alvin's blanket "17 pass", not gate by gate |

General acceptance closed by Alvin on 2026-09-28: 「17的總驗收也收掉」. It
followed the binder acceptance walk of that day and the machine evidence for
the half of 17.43 and 17.44 a machine can carry — on the Observatory's own
rendering the axes read `q1 (role UNKNOWN)`, `q2 (role UNKNOWN)`,
`q3 (role UNKNOWN)` and the hidden coordinate is named `[4]`, so no axis is
captioned with a bare letter and hidden stays distinguishable from absent.
17.44 never had an individual verdict; it is closed by general acceptance, and
that remains written here rather than smoothed into eight separate walks.

On 2026-09-27 Alvin was offered two paths — freeze on the blanket pass, or
re-walk 17.44 first — and chose to freeze, with a general acceptance (總驗收)
to follow. That is the explicit declaration §71 requires, and this table is
what it covers. A later general acceptance may still find a defect in
17.44–17.50; that would be a defect in a frozen entry, which is a heavier
thing than a defect found before freezing, and it is recorded here so that
nobody reads this freeze as eight gates individually walked.

Mechanical conditions at the moment of freezing: specification in the
repository; implementation matching the canonical contract; semantic,
buildability and representation boundaries tested; single-defect specimens
and true guard ablations passing; projection-collision identity preservation
passing; heterogeneous-coordinate adversarial tests passing; scale mutation
passing; frozen 01–16 verified untouched since the entry 16 freeze commit
7b4c76c4; full regression 2405 tests, 0 failures, 1 skip explicitly listed as
environment-gated and unverified; acceptance page deployed and confirmed live
by content.

## 72. Canonical Invariants

| Invariant | Meaning |
| --- | --- |
| 4D IDENTITY != 3D PROJECTION | Lower-dimensional view is not the complete source object |
| FOURTH COORDINATE != TIME BY DEFAULT | Time requires evidence |
| COORDINATE COUNT != SEMANTIC ROLE | Four values do not determine what they mean |
| FOUR_COORDINATE_STATE != EUCLIDEAN R4 BY DEFAULT | Heterogeneous state spaces remain legal |
| COORDINATES != METRIC | Distances/angles require additional structure |
| POINT != VECTOR | Four numbers do not create vector semantics |
| STATE != TRAJECTORY | A state does not imply motion |
| STATE != FIELD | A state does not imply a domain assignment |
| HIDDEN != ABSENT | Non-displayed coordinate remains part of identity |
| ENCODED != SPATIAL | Color/size/time encoding does not create a spatial axis |
| PROJECTED EQUALITY != SOURCE EQUALITY | Projection collision cannot merge identities |
| CAMERA != 4D PROJECTION | 3D viewing operation is downstream |
| DISPLAY SCALE != SOURCE SCALE | Visualization normalization cannot mutate data |
| UNKNOWN REMAINS UNKNOWN | Missing semantics are not guessed |
| IDENTITY != BUILDABILITY != REPRESENTATION | Existing authority separation continues |
| NO ADMISSION -> NO DRAW | Phase 3B remains authoritative |

## 73. Final Canonical Statement

Primitive 17 begins where the completed 3D dictionary stops.

The problem is no longer:

> What 3D shape is this?

The problem becomes:

> What information belongs to the object before we decide how many dimensions a
> human viewer can see?

For a four-coordinate state $X = (q_1, q_2, q_3, q_4)$ a representation may show
only $\pi(X) \in M^3$, but PCS must preserve the distinction $X \neq \pi(X)$ in
identity, provenance, semantics, and information content.

The canonical engineering principle is:

> Preserve the complete state first. Project second. Render third. Never infer
> the missing dimension from the picture.

The canonical epistemic principle is:

> If PCS knows four coordinates but does not know what one of them means, it has
> a four-coordinate state with an UNKNOWN semantic role — not permission to
> invent a fourth dimension.

Status: 17 — 4D Point / State — FROZEN v1.0, 2026-09-27.
