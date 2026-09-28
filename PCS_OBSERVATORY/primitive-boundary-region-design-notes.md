# 16 Boundary / Region — Canonical Specification v1.0

Source: GPT, 2026-09-27. The raw exports are in `primitive-specs-raw/`
(`16-boundary-region-spec.md` and `.tex`); this copy is the same text with
pandoc's damage repaired — 65 display-math spans had been emitted as
`\$ `\text{...}` \$` and are restored to `$$ … $$` here.

Status: spec received. Schematic not yet requested. Module not yet written.

The format experiment, settled: **.tex is not better.** GPT's file tool
converts its own rendered answer through pandoc, so anything the rendering
did not treat as math comes out mangled whatever the target — and .tex
mangles it twice, into `\texttt{\textbackslash{}boxed\{…\}}`. The .md plus a
repair pass is the shorter road. The real fix, if there is one, is to ask for
the math as plain `$...$` in the answer itself rather than to ask for a
different file format.


## Schematic appendix

GPT redrew these to match the text rather than reusing an AI-generated picture
of a page. They are in `primitive-specs-raw/16-boundary-region-spec-illustrated.pdf`,
figure pages 1–8, alongside a copy of this same text (whose math is the broken
export — read the repaired copy above instead).

| Figure | What it fixes in place |
| --- | --- |
| 16-A | Interior / boundary / exterior are three states, and M is their disjoint union |
| 16-B | A sphere surface and a ball region may share geometry and are not one identity |
| 16-C | A shell's cavity is **exterior**; its inner and outer outward normals point opposite ways |
| 16-D | Framing follows the represented geometry, not the world origin — the wrong panel is the 15.6 defect, drawn |
| 16-E | A viewport window edge is not ∂Ω; the dashed rectangle is a rendering operation |
| 16-F | A Boolean result's boundary comes from the resulting set; internal seams may vanish |
| 16-G | Stroke width is display thickness; the mathematical boundary stays an ideal locus |
| 16-H | A correct refusal is not enough — the message must match the actual cause and provenance |

16-D and 16-H are worth noting: both are defects this project hit during 15's
acceptance, now drawn into 16's spec before any code exists.

---

# 16 Boundary / Region --- Canonical Specification v1.0

**Status:** FROZEN v1.0 --- 2026-09-27\
**Primitive ID:** 16\
**Canonical name:** Boundary / Region\
**Position:** Final primitive in the 3D Primitive Dictionary\
**Prerequisite:** 01--15 frozen before implementation of 16\
**Freeze authority:** Human visual acceptance only

------------------------------------------------------------------------

## 0. Purpose

`Boundary / Region` represents the distinction between a
three-dimensional set and the locus separating that set from its
complement.

The primitive must preserve three different spatial states:

-   **INTERIOR** --- a point belongs to the interior of the region.
-   **BOUNDARY** --- every sufficiently small neighborhood of the point
    meets both the region and its complement.
-   **EXTERIOR** --- the point lies outside the region and outside its
    boundary.

The primitive is not a synonym for `Surface`, `Mesh`, `Volume`, or any
named solid.

Its canonical role is:


$$
\text{Region} \longleftrightarrow \text{Boundary} \longleftrightarrow \text{Complement}
$$


with explicit membership and provenance.

The central invariant is:


$$
\boxed{\text{Region identity} \neq \text{Boundary representation}}
$$


and, conversely,


$$
\boxed{\text{Boundary identity} \neq \text{Region fill}}
$$


A renderer may display the boundary, the region, or both, but it must
not silently replace one mathematical object with the other.

------------------------------------------------------------------------

## 1. Canonical Mathematical Object

Let the ambient space be $M=\mathbb{R}^3$ unless another ambient space
is explicitly declared.

A region is a subset


$$
\Omega \subseteq M.
$$


The topological boundary of $\Omega$ is


$$
\partial \Omega = \overline{\Omega} \setminus \operatorname{int} ( \Omega ).
$$


Equivalently,


$$
p \in \partial \Omega
$$


if and only if every open neighborhood $U$ of $p$ satisfies


$$
U \cap \Omega \neq \varnothing
$$


and


$$
U \cap (M \setminus \Omega ) \neq \varnothing .
$$


The exterior is


$$
\operatorname{ext} ( \Omega )=M \setminus \overline{\Omega} .
$$


Therefore the ambient space decomposes as


$$
M= \operatorname{int} ( \Omega ); \dot \cup ; \partial \Omega ; \dot \cup ; \operatorname{ext} ( \Omega ),
$$


where $\dot\cup$ denotes pairwise disjoint union.

This three-state classification is canonical for Primitive 16.

------------------------------------------------------------------------

## 2. Open, Closed, and Regularized Region Semantics

The primitive must not assume that the source means an open set or a
closed set merely because a boundary is drawn.

