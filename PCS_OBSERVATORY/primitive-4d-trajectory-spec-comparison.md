# Entry 19 — the text, the module and the picture, compared

Three readings of one specification, made in this order and deliberately not
shown to each other while they were made: GPT's sealed text, an implementation
written from that text with no picture in existence, and a schematic drawn
from the same text without being told what the implementation did.

    Text–Visual Agreement is not validation. Independent disagreement is evidence.

This file records what the three readings did to each other. The agreements
matter less than the collisions, and the collisions are kept here with their
dates rather than smoothed into a final account.

## What agreed without being coordinated

Four things the module and the schematic produced separately and alike:

- **Five gates, two operation-level rejections, and the curve still standing.**
  The picture's closing line — *the trajectory geometry remains admitted; only
  the requested derived operation is refused* — is `admissionTrace` returning
  `geometryAdmitted: true`, written by someone who had not seen it.
- **The projected crossing** as a neutral indicator, with nothing moved apart
  and the mark named as PCS's rather than a source vertex.
- **The four-level identity ladder**, matching `TRAJECTORY_KIND`, with the
  worldline panel carrying `Metric not required` — GPT did not relax the rule
  after winning the argument about it.
- **Segment-wise metric signs** with no single label for the whole curve.

## Where my own position lost, before any picture existed

I proposed that PCS may call something a worldline only with a TIME role, a
declared metric, and a definite-signed tangent quantity. GPT rejected the
metric half and named the error exactly: it folds classification into
identity.

    WORLDLINE IDENTITY ≠ CAUSAL CLASSIFICATION
    TIME ROLE + METRIC ⇏ WORLDLINE IDENTITY

The same shape as 18's `VECTOR IDENTITY ≠ METRIC NORM` — a rule I held in 18
and walked straight past in 19. `worldlineIdentity()` carries the
correction in its own comment rather than quietly implementing the better
answer.

## Round 1 — three collisions, all one disease

Every defect in the first schematic was the same: the caption obeyed the rule
and the layout asserted something the caption denied.

**(b2) drew a continuous path in the panel built to refuse one.** Titled
*Ordered samples (no continuity)*, captioned *No continuous path between
them*, and drawn as a dashed curve through every point. A dashed curve is a
continuous-path-shaped visualization; dashing is not an exemption, only a
quieter voice. It also made (b2) and (b4) the same picture, so four panels
offered two shapes.

**(c) left drew arrowheads under the caption "No progression direction is
established."** The rule the panel exists to teach, broken by the panel.

**(e) drew the hidden coordinate as a direction.** Asked to show a curve that
moves only in the hidden coordinate against one that is genuinely constant,
and told to say so if it could not be drawn, GPT drew the first as a vertical
stack of four dots beside the text `P123(γ(λ)) = (0,0,0) for all λ`. The two
panels were distinguishable, and they were distinguishable because the picture
had broken two of 17's rules to make them so.

My ruling on (e), which the module already implemented: **under that
projection the two cases are one point and must be drawn as one point.** The
difference lives in the readout. That is not a failure to draw — it is what
19 has to say, that a projection presses two different worlds into one
picture and the picture alone cannot tell them apart.

## Round 2 — the fix moved the error instead of removing it

The redraw fixed all three panels and broke the gate table, in the same stroke:

    (b1) Samples only       → Stopped at IDENTITY.     No geometry is drawn.
    (b2) Ordered samples    → Stopped at COMPLETENESS. No geometry is drawn.

Both claims are contradicted by the figure's own panels, which draw states in
(b1) and states with adjacency marks in (b2). Two substantive errors under
that:

**A missing continuity claim is not a COMPLETENESS failure, and is not a gate
at all.** Completeness asks whether the required state records are present;
every sample was there. Continuity governs what shape of path may be drawn.
GPT's own §1.1 says an established progression "still does not necessarily
establish a continuous curve" — so having no continuity is the normal
condition of an ordered trajectory, not its failure — and §11 attributes it
`SOURCE_SILENT`.

    A SOURCE_SILENT cannot also be a gate failure.

Otherwise "the author did nothing wrong" and "nothing may be drawn" become the
same sentence, and prising those two apart was the whole of entry 18.

**"No geometry is drawn" conflated no trajectory geometry with an empty
canvas.** What fell at IDENTITY was the trajectory. The states are entry-17
states and were always drawable — the panel itself drew them.

The likely cause is worth recording: told to stop drawing a path, the picture
stopped drawing. The first three defects were the picture saying one thing too
many; this one was the table saying one thing too few, and declaring live
geometry dead.

## Round 3 — accepted, and one thing withdrawn unasked

v2 carried both corrections verbatim: *States can be drawn, but no trajectory
geometry* for (b1), and **All gates pass** for (b2), matching the module's
`TRAJECTORY_VALID` with `pathAdmission` refused.

GPT also removed the vertical double-arrow from (e) on its own. It had been
left standing as an open question, not a ruling — Alvin had not looked at it
and it was not mine to decide — and it came out anyway. (e) is now one dot in
both panels, with the right-hand caption reading *Distinguished from the left
case by the source record*.

