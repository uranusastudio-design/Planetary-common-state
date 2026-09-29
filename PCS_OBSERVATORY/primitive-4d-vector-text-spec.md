# Entry 18 — 4D Vector · text specification

From GPT, 2026-09-29, written on its own. The picture it produced before this
is marked VISUAL DRAFT / NON-AUTHORITATIVE and nothing here was derived from
it: GPT had answered with an image first, which is the wrong half of 老規矩,
and agreed to seal the text before any drawing is made.

    Text–Visual Agreement is not validation. Independent disagreement is evidence.
    先定義，再畫；畫完再互相找錯。

## 0 · The governing rule

**18 does not establish a second 4D visual language.** Entry 17 is the
vocabulary; 18 puts "vector" into the same vocabulary.

    17 establishes: 4D identity · coordinate roles · hidden coordinate ·
                    projection · Truth/Intuition distinction · encoding
                    channel · viewport language
    18 adds only:   vector tail · displacement/components · direction ·
                    metric-dependent norm

## 1 · Minimum binding conditions

**1.1 Are four components enough?** Yes for identity, if the context
establishes that the thing is a vector. Identity does not require the source to
also supply metric, signature, physical role, units, projection, frame origin,
or the meaning of q4.

    FOUR_COMPONENT_VECTOR != METRIC_VECTOR != PHYSICAL_VECTOR != DISPLAYED_3D_ARROW

A bare `(1, 2, 3, 4)` is **not** enough: it could be a point/state, a vector,
or a tuple. The minimum is *four components + source semantics establishing
VECTOR*.

**1.2 Frame / basis.** Without a declared basis, PCS may not claim
V = 1e₁ + 2e₂ + 3e₃ + 4e₄ for any particular geometric or physical basis. Four
components establish a *component record*; they are not promoted into a
decomposition carrying extra meaning in some frame. A basis relation exists
only when the source declares {eᵢ}.

**1.3 Free vs fixed** — inherited from entry 11, raised to four dimensions.

- **Free**: displacement/components only, no source tail. It does not "start at
  the origin". If the renderer must pick a tail to draw it, that is a
  `DISPLAY ANCHOR · PCS REPRESENTATION`, not source geometry.
- **Fixed / anchored**: the source gives a point A and the relation A → A + V.
  The tail is then part of identity and placement and may not be moved.

      FREE VECTOR + DISPLAY ANCHOR != SOURCE-ANCHORED VECTOR

## 2 · Norm and metric

GPT agrees with the position and makes it a hard boundary: **no norm without a
metric the source declared or that has been legitimately established.**

When a metric *is* declared, the report may show `METRIC: source stated`,
`SIGNATURE`, `NORM / INTERVAL`. An indefinite metric brings its own problem:
g(V, V) may be positive, negative or zero, so not every metric quantity may be
called a "length". Prefer

    METRIC QUANTITY
    g(V,V) = ...

and give a norm only when the mathematics allows one.

## 3 · After the projection

This is 18's most important identity boundary. Under P123 the arrow on screen
is **not** the source V; it is P(V). The reader must see both:

    SOURCE VECTOR (4D)   V = (v1, v2, v3, v4)
    DISPLAYED VECTOR     P123(V) = (v1, v2, v3)

The label may not be `V`. It must be `P123(V)` or an equally explicit
representation label.

**Direction** — component/proportional direction may be discussed (whether two
non-zero vectors are scalar multiples), but the 3D angle on screen is not the
source's 4D metric angle.

    DISPLAY DIRECTION != FULL 4D DIRECTION INFORMATION

Different 4D vectors can project to the same 3D arrow.

**And a stricter point than the one I proposed:** where the source metric was
never established, do not even say "the length changed". Say instead: *the
projection changed the component representation; no source norm was
established, so source and projection cannot be compared by length.*

    Nor is angle preserved in general — ‖P(V)‖ = ‖V‖ may not be claimed.

## 4 · Never inferred

The four I already keep stand:

    q4 != ct unless stated
    no metric/signature assumption
    four components != four-velocity
    projection does not generally preserve norm or angle

GPT adds:

