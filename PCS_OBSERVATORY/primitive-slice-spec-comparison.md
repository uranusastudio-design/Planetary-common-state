# Entry 23 — the two readings, collided

The text was sealed before anything was built. The module was written from
that text alone, with no picture in existence. The schematic was asked for
separately, afterwards. This file keeps the disagreements rather than
smoothing them into agreement.

## Where my reading was corrected, before anything was drawn

Two of the seven positions I brought were wrong, and both corrections are in
the sealed text rather than quietly adopted.

**Thickness is not aggregation.** I claimed a slice with thickness is already
averaging. It is not: keeping every record inside a slab is restriction, and
only collapsing the slab by a mean, max, min, nearest, sum or median is
aggregation.

    NONZERO THICKNESS ⇏ AGGREGATION
    THICKNESS ≠ AGGREGATION RULE

The reason it matters is operational rather than philosophical: a renderer
that treats a thickness as permission starts averaging quietly, and nothing
in a green suite would say so. The module therefore builds the three as three
objects from the start — `EXACT_SLICE`, `THICK_RESTRICTION`,
`AGGREGATED_SLAB` — so that none of them can become another by being drawn
alike.

My second half, *every real slice has thickness*, was also too strong. A
zero-thickness slice is mathematically legal; what sampled data lacks is not
the slice but the ability to evaluate it.

    EXACT SLICE IDENTITY ≠ ABILITY TO EVALUATE IT FROM AVAILABLE SAMPLES

**The retained part is not unconditionally faithful.** My phrasing held only
while nothing follows. The rule kept is

    EXACT RESTRICTION DOES NOT BY ITSELF ALTER RETAINED SOURCE VALUES

and entry 23 does not vouch for whatever representation comes after it.

## Where I was right, and the text made it harder

My A, C, D, E, F and G stood. Three were sharpened past what I had:

- **E** — I proposed two kinds of empty. There are four, and the module
  carries all four with four different sentences, because three of them say
  nothing whatever about the domain.
- **F** — I said a slice is indistinguishable from ordinary data and the
  readout cannot save it. Accepted, and my remedy half rejected: the answer
  is not to draw the slice more like a slice, which would invent geometry,
  but to make slice status a persistent frame state.
- the questions I could not answer came back with answers I did not have:
  slice loss is a coverage record rather than a number; its ratio counts
  records and is named `SAMPLE COVERAGE`; without a measure there is no
  domain-fraction claim at all; and a chart failing where the cut falls does
  not refute the restriction.

## The schematic, round 1

### What it got right, including two things the module does not enforce

- **(A2)** gives the excluded records their own box — *Excluded records (not
  shown)* — rather than drawing them into the geometry. That is exactly the
  shape of this entry's loss: it is outside the picture, so it gets a place
  of its own instead of a ghost.
- **(B1)(B2)** say `No aggregation` on their faces and **(B3)** says *a
  derived representation and a claim*. The line the module draws in code is
  drawn on the page too.
- **(C1–C4)** are four different sentences, and C3's `?` is not C4's empty
  circle. The four kinds of nothing are four marks as well as four states.
- **(F2)** carries *cannot express q₄*, which is the sharper half of the
  order rule: after a projection the condition may have no expression at all.
- **(G2)** shows the coordinate-free slice surviving a chart that fails.
- **(H2)** draws entry 24 sealed rather than drawn.
- **(A1)** carries entry 22's collision mark — one point with a ring and ×2 —
  without being asked to.
- Greyscale passed: E1's figures and E2's sentence both survive the loss of
  colour.

### The defect, and why it is worse than the four before it

**(D) draws two different knots.** D1's trefoil is visibly larger and
differently oriented from D2's, while the two captions read *Visually
identical geometry* and *Exactly the same geometry*. Measured rather than
eyeballed: aligned, the two crops differ at RMSE ≈ 0.20, and seven vertical
offsets did not bring it down — that is two renders, not one render jittered.

This is the fifth appearance of *the caption obeys the rule and the layout
asserts what the caption denies*, after 19, 20, 21 and 22. It is the worst of
the five because of where it lands: panel (D)'s entire content is **the
geometry is identical and only the frame differs**. Two different knots make
a reader comparing them conclude the opposite — that a slice does look
different — which is the one inference the entry exists to prevent.

The fix asked for is not a closer-looking knot. It is the same render with a
header added.

### The question raised rather than ruled on

**(E2)** draws a dashed outline around its points under *No measure defined
for the source domain*. Whether that is a defect depends on something the
panel does not say: if the source declared the domain's extent, the outline
is evidence; if it was drawn along the samples, it is entry 20's B3 returning
— a dashed outline asserting a domain nobody stated, whose fix was *a sample
support is not a declared domain*.

Asked as a question, because ruling on it without knowing which would be
inventing a finding.

### Typography

The subtitle's *No additional geometry is invented beyond what is admitted by
the source* came out partly as garbage, and D1's horizontal axis reads `q13`.
Both are the regeneration damage that 21 and 22 also suffered.

## Three rounds, and what each one cost

**v2** closed most of the gap in (D) — the two knots went from a 17% ink
difference to 7%, with their widths matching to within a pixel. (E2) was
answered in its own caption rather than by removing the outline: *It is not
zero, and no domain extent is inferred from the samples.* That is a different
resolution from entry 20's B3, where an outline asserted a domain and said
nothing; here the inference is denied in words on the panel.

It also broke panel (B)'s titles badly — the heading became
`(T'l)ee similar-looking operations`, a duplicate ghost sub-heading
`(B2) Threai…similar-looking operations` was laid over the real B2, and the
subtitle changed from one wrong sentence to another: *is **is admitted**
beyond what is admitted*, where the word should be *invented*.

**v3 is the version kept.** Panel (B)'s titles are clean and the ghost is
gone, the subtitle reads correctly, nothing else was damaged, and (D) closed
a little further.

    round        D ink difference    (B) titles    subtitle
    v1           17%                 correct       garbled
    v2            7%                 broken        differently wrong
    v3            5.1%               correct       correct

Greyscale passed on v3: panel (C)'s four kinds of empty are told apart by
their words, not by colour.

## The residual, and why it belongs to the renderer

Three rounds did not produce one render drawn twice. In v3, D1's knot is
183×139 with 15068 ink pixels and D2's is 180×134 with 14301 — about 5%
apart, small enough that a reader is unlikely to see it, and still not the
thing the panel claims.

It is registered rather than chased for a reason that is not fatigue. **An
image cannot do what that panel asks.** Every regeneration is a fresh
drawing, so "the same geometry twice" is outside what the medium can
guarantee. A renderer is the opposite case: it calls one function twice and
the two are identical by construction, down to the pixel.

So this defect is not a drawing failure. It is the point at which the
schematic can only record that the rule exists, and the renderer is where the
rule is actually kept:

    SLICE GEOMETRY MAY BE VISUALLY IDENTICAL TO STANDALONE GEOMETRY
    SLICE CONTEXT IS A FIRST-CLASS DISPLAY STATE

The renderer must draw the sliced object and the unsliced object through one
path, and differ only in the frame's context state.

## Status

Schematic agreed at v3 and kept. The residual (D) mismatch and the remaining
`strictty` typo are registered. The renderer is next, and it carries the one
rule the picture could not.