## Round 4 — the covered-text test, run by the person

Alvin ran it on 2026-10-05. The captions and titles were cut away and the
panels shuffled, so no answer could be recovered from where a panel had sat.

**(b), four panels, four choices, no labels: four out of four.** And not by a
coin toss between two shapes — the redraw had left three kinds of stroke, and
he used two independent cues to separate them:

    solid, continuous    the source's curve
    dashed, continuous   PCS's interpolation
    dashed, broken       adjacency only

Continuity separated the two dashed panels; stroke separated the two
continuous ones. No panel was told apart by colour. Had round 1's dashed curve
through every point survived, two of these four would have been one picture.

Asked whether he could tell the source's line from ours by eye alone, or only
by reasoning from the rule, his answer was **「一眼就知道」**.

One caveat recorded rather than argued away: he has read the specification.
This establishes that the picture does not contradict itself for someone who
knows it. The gate for a reader who does not know it is still open.

**The second test found the defect.** Three panels mixed together — adjacency,
oriented progression, and the worldline panel from (a) — captions removed,
order shuffled, one question: which of these claim a direction? His answer put
the worldline panel with the oriented one.

So the arrowhead was not a rules-lawyer's point. A person looked at the
picture and read the claim off it.

## The ruling that followed

GPT ruled against the arrowhead, and added two invariants:

    WORLDLINE IDENTITY ⇏ PROGRESSION ORIENTATION
    TIME ROLE          ⇏ TIME ORIENTATION

A source can establish that a curve is a worldline, and that a coordinate
carries a TIME role, without ever stating which way progression runs. A role
says what a coordinate is, not which direction one travels along it. Its own
summary of why this is not a demotion:

    Removing the arrowhead does not make a WORLDLINE an ordinary trajectory.
    It refuses one orientation mark that no evidence supports.

The module already behaved this way — `worldlineClaim` and `PROGRESSION` were
separate fields — so nothing changed in the implementation. What changed is
that the behaviour is now pinned by the witness pair GPT specified, which is
the difference between code that happens to be right and code that will stay
right.

## Round 5 — v3, and what a redraw costs

The arrowhead came off (a)'s worldline panel. The ladder, the `Metric not
required` line and the panel's place as the fourth rung were untouched, which
was the whole of the request.

But v3 is not v2 with one edit. Compared pixel by pixel, all seven panels were
re-rendered and the text shifted throughout — so Alvin's covered-text pass on
v2 does not strictly carry over to v3. Re-checked by eye against what that
pass established: (b) still offers four distinct shapes, (c) left still has no
arrowhead, (e) is still one dot in both panels, (d) and (f) are unchanged in
substance.

**(g) regressed.** The same state is now drawn with different glyphs in
different rows:

    (b2)        ✓  D  C  R  O(grey)
    Tangent     ✓  D  ✓  R  ✗
    Arc length  ✓  ✓  ✓  R  ✗

In v2 the scheme was consistent — blue letter passed, grey letter never
reached, red cross stopped here. Now a blue `R` could mean either of the first
two, and a reader cannot tell how far the evidence got by looking, which is
the single thing that panel exists to show. It is also a panel the request
said not to touch, and one that had already passed a human reading.

**Alvin's decision, 2026-10-05: keep v3 and register the defect** rather than
spend a fourth round on it. The reasoning is that three redraws have each
fixed one panel and damaged another, and (g) is the one panel of the seven
that is destined to be replaced by code — it draws `admissionTrace`'s output,
not geometry. A round spent repairing a figure that will be thrown away buys
nothing, and costs six verified panels their verification.

So the renderer owes this: **the gate strip is drawn from `admissionTrace`,
with one glyph per state and the same glyph every time.** That is where (g) is
settled, not in another schematic.

The agreed picture is stored at
`assets/primitive-schematics/entry-19-trajectory-schematic-v3.webp` so that
what the renderer was built against can still be seen later. Entry 18 kept no
such copy, and its comparison file now points at a schematic nobody can open.

## Still open, and both belong to a person

- **The covered-text test by a reader who has not read the specification.**
  Alvin's four-for-four settles that the picture is self-consistent; it does
  not settle that it teaches.
- **(b2)'s short dashed connectors** — closed on 2026-10-05, on the deployed
  page rather than the schematic. Asked directly whether the two stubs read as
  a path or as neighbours, Alvin said 「看得出來是鄰居 不像路」. The gate that
  remains is the same question put to someone who has not read the
  specification.

The worldline arrowhead is no longer open. It was ruled on and is being
redrawn.

## Status

Text sealed · module and renderer built from the text alone (43 tests, each
rule with a witness that fires and one that does not) · schematic at v3 ·
walked on the deployed page 2026-10-05 and passed by Alvin · **not frozen**:
he said 通過 and did not say 凍結, and the second is a separate act.
See `ENTRY_19_WALK_2026-10-05.md`.
Only Alvin's own words freeze an entry.