- **A. Vector ≠ point/state.** `SAME TUPLE != SAME MATHEMATICAL OBJECT`.
- **B. q1 q2 q3 are not automatically space.** `DISPLAY AXIS != SEMANTIC SPACE
  AXIS`; role UNKNOWN stays UNKNOWN.
- **C. q4 is not automatically hidden "space"** — only the coordinate this
  projection does not display.
- **D. Matching component units do not establish a metric.**
- **E. Mixed units may not be quietly normalised.** V = (1 m, 2 m, 3 m, 4 s)
  does not become an ordinary Euclidean vector so that an arrow can be drawn.
- **F.** Free vector ≠ anchored vector by choosing a display anchor.
- **I. Display scale ≠ source magnitude.** The renderer may scale an arrow for
  visibility; the source vector does not change.
- **J. Colour/width/opacity ≠ semantics** unless an encoding is explicitly
  enabled and labelled.

## 5 · Attribution — the same five classes, no sixth

| situation | class |
|---|---|
| source says 4D vector, supplies three components | SOURCE_INCOMPLETE |
| four components declared, one missing or its expression unfinished | SOURCE_INCOMPLETE |
| incompatible components for one vector, referent reliably aligned | SOURCE_CONTRADICTION |
| incompatible metric/signature declared together | SOURCE_CONTRADICTION |
| vector stated, no metric | **SOURCE_SILENT — not a defect**; identity holds, norm does not |
| vector stated, no physical role | SOURCE_SILENT — not a defect |
| no frame/basis, and the operation does not need one | SOURCE_SILENT — not a defect |
| "vector" written with no components, where the operation needs them | SOURCE_INCOMPLETE |
| source complete, PCS cannot represent it yet | DICTIONARY_LIMIT |
| parser read three where four are declared; truncation not ruled out | UNATTRIBUTED / NOT SETTLED |
| bare tuple, vectorhood undetermined | UNATTRIBUTED / NOT SETTLED |
| unresolved symbols leave completeness undetermined | UNATTRIBUTED / NOT SETTLED |

    NOT BUILDABLE != SOURCE DEFECT

and in particular *having no metric* must never be turned into a fault of the
source.

## 6 · Axis naming, and 3D and 4D in one picture

    ONE VIEWPORT → ONE DISPLAY FRAME

Forbidden: the generic xyz frame drawn together with entry 18's q1q2q3 frame.
(This is the defect the C walk found on entry 17, written into 18 before it can
happen again.)

**A 3D object and a projected 4D vector may not each draw their own axes.**
First ask whether they genuinely share one declared/display coordinate frame.

- Shared → one frame, `q1 q2 q3`, both the 3D object and P(V) placed in it.
- Not shared, or sharing cannot be shown → **do not pretend they share one for
  the sake of drawing them together.** Use separate viewports, or bring them
  into one frame through a declared transform first.

      SAME SCREEN != SAME FRAME
      ONE VIEWPORT → ONE COHERENT FRAME

## 7 · What 18 takes from 17 unchanged

Not to be redesigned:

- **Axes** carry source/display coordinate names, `q1 q2 q3`, never quietly x/y/z.
- **Truth layer** solid, primary visual weight. **Intuition layer** dashed,
  faded, lower weight.
- **Hidden coordinate** stays a readout in the viewport — not a fourth axis,
  not a fourth spatial direction.
- **Encoding channel** declares itself: channel, source component, unit,
  semantic role, `PROVENANCE = PCS REPRESENTATION`.