The following objects are distinct:

  ------------------------------------------------------------------------------
  Object                  Mathematical form              Boundary
  ----------------------- ------------------------------ -----------------------
  Open region             $\Omega$                       $\partial\Omega$

  Closed region           $\overline{\Omega}$            $\partial\Omega$

  Interior                $\operatorname{int}(\Omega)$   not identical to
                                                         $\Omega$ in general

  Boundary                $\partial\Omega$               separate object

  Closure                 $\overline{\Omega}$            interior plus boundary
                                                         for regular closed
                                                         cases
  ------------------------------------------------------------------------------

If the source explicitly distinguishes open/closed membership, that
distinction must be preserved.

If the source does not specify whether boundary points belong to the
represented region, the system must not invent that fact. It may render
the boundary geometrically while keeping boundary-membership status
`UNSPECIFIED`.

For engineering representations that require a regular solid, a
regularized region may be represented as


$$
\Omega \_{ \mathrm{reg} }= \operatorname{int} ( \overline{\Omega} )
$$


or as its closure, but this is a derived representation and must never
silently replace the source object.

------------------------------------------------------------------------

## 3. Primitive Identity

Primitive 16 represents the relational object


$$
\mathcal{R} =(M, \Omega , \partial \Omega , \chi )
$$


where:

-   $M$ is the ambient space;
-   $\Omega$ is the region;
-   $\partial\Omega$ is its boundary;
-   $\chi$ is the membership classifier.

The canonical classifier is


$$
\chi :M \rightarrow { \mathrm{INTERIOR} , \mathrm{BOUNDARY} , \mathrm{EXTERIOR} }.
$$


Primitive 16 therefore carries more information than a boundary surface
alone.

The minimum valid identity requires:

1.  an ambient space or inherited ambient context;
2.  a region definition or an independently defined boundary with a
    declared side/region relation;
3.  a coherent method for determining at least the represented
    interior/boundary/exterior relation;
4.  no contradiction between region and boundary data.

------------------------------------------------------------------------

## 4. Boundary / Region Is Not Surface

Primitive 08 `Surface` represents a two-dimensional geometric object
embedded in three-dimensional space.

Primitive 16 represents a region-boundary relation.

A surface can exist without being the boundary of a represented region.

Examples include:

-   an open patch;
-   a graph $z=f(x,y)$ over a domain;
-   a Möbius strip;
-   an immersed or self-intersecting surface;
-   a surface whose enclosed side has not been declared.

Therefore:


$$
\boxed{\text{Surface} \not\Rightarrow \text{Boundary of a Region}}
$$


A valid closed orientable surface may be used as a boundary
representation only when the region relation is established.

Likewise:


$$
\boxed{\partial\Omega\text{ rendered as a surface} \not\Rightarrow \Omega\text{ is identical to that surface}}
$$


------------------------------------------------------------------------

## 5. Boundary / Region Is Not Volume

Primitive 10 `Volume` represents volumetric spatial data or a volumetric
geometric representation according to its frozen contract.

Primitive 16 represents set membership and separation.

A region may be displayed with a volumetric fill, but:


$$
\boxed{\text{Region} \neq \text{Volume rendering}}
$$


A binary occupancy field, voxel mask, signed-distance field, or scalar
indicator may encode a region, but each is a representation of the
region rather than its mathematical identity.

------------------------------------------------------------------------

## 6. Boundary / Region Is Not a Named Solid

Sphere, ellipsoid, cuboid, cylinder, cone, mesh, and other frozen
primitives describe particular geometric constructions.

Primitive 16 describes the relation between a set and its boundary.

For example, for the open ball


$$
\Omega ={x \in \mathbb{R} \^3:\|x-c\|\<R},
$$


the boundary is


$$
\partial \Omega ={x \in \mathbb{R} \^3:\|x-c\|=R}.
$$


The boundary may geometrically coincide with a sphere surface, but the
identities remain distinct:


$$
\text{Ball Region} \neq \text{Sphere Surface} .
$$


Primitive 01 may represent the geometry of $\partial\Omega$ if licensed
by the representation contract; Primitive 16 retains the region/boundary
membership semantics.

------------------------------------------------------------------------

## 7. Supported Region Definitions

