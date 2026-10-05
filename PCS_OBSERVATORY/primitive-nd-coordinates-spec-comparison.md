# Entry 21 — the text, the module and the picture, compared

Three readings of one specification, made in that order and kept apart while
they were made.

    Text–Visual Agreement is not validation. Independent disagreement is evidence.

## Where my position lost, before a picture existed

I proposed that the dimension must be written by the source and never
inferred. A source establishing V = span{e₁ … e₇} with those as a basis, or
V ≅ ℝ⁷, has established n without typing the numeral — so the rule is
**source-established or validly derived**, and what keeps that honest is

    COUNTING RECORD FIELDS ≠ DERIVING DIMENSION

## What I nearly broke while implementing

The boundary with entry 22 wanted an attribution and I gave it a sixth class,
`ROADMAP_BOUNDARY`. The five classes are frozen vocabulary answering one
question — *why could this source's figure not be drawn* — and a division of
labour between entries is not an answer to it. No source was deficient and
PCS lacks no capability it claims.

So there is no sixth class. `isRoadmapBoundary()` reports it, the refusal
carries `dictionaryLimit: false` in its own body, and `attributionOf()`
throws if asked, because a boundary silently counted as a dictionary limit
would make PCS look less capable every time it respected its own plan.

## Round 1 — the hardest panel answered, one collision found

**(g) was the question I expected to be refused and it was solved.** I had
asked how a picture says *I deliberately do not do this* differently from *I
cannot do this*, given that the second already has a visual vocabulary. The
answer survives desaturation:

    G1  deliberate   a lattice and an eye with a cross through it
    G2  cannot       a shapeless form and a question mark

*I can see it and I am not looking* against *I do not know what that is*.

**(c) C2 contradicted its own caption.** It read *linearly dependent
(det = 0)* while drawing e₁ and e₂ at a visible angle. Two plane vectors are
dependent only when collinear, so the panel drew an independent pair and
called it dependent — and C1, also two solid arrows at an angle, was then the
same picture under a covered-text reading.

Judged by GPT's own law from the previous entry:

    VISUAL DISTINCTION REQUIRED ⟺ EVIDENCE ADMITS A VISUAL DISTINCTION

Here the evidence admits one — dependence *is* collinearity and collinearity
is visible — so the distinction is required and may not be delegated to the
caption. This is the opposite side of the same law from entry 20's B1/B3,
where the evidence admitted none and the resemblance was correct.

## Round 2 — fixed, and a regeneration that was not announced

C2 is now collinear and labelled e₂ = 2e₁. Verified in greyscale: three
shapes, two arrows apart, two arrows together, two dashed arrows with
question marks.

**But the whole figure was regenerated without being announced, and the proof
is in the subtitle:**

    v1   ...follows the text specification strictly. No nD object is projected into 3D geometry.
    v2   ...follows the text specification strictly, NonD object is projected into 3D geometry.

The full stop became a comma and *No nD* fused into *NonD*. The negation is
gone from the one sentence in the figure that states the entry's boundary,
and that line now reads as the thing it forbids.

This is the second time a redraw has damaged something nobody decided to
change — entry 19's gate glyphs drifted the same way. The scar GPT wrote
after that exists for exactly this: **regenerating is not the error, not
saying so is**, because nobody re-checks a sentence that was correct in the
previous version.

**Alvin's decision, 2026-10-05: keep v2 and register the defect**, on the
same reasoning as entry 19's (g). Another regeneration would turn C2 and the
four panels already verified — by eye and by desaturation — back into
unverified ones, to repair one subtitle. The rule's canonical home is
`primitive-nd-coordinates-text-spec.md`, where it is stated correctly, and
the renderer carries it:

    NO PROJECTION ADMISSION → NO nD-AS-3D GEOMETRY

## Still open

- **G1's inner question, unanswered.** The panel that refuses nD-as-3D
  geometry contains one — a cube lattice, crossed out. The cross makes the
  intent clear, and it still shows a *particular* projection, implying the
  structure looks like that. The same shape as entry 20's dashed domain
  outline: drawing a thing's form in order to say the thing exists. Asked
  whether it should instead be an unopened box; no answer yet.
- **A reader who has not read the specification.** Every check so far,
  including the greyscale ones, establishes that the figure does not
  contradict itself for someone who knows the rules.

## What agreed without being coordinated

(a) four concepts as four independent cells rather than four stages, each
with its own Evidence and Missing. (b) the same seven numbers in three
evidential states. (d) one v in two basis boxes, beside two different objects
sharing components that may not be merged. (e) θ and φ undefined at r = 0
with *the object is not absent* written out. (f) index position recorded and
no raising or lowering. (h) a source-stated basis passing all four gates and
stopping only at DERIVED_OPERATION with *cannot compute determinant* — the
identity surviving a check that could not be run.

## Status

Text sealed · module built from the text alone (24 tests) · schematic agreed
at v2 with one registered subtitle defect · not frozen. The agreed picture is
at `assets/primitive-schematics/entry-21-nd-coordinates-schematic-v2.webp`.
