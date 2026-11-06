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

---

# The schematic, v1 — measured, not eyeballed

v1 arrived as eight panels (A)–(H), 1536×1024. Every panel's *reasoning* is
right: the rules it draws are the rules the text sealed, and three of them —
(E2)'s **do not choose either sample**, (F1)'s replay loop, (H)'s six separate
owners — are drawn exactly as the module decides them, having been read from
the text independently. The collision is therefore not about what the picture
believes. It is about what the picture *does* while saying it.

Measurements below use `magick compare -metric RMSE` and a thresholded ink
count (dark pixels at 60%), not an impression.

## 1. Three places where the picture denies an identity it prints

The request named two of these explicitly: 「(B) 兩格的畫格內容本來就該一模一樣，
差別只在時間軸上的間距；(D) 前兩格的端點也該一樣。」 A third was found by
reading (F2)'s own equation.

| where | what is claimed identical | RMSE | ink |
|---|---|---|---|
| (B1) vs (B2) frame 1 | same sample t = 0, two rhythms | 0.198 | 198 vs 287 |
| (B1) vs (B2) frame 2 | same sample t = 1 | 0.188 | 241 vs 244 |
| (B1) vs (B2) frame 3 | same sample t = 2 | 0.231 | 302 vs 264 |
| (B1) vs (B2) frame 4 | same sample t = 10 | 0.212 | 315 vs 302 |
| (D1) vs (D2) at t = 0 | the same admitted endpoint | 0.205 | 348 vs 432 |
| (D1) vs (D2) at t = 1 | the same admitted endpoint | 0.150 | 490 vs 438 |
| (F2) frame 1 vs frame 4 | **both labelled X₁**, under X(λ+T) = X(λ) | 0.236 | 116 vs 189 |

(F2) is the worst of the three, and was not in the request. Its caption does
not merely imply sameness — it prints the equation **X(λ + T) = X(λ)** and then
draws the two sides of that equation as two different states, one with 63% more
ink than the other. A reader who trusts the picture learns that a source may
declare periodicity while returning somewhere else.

This is entry 23's panel (D) again, for the third entry running: *an image
cannot draw the same geometry twice, because every regeneration is a fresh
drawing.* Entry 23 settled it by moving the rule into the renderer, where one
function called twice produces one geometry twice. Entry 24 inherits that
settlement and extends it — a frame reused in a sequence must be the **same
object**, not a second drawing of it.

## 2. One place where the layout asserts what the heading denies

Panel (C) is headed **λ ≠ t ≠ τ** and draws three axes. Tick centres, measured
by column darkness along each axis:

```
λ  :  17.0   60.5   105.0   212.5
t  :  17.0   60.5   105.5   212.5
τ  :  17.0   84.0   151.0   217.5
```

λ and t are in register to within half a pixel at all four ticks. τ is not, and
is right to not be. So the panel that exists to say the three clocks are
different quantities invites the reader to run a finger down the column and
read λ = 0 ↔ t = 0, λ = 10 ↔ t = 10 — a correspondence it spends its caption
denying. The sixth sighting of **caption denies, layout asserts** (19, 20, 21,
22, 23, 24).

The fix is not a longer caption. Give λ and t different sample values, or break
the register, so that no vertical reading is available to be made.

## 3. One place where the picture under-draws its own notation

(A1) is captioned *Unordered set* and prints **{ X₁, X₂, X₃ }** — three
elements — then draws a single dashed box containing nine undifferentiated
points. The three X's are not visible, so (A1) cannot be compared with (A2)
beside it, and the panel's actual contrast — *the same three states, with and
without an order claim* — is unavailable to the eye. (A1) should show the same
three frames as (A2), scattered rather than lined up.

## 4. Greyscale

`magick -colorspace Gray` across the sheet:

- (H) survives. The six owner chips stay legible; the two `USER_SELECTED` chips
  share a darker tone, which is a true grouping, so the tone asserts nothing
  false. Its text carries the distinctions, as the shared layer requires.