Primitive 16 may accept the following definition classes when provenance
is explicit.

  -----------------------------------------------------------------------
  Definition class        Example                 Canonical
                                                  interpretation
  ----------------------- ----------------------- -----------------------
  Analytic inequality     $f(x,y,z)<0$            region

  Analytic non-strict     $f(x,y,z)\leq0$         closed-region
  inequality                                      membership when
                                                  explicitly stated

  Level-set boundary      $f(x,y,z)=0$            boundary candidate;
                                                  side relation still
                                                  required for region
                                                  identity

  Constructive solid      inside a declared       region derived from
  relation                closed boundary         declared enclosure

  Mesh boundary           watertight oriented     discrete boundary
                          mesh                    representation

  Voxel / occupancy mask  occupied vs unoccupied  sampled region
                          cells                   representation

  Label field             finite categorical      partition into regions
                          labels                  

  Boolean set             $A\cup B$, $A\cap B$,   derived region with
  construction            $A\setminus B$          derived boundary

  Explicit point          inside / boundary /     direct membership
  classifier              outside predicate       representation
  -----------------------------------------------------------------------

These are input/representation classes, not new primitive identities.

------------------------------------------------------------------------

## 8. Implicit Boundary Convention

For a sufficiently regular scalar function


$$
f:M \rightarrow \mathbb{R} ,
$$


a common region convention is


$$
\Omega ={x:f(x)\<0},
$$


with boundary


$$
\partial \Omega ={x:f(x)=0}.
$$


The sign convention is not universal.

Therefore the system must record which side is declared interior.

It must never infer


$$
f\<0= \mathrm{inside}
$$


merely because that convention is common.

Required metadata for an implicit region includes:

-   function or field provenance;
-   boundary level;
-   interior-side convention;
-   coordinate frame;
-   units where applicable.

------------------------------------------------------------------------

## 9. Membership Classification

For every query point $p$ for which classification is supported, the
primitive should return one of:

  State        Meaning
  ------------ -----------------------------------------------------
  `INTERIOR`   $p\in\operatorname{int}(\Omega)$
  `BOUNDARY`   $p\in\partial\Omega$
  `EXTERIOR`   $p\in\operatorname{ext}(\Omega)$
  `UNKNOWN`    available data cannot determine membership reliably

`UNKNOWN` is a valid result.

The implementation must not force uncertain numerical points into one of
the first three states.

For sampled or floating-point representations, any numerical tolerance
must be explicit, dimensionally meaningful, and tested across scale.

------------------------------------------------------------------------

## 10. Orientation and Outward Normal

When $\partial\Omega$ is sufficiently regular and orientable, the region
relation determines an outward normal.

For $p\in\partial\Omega$,


$$
n\_{ \mathrm{out} }(p)
$$


must point from the represented interior toward the represented
exterior.

For an implicit region with declared interior $f<0$ and regular boundary
$\nabla f\neq0$,


$$
n\_{ \mathrm{out} }= \frac{\nabla f}{\|\nabla f\|} .
$$


If the declared interior is $f>0$, the orientation reverses.

Therefore:


$$
\boxed{\text{Normal orientation comes from the region relation, not camera view}}
$$


A renderer must not flip the mathematical normal merely to make lighting
look better.

If the boundary is non-orientable or the data do not establish a
coherent inside/outside relation, an outward normal must not be claimed.

------------------------------------------------------------------------

## 11. Regularity Classes

Primitive 16 must not assume every boundary is smooth.

At minimum, distinguish:

  -----------------------------------------------------------------------
  Class                   Description             Allowed claim
  ----------------------- ----------------------- -----------------------
  `SMOOTH`                differentiable boundary differential geometry
                          with valid local normal permitted where
                                                  supported

  `PIECEWISE_SMOOTH`      smooth faces/patches    local normals on
                          joined by edges or      regular patches
                          corners                 

  `DISCRETE`              mesh/voxel/sampled      discrete approximation
                          boundary                only

  `IRREGULAR`             mathematically valid    topological boundary
                          boundary lacking        claims only
                          required smoothness     

  `UNKNOWN_REGULARITY`    insufficient evidence   no smoothness claim
  -----------------------------------------------------------------------

Edges and corners are not defects merely because a smooth normal is
undefined there.

------------------------------------------------------------------------

## 12. Multiple Boundary Components

A connected region may have more than one boundary component.

Canonical example: a spherical shell


$$
\Omega ={x:r_1\<\|x-c\|\<r_2},
$$


where


$$
0\<r_1\<r_2.
$$


Its boundary is


$$
\partial \Omega =S\_{r_1}^2 \cup S\_{r_2}^2.
$$


The inner and outer components have different outward orientations
relative to the region.

The implementation must preserve all boundary components.

It must not assume:


$$
\text{one region} \Rightarrow \text{one boundary component} .
$$


------------------------------------------------------------------------

## 13. Multiple Region Components

A region may also be disconnected:


$$
\Omega = \Omega \_1 \cup \Omega \_2 \cup \cdots \cup \Omega \_k.
$$


The primitive must preserve component identity when available.

It must not automatically merge spatially separated components merely
because they share a label or rendering style.

If components are explicitly part of one region, that relation may be
retained while their connected components remain distinguishable.

------------------------------------------------------------------------

## 14. Holes, Cavities, and Enclosed Exterior

