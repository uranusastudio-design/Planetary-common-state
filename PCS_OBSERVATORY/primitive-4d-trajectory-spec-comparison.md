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

## Still open, and both belong to a person

- **(b2)'s short dashed connectors.** They no longer form a path through every
  point. Whether a first-time reader takes a stroke drawn between two points
  as "it went along here" is not a machine test.
- **The arrowhead on the worldline panel in (a).** Its caption establishes
  spacetime/history semantics and a TIME role, and says nothing about
  progression direction — while panel (c) exists to teach that an arrowhead
  requires exactly that. "History" may carry direction to a human ear; a
  human ear is not the source.

Neither was ruled on. The covered-text test on (b)'s four panels has not been
run by anyone who has not read the specification.

## Status

Text sealed · module built from the text alone (30 tests, each rule with a
witness that fires and one that does not) · schematic at v2 · not frozen.
Only Alvin's own words freeze an entry.