- **Projection collision**: nothing is moved to make it legible.
- **Intuition OFF** means every intuition mark is actually gone.
- **The explanation is collapsible** (Alvin's) and may not cover the geometry
  viewport again.

## 8 · What 18 genuinely needs that 17 did not — with reasons, not taste

**8.1 Tail.** A vector representation has to say where the arrow begins. For a
fixed vector the tail comes from the source; for a free vector, a renderer's
chosen anchor must be identifiable as `DISPLAY ANCHOR · PCS REPRESENTATION`.

**8.2 Arrowhead.** A point has no orientation; a vector does. The head carries
the projected vector's orientation — P(V)'s, not V's — and must not suggest
movement. It is a mathematical necessity, not decoration.

**8.3 Display length and metric status.** The moment an arrow is drawn, a
reader reads its length. Pretending not to discuss length does not solve that,
so the picture must say which layer the length belongs to:

    NO METRIC ESTABLISHED
    DISPLAY LENGTH ONLY
    NO SOURCE NORM CLAIMED

and only when a metric is established may it become `SOURCE METRIC QUANTITY`.
**This is 18's largest new visual responsibility.**

## 9 · What a first-time reader must be able to tell

1. The source datum is a four-component vector.
2. The arrow on screen is a 3D representation/projection of it, not the 4D
   vector itself.
3. The fourth component still exists; it simply is not a fourth spatial axis.
4. With no source metric, how long the arrow is drawn says nothing about the
   source vector's norm.
5. If the source never said q4 is time, space, velocity or anything else, PCS
   has not decided either.
6. A tesseract or q4 cue on screen is an intuition aid, not source geometry.

## 10 · What a machine can check

    exactly one display frame
    exactly three displayed axes
    axis names derive from selected source coordinates
    no generic xyz overlay
    hidden component readout present
    no q4 spatial axis
    projection explicitly identified
    source four components preserved
    free-vector display anchor identified as representation
    metric absent → no source norm claim
    intuition OFF → zero intuition marks
    encoding OFF → no hidden-component influence on any visual channel
    no geometry moved to resolve a collision

## 11 · The C walk's lesson, written into 18 before it starts

    A correct card cannot rescue a misleading picture.
    A correct renderer cannot rescue an unreadable viewport.

---

# Canonical additions

The spec above was recorded from GPT's first written answer. The canonical
version adds the sections below. Nothing in them contradicts what precedes;
they make the C-round lessons binding on 18 before it is built.

## §3.1 · The hidden component follows the projection

    P123 → hidden v4
    P124 → hidden v3
    P134 → hidden v2
    P234 → hidden v1

`HIDDEN COMPONENT = the component the current projection excludes`. It may not
be written as `HIDDEN COMPONENT = q4`, and no control that depends on it —
the colour encoding switch above all — may hard-code q4 either. The UI follows
the representation state, not entry 17's worked example.

(Entry 17's own switch had exactly this defect and it is already fixed; the
rule is written here so 18 cannot reintroduce it.)

## §4 ⑪ · A symbol's name is not evidence

A component the source writes as t, x, p or v does not thereby acquire the role
TIME, SPACE, MOMENTUM or VELOCITY. The source's context or definition is the
evidence; the letter is not.

## §8 · The C round's four defects, as acceptance guards for 18

**C1 — the explanation covered the figure.**

    EXPLANATION = COLLAPSIBLE
    COLLAPSED → the geometry viewport remains usable

An entry's own description may not eat the visual evidence it describes, and
entry 17's was the longest in the dictionary.

**C2 — reported complete while still half fixed.**

    PATCH → DEPLOY → REOPEN THE ACTUAL PRODUCTION VIEW
          → INSPECT THE ORIGINAL FAILURE CONDITION → REPORT

A green test run does not stand in for the last step.

**C3 — generic axes drawn over the entry's own.**

    THE ENTRY OWNS ITS SEMANTIC FRAME
    generic stage semantic axis count = 0 while an entry frame is active

**C4 — a control hard-coded to q4.**

Every hidden-component-dependent control is derived from the current
projection. The UI may not assume `hidden = q4`.

## §9 · What a first-time reader must be able to tell — the last line

If the projection changes, the hidden component, the axis names, the readout
and the encoding control all change with it, rather than treating q4 as a
permanently special coordinate.

## The compression

    4D Vector --declared projection--> 3D vector representation

    P(V) != V                    P(V) is a representation of V, not a substitute
    P(V) = P(W) ⇏ V = W
    no metric → components exist and the source norm stays unclaimed

    17 teaches a reader to see that high-dimensional information has not
    disappeared. 18, in the same language, teaches them to see a
    high-dimensional direction projected into a single arrow.