A cavity inside a solid region is not interior merely because it is
visually enclosed.

If


$$
\Omega =B_R \setminus \overline{B_r} ,
$$


then the central cavity belongs to the exterior of $\Omega$, not its
interior.

This is a mandatory visual and semantic acceptance case.

The renderer must make it possible to distinguish:

-   material/region interior;
-   boundary;
-   enclosed cavity/exterior.

A translucent shell that visually fills its cavity without disclosure is
an incorrect representation.

------------------------------------------------------------------------

## 15. Unbounded Regions

A region need not be bounded.

Example:


$$
\Omega ={(x,y,z):z\>0}.
$$


Its boundary is the plane


$$
\partial \Omega ={z=0}.
$$


Viewport clipping does not create a mathematical boundary.

Therefore:


$$
\boxed{\text{Viewport edge} \neq \partial\Omega}
$$


and


$$
\boxed{\text{Clipping plane} \neq \partial\Omega}
$$


unless the clipping plane is explicitly part of the mathematical region
definition.

Any visual truncation of an unbounded region must be marked as a
rendering/windowing operation.

------------------------------------------------------------------------

## 16. Boolean Region Operations

When source semantics authorize set operations, Primitive 16 may
represent:


$$
A \cup B,
$$

$$
A \cap B,
$$

$$
A \setminus B,
$$


and, relative to a declared ambient domain,


$$
A\^c.
$$


The resulting boundary must be derived from the resulting set, not
constructed by blindly concatenating input boundaries.

In general,


$$
\partial (A \cup B) \neq \partial A \cup \partial B.
$$


Likewise for intersection and difference.

This is a required correctness guard.

------------------------------------------------------------------------

## 17. Boundary Extraction Is Derived

When the input is a region and the system computes its boundary, the
boundary provenance must be marked as derived.

When the input is a boundary and the system derives an enclosed region,
the region provenance must also be marked as derived.

Required provenance categories:

-   `STATED_REGION`
-   `STATED_BOUNDARY`
-   `DERIVED_BOUNDARY`
-   `DERIVED_REGION`
-   `SAMPLED_APPROXIMATION`
-   `PCS_REPRESENTATION`

A derived boundary is not source-stated merely because it is
mathematically deterministic.

------------------------------------------------------------------------

## 18. Representation Modes

Primitive 16 should support representation modes without changing
mathematical identity.

  Mode                    Purpose
  ----------------------- ----------------------------------------
  `BOUNDARY_ONLY`         show $\partial\Omega$
  `REGION_FILL`           show the represented region
  `BOUNDARY_AND_REGION`   show both
  `CUTAWAY`               expose interior/cavity structure
  `SLICE`                 intersect region with a declared plane
  `MEMBERSHIP_PROBE`      classify selected points
  `COMPONENT_VIEW`        distinguish connected components

Render mode is not evidence.

Changing render mode must not alter:

-   region identity;
-   boundary identity;
-   membership;
-   topology;
-   provenance;
-   units;
-   orientation.

------------------------------------------------------------------------

## 19. Slice Semantics

For a declared slicing plane $P$, the displayed slice is


$$
\Omega \_P= \Omega \cap P.
$$


Its boundary within the plane is not automatically identical to


$$
\partial \Omega \cap P
$$


in every degenerate configuration.

The implementation must therefore label slice geometry as a derived
representation and avoid making stronger topological claims than the
computation supports.

A slice is a view/derived object, not a mutation of the original region.

------------------------------------------------------------------------

## 20. Camera and Framing

The camera must frame the represented geometry, not assume the world
origin is visually central.

For bounded regions, framing should derive from the spatial bounds of
the displayed region/boundary plus a stable margin.

For unbounded regions, framing derives from the declared visualization
window.

The acceptance test must include a region translated far from the
origin.

Required invariant:


$$
\boxed{\text{Camera framing does not alter geometry or membership}}
$$


This requirement explicitly incorporates the visual defect discovered
during Primitive 15 acceptance.

------------------------------------------------------------------------

## 21. Visual Truthfulness

A mathematically correct region can still be represented misleadingly.

The renderer must avoid:

-   opaque fills that hide required inner boundaries;
-   lighting that reverses perceived orientation without indication;
-   clipping that looks like a real boundary;
-   cavity fill that visually converts exterior into interior;
-   boundary thickness that is presented as physical/geometric
    thickness;
-   camera framing that makes a valid off-origin object appear truncated
    or negligible;
-   color/style changes that imply unsupported semantic categories.

Display thickness for a mathematical boundary is a rendering aid only.

If used, it must not become part of the region geometry.

------------------------------------------------------------------------

## 22. Boundary Thickness

For an ideal mathematical boundary,


$$
\partial \Omega
$$


