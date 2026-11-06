# Grand acceptance — 2026-09-29

Run by Claude on the live site, reported for Alvin's judgement. The verdicts
below are his own words and nothing else is recorded as passed.

    A  dictionary, tests, attribution conservation     通過 · 凍結
    B  counts, five classes, 63-card ink census        通過 · 凍結
    C  entry 17's two layers, C1–C5                    凍結
    D  the report export, five blocks                  凍結

All four given on 2026-09-29, in that order, C and D after the four defects
the C walk turned up had been fixed and deployed.

Not covered by this freeze, and still open: gate 17.44, which has no verdict
of its own and is carried by the general acceptance of 2026-09-28; and the
covered-label question, which needs a person who has not read the spec.

Live build: `4d-two-layer-v2` · main at `da198988`

## 1 · The dictionary

    16 of 16 3D entries          FROZEN v1.0
    entry 17 · 4D POINT / STATE  FROZEN v1.0 (2026-09-27)
    order violations             none
    currentPrimitive()           null — nothing is mid-flight
    ND_PROJECTION stage          IN_PROGRESS (18 · 4D Vector not started)

## 2 · Machine evidence

    full suite     2468 tests · 0 fail · 1 skipped
    the skip       environment-gated; it has never been verified and is
                   reported as unverified rather than as passing

## 3 · The binding paper, live

`primitive-binding-test-paper-v3.md`, uploaded and analysed on the page:

    27 DRAWN · 6 PLACED · 36 NOT BUILDABLE
    OF THOSE 6 CONTRADICTION · 13 INCOMPLETE · 11 SILENT · NOT A DEFECT
             5 THIS DICTIONARY · 1 NOT SETTLED

    attribution conservation   classified 36, sum 36, holds: true

## 4 · Canvas census — every card on the page

Not "does a canvas exist" but "was anything drawn on it". Read back from the
live page, pixel by pixel:

    63 cards
    27 drawn      every one carries ink (least 503 marks, most 9830)
    36 refused    not one carries ink

This is the guard written after #15 and #17 shipped with correct cards over
empty canvases.

## 5 · Entry 17 — the two layers

Drawn through the deployed module, with the text read back as a reader sees it.

**Truth layer (default):**

    q1 (role UNKNOWN) · q2 (role UNKNOWN) · q3 (role UNKNOWN)
    HIDDEN COORDINATE / q4 = 4 / (not shown on an axis)
    STATE (4D) / (q1, q2, q3, q4) = (1, 2, 3, 4)

**Intuition layer (off by default, switched on):**

    q4 projection cue · not a spatial axis
    4D INTUITION AID / PCS REPRESENTATION / NOT A LITERAL FOURTH SPATIAL AXIS

**Colour encoding (off by default, switched on):**

    q4 ENCODING (COLOUR) / value: 4 · no range implied
    Source coordinate: q4 / Unit: (none) / Semantic role: UNKNOWN
    Encoding: PCS REPRESENTATION

**Collision:**

    STATES AT THIS POSITION (2)
    A : (1, 2, 3, 4) · q4 = 4
    B : (1, 2, 3, 300) · q4 = 300 K
    2 states · 1 position

The two points share a screen position; a test asserts they are not separated.

## 6 · The report export (frozen by Alvin, checked not changed)

    five blocks + appendix, in order
    27 figures carry a drawing; none is blank (least 754 marks)
    the word "Unavailable" appears 0 times


## C · Entry 17's two layers, walked on the live page

Alvin's words on A and B: 通過, 凍結. C was walked after that, and what it
turned up is below. Nothing in C is recorded as passed.

    C1  the control group is hidden until a figure is selected      hidden: true
    C2  P124 switches the axes to q1 q2 q4 and the readout to q3 = 3
    C3  4D AID on → tesseract, cue, three-line label
        4D AID off → nothing of it remains (empty)
    C4  COLOUR → legend names coordinate, unit, role UNKNOWN,
        Encoding: PCS REPRESENTATION
    C5  #19 and #20 name each other in the collision list

### Four defects found by looking, none of which a test had caught

1. **The caption covered the figure.** Entry 17's is the longest in the
   dictionary; on #19 and #20 it covered the drawing completely. Found by
   Alvin opening the card. The card census could never have seen it — it reads
   thumbnails, and thumbnails carry no caption.

2. **The first fix did not fix it.** Capping how far down the drawing started
   kept the picture from being squeezed to nothing and let the caption go on
   covering it. The sentence written in that commit — a caption this long
   should be given a scrollbar — had not been implemented. Found by Claude
   drawing it large locally, after having already reported it fixed.

3. **Two frames on one figure, one labelled x.** The stage drew its generic
   x/y/z frame under the state's own q1/q2/q3 frame. Alvin saw it as ghosting
   while dragging; standing still they overlapped. The ghost was made of an
   axis labelled x, printed on the figure whose first rule is that a name is a
   claim.

4. **The colour switch was named q4 whatever it coloured.** Under P124 it
   colours q3 and still said q4. Alvin's call: the label follows the
   projection.

### And one thing Alvin asked for that was better than what preceded it

The caption folds away behind a control instead of being measured and drawn
around. 196px of a 340px stage became 64px. What is folded is the whole
reading, not a shortened one: a caption that abbreviates what it hides is a
caption that lies about the figure.

## 7 · One thing to look at

In the collision readout a state's tuple prints its raw values,
`B : (1, 2, 3, 300)`, while the same state's hidden coordinate prints
`q4 = 300 K` and the STATE (4D) line prints units throughout. The same number
is shown twice in one frame, once with its unit and once without. Neither is
wrong; they disagree about how much to say. Whether to make the tuple carry
units is a call about what a reader should see, so it is yours.

## 8 · Reserved for you

- **17.44** — no individual verdict; covered by the general acceptance of
  2026-09-28, and recorded as covered rather than walked. You said next budget
  round.
- **The covered-label question** — "show it to someone who has not read the
  spec, with every label hidden: do they think it claims four spatial
  directions?" That is a human gate. A machine can count axes and strokes; it
  cannot answer that. It needs a person who has not seen this work.
- **Any freeze.** Only your own words freeze anything.
