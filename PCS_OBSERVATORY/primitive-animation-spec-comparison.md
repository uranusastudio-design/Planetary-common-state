# Entry 24 — the two readings, collided

The text was sealed before anything was built. The module was written from
that text alone, with no picture in existence. The schematic was asked for
separately, afterwards. This file keeps the disagreements rather than
smoothing them into agreement.

## Where my reading was corrected, before anything was drawn

One of my seven positions was wrong, and the correction is in the sealed text
rather than quietly adopted.

**Playback speed is not always PCS's.** I claimed it always is. A source that
is itself a timestamped recording, or that states its own timing semantics,
establishes the mapping.

    PLAYBACK RATE HAS ITS OWN PROVENANCE

drawn from the existing vocabulary — `SOURCE_EVIDENCE`, `USER_SELECTED`,
`PCS_REPRESENTATION`, `PCS_DERIVED` — with no new epistemic class added.

The substance of my position survived and was sharpened: uniform-frame and
parameter-proportional playback are two *different representations* of the
same samples, and the cut holds even where λ really is physical time —

    PLAYBACK SECOND = PHYSICAL SECOND   only when the mapping is 1:1

## Where the text was sharper than my question

Three things came back harder than I put them.

**File order.** I had not named it. `frame_1`, `frame_2`, `frame_3`, or a
table's row order, establishes nothing:

    STORAGE ORDER ≠ SOURCE ORDER ≠ TIME ORDER

which is entry 19's reading-order scar, inherited.

**The crossfade.** A renderer reaches for it without being asked, and
(1−α)A + αB is then on the screen. Calling it a transition effect does not
stop a reader reading it as a state, so

    DISPLAY TRANSITION EFFECT ≠ SOURCE INTERMEDIATE STATE

and the source-silent default is a hard cut rather than an automatic morph.

**Scrubbing.** I had only thought about auto-play. A user dragging a slider
between two samples has the same problem, and

    SCRUB POSITION ≠ AVAILABLE SOURCE STATE
    CONTINUOUS UI CONTROL ≠ CONTINUOUS DATA SUPPORT

## The answers I did not have

- **The loss record.** I asked what an animation discards and suspected it was
  not like 22's or 23's. It is not like either, because an animation discards
  nothing: it *adds* something nobody supplied — a rhythm — and the eye reads
  that rhythm as a rate of change. So the record is an animation coverage
  record of its own, recording what was added and which of the source's
  states the playback actually passed through.
- **Provenance is composite.** Six separate records with possibly six
  different owners: frame content, order, parameter role, playback mapping,
  interpolation, loop. `ANIMATION = PCS` is not an answer.
- **Three clocks.** λ ≠ t ≠ τ — not that the numbers differ, but that the
  identities may not be merged.

## Where the module went further than either reading

Two places, and both were found by tests rather than by thinking.

**A tie on the slider.** Scrubbing to 6 with samples at 0, 1, 2, 10 is
equidistant from 2 and 10. The first implementation silently snapped to
whichever came first in the array. That is exactly what entry 22 refused when
a click landed where two records shared a display position, and the rule
arrived here on its own rather than being carried over: the tie is reported,
and PCS does not pick a side.

**No entry 25.** Every earlier entry could answer a refusal with "that belongs
to a later entry", and 21, 22 and 23 each had exactly one such reason. This
one has none. `ROADMAP_BOUNDARY_REASONS` is kept as an empty list rather than
deleted, so that a reader sees the stage closing rather than inferring it, and
an unclassified reason throws with *this is the last entry, so there is no
later one to hand it to*.

## The constraint this entry's picture cannot escape

Entry 23's panel (D) asked for the same geometry drawn twice, and no image
could deliver it because every regeneration is a fresh drawing. Entry 24 has
the mirror of that problem, and it is worse:

**the central phenomenon of this entry cannot be drawn at all.**

`PERCEPTUAL CONTINUITY ≠ SOURCE CONTINUITY` is about what a human visual
system does when frames arrive in succession. A static schematic does not
move, so it can never demonstrate the thing it is about.

The schematic was therefore asked to draw the **consequences** rather than the
phenomenon — frames laid out as a contact sheet, so a reader can see what gets
added when they are played — and explicitly asked **not** to draw motion:
no ghosting, no speed lines, no motion blur. Those would be invented motion in
an entry whose whole subject is that looking like movement is not movement.

## Status

Text sealed, module built from it alone, schematic requested. The schematic
review follows.