has no volumetric thickness merely because the renderer draws a thick
line or shell.

If a displayed shell of thickness $\varepsilon$ is used for visibility,
it is a representation such as


$$
N\_ \varepsilon ( \partial \Omega )={x:d(x, \partial \Omega )\< \varepsilon }.
$$


This neighborhood is not identical to $\partial\Omega$.

The renderer must keep visual thickness separate from mathematical
identity.

------------------------------------------------------------------------

## 23. Signed Distance Representation

A signed distance function may be used as a derived representation when
the inside/outside convention is known.

One convention is


$$
d_s(x)= \begin{cases} -d(x,\partial\Omega), & x\in\operatorname{int}(\Omega),\\ 0, & x\in\partial\Omega,\\ +d(x,\partial\Omega), & x\in\operatorname{ext}(\Omega). \end{cases}
$$


The opposite sign convention is also possible.

Therefore the sign convention must be stored explicitly.

A signed-distance field is not the region itself.

------------------------------------------------------------------------

## 24. Numerical Tolerance

Numerical boundary classification may require tolerance.

A fixed world-space epsilon is not universally valid.

Tolerance should be related to a declared characteristic scale $L$ or to
the precision of the source representation.

For example,


$$
\varepsilon = \tau L
$$


with dimensionless $\tau$ may be used when appropriate.

The exact policy belongs to implementation, but acceptance must include
scale mutation over approximately


$$
10^{-6} \text{to} 10^7
$$


relative coordinate scales.

Classification must not change merely because the same geometry is
uniformly rescaled, except where finite precision is explicitly reached
and reported.

------------------------------------------------------------------------

## 25. Dimensional Contract

For a regular three-dimensional region,


$$
\dim ( \Omega )=3
$$


and


$$
\dim ( \partial \Omega )=2.
$$


These are different dimensions belonging to different objects.

The system must not collapse them into one `dimension` field without
object qualification.

Recommended record:

  -----------------------------------------------------------------------
  Field                               Meaning
  ----------------------------------- -----------------------------------
  `ambient_dimension`                 dimension of $M$

  `region_intrinsic_dimension`        dimension of $\Omega$ where defined

  `boundary_intrinsic_dimension`      dimension of $\partial\Omega$ where
                                      defined
  -----------------------------------------------------------------------

For the standard 3D case:


$$
(3,3,2).
$$


If the source instead describes a region on a surface or in another
ambient dimension, that must be represented explicitly or refused if
outside Primitive 16 scope.

------------------------------------------------------------------------

## 26. Coordinate Frame and Units

Region and boundary data must share or explicitly transform between
compatible coordinate frames.

The primitive must preserve:

-   coordinate frame;
-   handedness where relevant;
-   length units;
-   origin;
-   scale;
-   transforms applied for placement.

A visual transform may reposition the canonical representation, but it
must not be rewritten as source geometry.

Primitive orientation and source orientation remain distinct.

------------------------------------------------------------------------

## 27. Identity, Buildability, and Representation

Primitive 16 follows the frozen authority chain:


$$
\text{Semantic Identity} \neq \text{Buildability} \neq \text{Representation} .
$$


A source may clearly define a region that Primitive 16 cannot construct.

In that case:

-   preserve the semantic identity;
-   return the appropriate buildability status;
-   do not substitute an unrelated primitive;
-   do not fabricate a boundary.

`NOT_IMPLEMENTED` is preferable to a false picture.

------------------------------------------------------------------------

## 28. Minimum Buildability Requirements

A Boundary / Region candidate is buildable only if the chosen
representation path has enough information to establish a coherent
region-boundary relation.

Examples of sufficient paths include:

1.  analytic region predicate with declared inside convention;
2.  valid closed boundary plus licensed enclosure rule;
3.  watertight mesh with coherent orientation or independently
    recoverable inside/outside;
4.  occupancy/label data with declared sampling geometry;
5.  explicit membership classifier.

Insufficient examples include:

-   the word "boundary" alone;
-   a surface with no region relation;
-   an open mesh claimed to enclose a solid without an explicit
    completion rule;
-   a viewport rectangle around an unbounded set;
-   disconnected boundary fragments with no valid enclosure relation.

------------------------------------------------------------------------

## 29. Rejection / Non-Buildability Codes

Use factual, cause-specific statuses.