- (F1) and (F2) do **not** survive. Red arc versus green arc is the only thing
  separating *display choice* from *source-established*; in greyscale the two
  arcs are the same stroke. The distinction must be carried by the mark — a
  dashed arc for the display choice, solid for the source's own claim — not by
  hue alone.
- (H)'s `λ = temperature` bar is non-monotonic in tone: dark at 0, light in the
  middle, dark at 100. Two different λ values share a grey. A colour ramp that
  cannot be read in greyscale states a value it cannot defend.

## 5. Two words

- (F) is headed **"Replay vs. source periducity"**. The sub-label two lines
  below spells it *periodicity*.
- (C) is headed **"Three clocks: λ ≠ t ≠"**. The τ is missing from the heading
  of the panel about τ.

## What this review does not ask to change

Nothing about the rules. (E2) refusing to pick between equidistant samples is
the same refusal the module's `scrubTo` makes, arrived at independently — the
test that exposed PCS silently picking the first of two was written before this
picture was seen. (G)'s four controls each deny a source claim in the words the
text sealed. (H) splits provenance six ways, one owner per part, and says in
plain words that the whole is a composite claim. (A3) refuses file-name order.
The reading matched. It is the drawing that has to be redone.

---

# v2 — what asking fixed, and what asking cannot

v2 arrived in 1m 24s. Five of the seven findings were taken, and the two
that were not are the two that matter most for what happens next.

## Taken

| finding | v1 | v2 |
|---|---|---|
| (A1) draws one cloud for a three-element set | nine undifferentiated points | three frames, scattered, inside the dashed boundary |
| (F) heading misspelt | *periducity* | *periodicity* |
| (F1)/(F2) separated by hue alone | red arc vs green arc | **dashed** arc for the display choice, **solid** for the source's claim — survives greyscale |
| (H) chips name an owner and stop | six chips | six chips, each with a sentence under it |
| the frames that must be identical | see below | see below |

## The identity, measured again

| where | v1 | v2 |
|---|---|---|
| (D1) vs (D2) at t = 0, ink | 348 vs 432 (+24%) | 453 vs 458 (+1%) |
| (D1) vs (D2) at t = 1, ink | 490 vs 438 (−11%) | 449 vs 472 (+5%) |
| (D1) vs (D2) at t = 0, best-aligned RMSE | 0.205 | **0.080** |
| (F2) X₁ vs X₁, ink | 116 vs 189 (+63%) | 187 vs 182 (−3%) |

The dot counts agree now, and so does the arrangement at a glance. The pixels
still do not: 0.080 after searching ±3px for the best alignment, against 0 for
a reused object. Entry 23 walked this same path and stopped at 5–7%.

**So this is where asking stops.** Two entries have now shown that an image
generator cannot draw one geometry twice, however exactly it is told to. The
rule leaves the picture and goes into the renderer, where a frame reused in a
sequence is the same object and not a second drawing of it — which is what
entry 23 settled for its own panel (D), and what entry 24 needs anyway, since
`duplicateFrames()` and `displayStationary()` both turn on frames being
*identical* rather than merely alike.

## Not taken, and one of them went backwards

**1. Panel (B) was replaced by entry 23's panel.** v1's (B) was *Playback
spacing vs. parameter spacing* — the same four samples under two rhythms,
which is the drawing of this entry's own equation

```
A(τ) = V(λ(τ))
```

v2's (B) is *Three similar-looking operations*: exact slice, thick
restriction, aggregated slab, at q₄ = 0 and |q₄| ≤ 0.2. That is entry 23,
frozen on 2026-10-07, pasted into the open entry. The sheet lost the only
panel that drew the mapping, and gained a second visual language with it —
(B)'s red/green/blue axis triads are nothing else on this sheet uses.

The findings about (B) were about four pairs of frames inside it. Removing
the panel answered them, and that is not what any of them asked.

**2. (C) registers harder than before.** The tick *labels* changed as asked —
λ now reads 0, 5, 20, 100 and t reads 0, 2, 4, 10 — but the *marks* did not
move. Measured along all three axes:

```
λ  :  13   57   103   178
t  :  13   57   103   178
τ  :  13   57   103   178
```

identical to the pixel on all three rows. v1 had λ and t in register and τ
free; v2 puts all three in register, so the vertical reading the panel exists
to deny is now available on every pair. Changing the numbers under the dots
did not change what a finger drawn down the column reads.

And the new numbers brought their own: **λ's 0, 5, 20, 100 are drawn at equal
spacing**, which is a non-linear axis drawn as a linear one, in the panel
whose subject is spacing.

**3. (C)'s heading is still `Three clocks: λ ≠ t ≠`.** The τ is still missing
from the heading of the panel about τ, in the same sheet that fixed (F)'s
spelling. Asked once, not taken.

**4. (H)'s `λ = temperature` ramp is still non-monotonic in greyscale** — dark
at 0, light in the middle, dark at 100, so two values share a grey.

**5. New, and found by reading (H) against itself.** The *Parameter role*
column carries the chip `SOURCE_SILENT` and the sentence *the parameter role
is not established by the source* — printed directly under the words
**λ = temperature**. The chip says nobody said what λ is; the body says what
λ is. Nothing marks the second as a label someone chose.

---

# v3 — the agreed picture, and two things no version could do

`assets/primitive-schematics/entry-24-animation-schematic-v3.webp`

Everything that could be fixed by asking was fixed.

- **(B) is back**, and better than v1. *Playback spacing vs. parameter
  spacing*, the same t = 0, 1, 2, 10 under two rhythms, each with its own τ
  axis beneath it: B1's at 0s, 1s, 2s, 3s evenly, B2's at 0s, 0.3s, 0.6s,
  3.0s with the long gap drawn long. The entry's equation A(τ) = V(λ(τ)) has
  a picture again, and entry 23's slice panel is out of entry 24's sheet.
- **(C) no longer registers.** Tick centres, measured along each axis:
  λ at 10.5, 44.5, 101.5, 190.5 · t at 10.5, 68.5, 127.5, 198.5 · τ at 10.5,
  71.5, 131, 200. λ's 100 is thrown far right, so the vertical reading that
  made λ = 10 ↔ t = 10 is gone. t and τ still fall within a few pixels of each
  other, and that one is left standing on purpose: four frames played a second
  apart *is* τ = 0, 1, 2, 3 against t = 0, 2, 4, 10, which is what (B1) draws.
  The axiom says the three are not the same quantity, not that no mapping
  between them exists.
- **(H)'s ramp is monotonic** in greyscale now, light at 0 to dark at 100.
- **(H)'s self-contradiction is gone.** The *Parameter role* chip reads
  `USER_SELECTED` and the sentence beneath reads *the parameter role is user
  selected, not established by the source* — so the column no longer prints
  λ = temperature under a chip claiming nobody said what λ is.
- **(A1)**, **(D)**, **(E)**, **(F)** and **(G)** kept their v2 form.

## The two the picture could not do

**1. The frames that must be identical are alike and not equal.** Measured
across (B)'s four pairs in v3, with ±4px searched for the best alignment:

| pair | best RMSE | ink |
|---|---|---|
| t = 0 | 0.175 | 322 vs 313 |
| t = 1 | 0.212 | 337 vs 338 |
| t = 2 | 0.203 | 332 vs 341 |
| t = 10 | 0.219 | 293 vs 295 |

The counts agree to 3% where v1's first pair was 45% apart. The pixels do not
agree at all, and across two entries and five versions they never have.

**2. (C)'s heading still reads `Three clocks: λ ≠ t ≠`.** The τ has been
dropped from the heading of the panel about τ in v1, v2 and v3, while the
same request fixed (F)'s spelling on the first try. Asked twice, never taken.

Both are now the renderer's. `clocks()` already returns all three symbols, so
the axiom arrives complete in the program whatever the picture's heading says;
and a frame that repeats in a sequence will be the same object drawn twice,
not two drawings — which `duplicateFrames()` and `displayStationary()` need
anyway, since both turn on frames being equal rather than alike.

This is the picture the renderer is built against.