Recommended canonical set:

  -----------------------------------------------------------------------
  Code                                Meaning
  ----------------------------------- -----------------------------------
  `MISSING_REGION_DEFINITION`         no region relation is established

  `MISSING_BOUNDARY_DEFINITION`       boundary required by selected
                                      representation but unavailable

  `AMBIGUOUS_INSIDE_OUTSIDE`          side relation cannot be determined

  `OPEN_BOUNDARY_CANNOT_ENCLOSE`      supplied boundary is insufficient
                                      for enclosure

  `NON_WATERTIGHT_BOUNDARY`           discrete enclosure has gaps

  `INCONSISTENT_ORIENTATION`          boundary orientation is
                                      contradictory

  `REGION_BOUNDARY_MISMATCH`          stated region and boundary disagree

  `DIMENSION_MISMATCH`                object is outside the supported
                                      dimensional contract

  `FRAME_MISMATCH`                    coordinates cannot be coherently
                                      combined

  `INVALID_PARAMETER`                 source parameters violate the
                                      selected construction

  `REPRESENTATION_NOT_IMPLEMENTED`    identity is valid but no licensed
                                      representation exists

  `INSUFFICIENT_EVIDENCE`             source does not authorize the
                                      claimed relation

  `UNKNOWN`                           available evidence does not support
                                      a stronger classification
  -----------------------------------------------------------------------

Messages shown to the user must be generated from the actual cause and
provenance.

They must not be hard-coded to one source type.

This requirement explicitly incorporates the rejection-message defect
discovered during Primitive 15 acceptance.

------------------------------------------------------------------------

## 30. Single-Defect Specimens

Every rejection guard must have a specimen differing from a valid
control by one defect only.

Required minimum pairs:

  ----------------------------------------------------------------------------
  Valid control           Single defect           Expected result
  ----------------------- ----------------------- ----------------------------
  watertight closed mesh  one face removed        `NON_WATERTIGHT_BOUNDARY`

  coherent oriented shell one component           `INCONSISTENT_ORIENTATION`
                          orientation reversed    

  declared $f<0$ interior side convention removed `AMBIGUOUS_INSIDE_OUTSIDE`

  matching region +       boundary radius changed `REGION_BOUNDARY_MISMATCH`
  boundary                only                    

  3D region in            incompatible declared   `DIMENSION_MISMATCH`
  $\mathbb{R}^3$          dimension only          

  same coordinate frame   boundary frame changed  `FRAME_MISMATCH`
                          only                    
  ----------------------------------------------------------------------------

Input repair does not count as guard ablation.

Each guard requires a true code-level disable/ablation test
demonstrating that the invalid specimen would otherwise pass the
affected guard.

------------------------------------------------------------------------

## 31. Mandatory Canonical Examples

### 31.1 Ball


$$
\Omega ={x:\|x-c\|\<R}, \qquad R\>0.
$$

$$
\partial \Omega ={x:\|x-c\|=R}.
$$


Tests:

-   center is `INTERIOR`;
-   a point at radius $R$ is `BOUNDARY`;
-   a point beyond $R$ is `EXTERIOR`;
-   outward normal is radial;
-   translation away from origin does not break framing.

### 31.2 Spherical Shell


$$
\Omega ={x:r_1\<\|x-c\|\<r_2}, \qquad 0 \<r_1\<r_2.
$$


Tests:

-   two boundary components;
-   cavity is `EXTERIOR`;
-   shell material is `INTERIOR`;
-   inner outward normal points toward the cavity;
-   outer outward normal points away from the center.

### 31.3 Cuboid Region

For


$$
\Omega =(a_x,b_x) \times (a_y,b_y) \times (a_z,b_z),
$$


test faces, edges, and corners as boundary.

Edges/corners must not be rejected merely because a unique smooth normal
is unavailable.

### 31.4 Half-Space


$$
\Omega ={(x,y,z):z\>z_0}.
$$


Tests:

-   unbounded region;
-   plane boundary;
-   viewport clipping is not boundary;
-   visualization window is recorded separately.

### 31.5 Two Disconnected Components


$$
\Omega =B(c_1,R_1) \cup B(c_2,R_2)
$$


with disjoint balls.

Tests:

-   one logical region may have two connected components;
-   components remain distinguishable;
-   camera frames both components rather than the origin.

------------------------------------------------------------------------

## 32. Adversarial Examples

The acceptance corpus must include at least:

1.  an open surface patch incorrectly offered as a closed region
    boundary;
2.  a Möbius strip offered as an orientable enclosing boundary;
3.  a self-intersecting surface with ambiguous inside/outside;
4.  a mesh with one missing face;
5.  a shell with the inner component orientation wrong;
6.  a cavity visually hidden by opacity;
7.  a half-space whose viewport edge looks like a wall;
8.  a region translated far from the origin;
9.  two regions separated by many characteristic lengths;
10. a boundary displayed with exaggerated thickness;
11. a valid region at scales near $10^{-6}$ and $10^7$;
12. a source that states a boundary but not which side is the region;
13. a source that states a region but provides a contradictory boundary;
14. a boundary with multiple components;
15. a Boolean union where internal input boundaries must disappear from
    the final external boundary.

------------------------------------------------------------------------

## 33. Acceptance Gates

Primitive 16 cannot be frozen until all applicable gates pass.

### Identity gates

-   **16.1** Region and boundary identities remain distinct.
-   **16.2** Surface does not automatically become boundary-of-region.
-   **16.3** Volume/occupancy representation does not become region
    identity.
-   **16.4** Open/closed/boundary-membership semantics are preserved or
    explicitly `UNSPECIFIED`.

### Membership gates

-   **16.5** Interior / Boundary / Exterior classification is correct on
    canonical examples.
-   **16.6** `UNKNOWN` is preserved where evidence or numerical
    certainty is insufficient.
-   **16.7** Cavities classify as exterior when mathematically
    appropriate.
-   **16.8** Multiple connected components are preserved.

### Boundary gates

-   **16.9** Multiple boundary components are preserved.
-   **16.10** Inner/outer boundary orientation is correct.
-   **16.11** Edges and corners are handled as piecewise-smooth
    boundary, not false errors.
-   **16.12** Non-watertight enclosure is rejected when enclosure
    requires watertightness.

### Representation gates

-   **16.13** Boundary-only, region-fill, combined, cutaway, and slice
    modes do not change identity.
-   **16.14** Visual boundary thickness does not change mathematical
    boundary thickness.
-   **16.15** Viewport clipping is never presented as mathematical
    boundary.
-   **16.16** Off-origin and disconnected regions are framed from
    represented geometry, not world origin.
-   **16.17** Hidden cavities/inner boundaries remain inspectable in an
    appropriate mode.

### Provenance / message gates

-   **16.18** Stated and derived region/boundary provenance remain
    distinct.
-   **16.19** Rejection messages match the actual failing condition and
    source provenance.
-   **16.20** `REPRESENTATION_NOT_IMPLEMENTED` does not become semantic
    invalidity.

### Numerical / implementation gates

-   **16.21** Scale mutation approximately $10^{-6}$ to $10^7$ does not
    silently alter classification.
-   **16.22** Boolean boundaries are derived from the resulting set, not
    naïvely concatenated.
-   **16.23** Every rejection guard has a single-defect specimen.
-   **16.24** Every rejection guard has a true code-level ablation.
-   **16.25** Frozen primitives 01--15 remain unchanged.
-   **16.26** Full regression suite has zero failures; skipped tests
    remain explicitly unverified.

### Human visual gates

-   **16.27** Human foreground inspection confirms camera/framing
    truthfulness.
-   **16.28** Human foreground inspection confirms cavity and
    multi-boundary visibility.
-   **16.29** Human foreground inspection confirms clipping is visually
    distinguishable from real boundary.
-   **16.30** Human foreground inspection confirms rejection/status
    wording is truthful for more than one provenance class.

Automated tests do not substitute for gates 16.27--16.30.

------------------------------------------------------------------------

## 34. Required Visual Acceptance Sequence

When implementation begins, the visual acceptance page should expose
cases in a fixed order so human inspection is reproducible.

  -----------------------------------------------------------------------
  Step                    Scene                   Primary question
  ----------------------- ----------------------- -----------------------
  16.1                    Ball                    Are region and boundary
                                                  visibly distinct?

  16.2                    Open vs closed ball     Is boundary membership
                                                  represented truthfully?

  16.3                    Translated ball         Is framing based on
                                                  geometry rather than
                                                  origin?

  16.4                    Spherical shell         Is the cavity exterior
                                                  and visible?

  16.5                    Shell normals           Are inner and outer
                                                  outward normals
                                                  opposite as required?

  16.6                    Cuboid                  Are faces/edges/corners
                                                  handled correctly?

  16.7                    Two disconnected        Are both components
                          components              preserved and framed?

  16.8                    Half-space              Is clipping
                                                  distinguished from
                                                  mathematical boundary?

  16.9                    Boundary-only vs fill   Does render mode leave
                                                  identity unchanged?

  16.10                   Cutaway                 Can inner boundaries be
                                                  inspected without
                                                  changing geometry?

  16.11                   Slice                   Is the slice explicitly
                                                  derived?

  16.12                   Non-watertight mesh     Is the single defect
                                                  rejected for the right
                                                  reason?

  16.13                   Ambiguous side          Is `UNKNOWN`/ambiguity
                                                  preserved?

  16.14                   Contradictory           Is mismatch detected
                          region/boundary         without inventing
                                                  repair?

  16.15                   Boolean union           Are internal seams
                                                  excluded from the final
                                                  boundary where
                                                  appropriate?

  16.16                   Scale mutation          Does the same object
                                                  remain semantically
                                                  stable across scale?

  16.17                   Provenance messages     Do different failure
                                                  sources receive
                                                  truthful messages?
  -----------------------------------------------------------------------

Additional substeps may be added during implementation, but existing
acceptance meanings must not be weakened merely to make the
implementation pass.

------------------------------------------------------------------------

## 35. Registry Contract

The registry entry for Primitive 16 should minimally declare:

``` text
id: BOUNDARY_REGION
ordinal: 16
intrinsic_dimensions:
  region: 3
  boundary: 2
ambient_dimension: 3
identity:
  REGION_BOUNDARY_RELATION
supports:
  - membership
  - multiple_region_components
  - multiple_boundary_components
  - orientation_when_defined
  - bounded_regions
  - unbounded_regions_with_view_window
  - derived_slice
  - boolean_region_operations
does_not_imply:
  - smooth_boundary
  - single_component
  - watertightness_without_evidence
  - source_stated_boundary
  - source_stated_region
  - physical_material
  - physical_thickness
```

Exact code-field names may follow repository conventions, but the
mathematical content must remain equivalent.

------------------------------------------------------------------------

## 36. Frozen-Primitives Interaction Contract

Primitive 16 may use frozen primitives as representations, but may not
alter their contracts.

Examples:

-   01 Sphere may represent a spherical boundary.
-   02 Ellipsoid may represent an ellipsoidal boundary.
-   03 Cuboid may represent a cuboidal region/boundary geometry where
    its frozen identity permits.
-   08 Surface may render a regular boundary patch.
-   09 Mesh may represent a discrete boundary.
-   10 Volume may represent sampled region data.
-   11 Vector may render a boundary normal.
-   15 Trajectory is not converted into a region merely because its
    trace encloses something visually.

Representation reuse must preserve:


$$
\boxed{\text{Reused Primitive Identity} \neq \text{Primitive 16 Identity}}
$$


Primitive 16 owns the region/boundary relation.

------------------------------------------------------------------------

## 37. Non-Goals

Primitive 16 v1.0 does not claim to solve:

-   arbitrary fractal-boundary measurement;
-   general measure-theoretic finite-perimeter sets;
-   arbitrary algebraic geometry boundary notions;
-   spacetime causal boundaries;
-   semantic geopolitical boundaries;
-   physical material interfaces without a geometric region model;
-   automatic inference that every closed-looking surface encloses a
    valid region;
-   higher-dimensional $n$-region boundaries.

These may become later semantic or higher-dimensional extensions.

They must not be silently folded into Primitive 16.

------------------------------------------------------------------------

## 38. Freeze Rule

Primitive 16 becomes `FROZEN v1.0` only after:

1.  the textual specification is in the repository;
2.  implementation follows this contract;
3.  single-defect and code-ablation tests pass;
4.  full regression tests pass with zero failures;
5.  skipped tests remain explicitly listed as unverified;
6.  the acceptance page is deployed;
7.  Alvin performs foreground visual inspection;
8.  any defects found visually are fixed, redeployed, and re-inspected;
9.  Alvin explicitly states the freeze decision.

Until step 9:


$$
\boxed{\text{BOUNDARY / REGION — NOT FROZEN}}
$$

Step 9 happened on 2026-09-27: Alvin said 「記住 驗收 凍結」 and entry 16 was
frozen at v1.0, commit `4a10c736`, freeze commit `7b4c76c4`. The box above is
the rule's own conditional and is left standing as written; what changed is
that the condition is no longer in force.

The canonical record is `pcs-primitive-registry.js`, whose entry for
`3D.PRIMITIVE.BOUNDARY_REGION` carries the status, the version and the
human_visual_acceptance — including that §33's gates 16.27–16.30 were listed
for Alvin rather than ticked by Claude. This heading went on saying
SPECIFICATION DRAFT --- NOT FROZEN from the freeze on 2026-09-27 until the day
after, because the notes were never updated when the registry was. A day is
short; the hazard is not. A document that contradicts the canonical
record is a hazard of exactly the kind this dictionary exists to prevent, and
it was corrected on 2026-09-28 rather than left for a reader to trip over.


------------------------------------------------------------------------

## 39. Final Canonical Summary

Primitive 16 closes the 3D dictionary by adding the distinction that the
earlier primitives intentionally do not own:


$$
\boxed{ \text{What occupies a region} \quad\neq\quad \text{what separates it from its exterior} }
$$


Its canonical mathematical core is:


$$
\boxed{ M = \operatorname{int}(\Omega) \;\dot\cup\; \partial\Omega \;\dot\cup\; \operatorname{ext}(\Omega) }
$$


Its canonical engineering rule is:


$$
\boxed{ \text{Identity} \rightarrow \text{Buildability} \rightarrow \text{Representation} \rightarrow \text{Human-visible verification} }
$$


and its canonical epistemic rule is:


$$
\boxed{ \text{If the system cannot establish the side, boundary, or membership relation, it must preserve UNKNOWN rather than draw a false region.} }
$$

