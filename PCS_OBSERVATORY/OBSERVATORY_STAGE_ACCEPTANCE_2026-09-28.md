# Stage acceptance — Observatory source binder, 2026-09-28

One session. The binder went from five primitives to seventeen, entry 17 was
frozen, and the chain from a manuscript to a drawn figure was proven end to
end in production — after it turned out not to be connected.

## State

| | |
| --- | --- |
| 3D dictionary 01–16 | FROZEN v1.0 · verified untouched since the entry 16 freeze `7b4c76c4` |
| 17 4D Point / State | **FROZEN v1.0**, 2026-09-27, by Alvin's word · general acceptance PENDING |
| Source binder | **17 / 17 reachable** — sixteen dictionary entries and the 4D layer |
| Full suite | 2436 tests · 0 fail · 1 skipped (environment-gated, listed as unverified) |
| Live | `binding-17-projections-v1` · pipeline `s3-s5-v18` · whole import chain verified link by link |

What the page reports on `primitive-binding-test-paper-v3.md`:

```
SOURCE PRIMITIVES  26 DRAWN · 6 PLACED · 36 NOT BUILDABLE
OF THOSE  6 CONTRADICTION · 13 INCOMPLETE · 11 SILENT · NOT A DEFECT ·
          5 THIS DICTIONARY · 1 NOT SETTLED
```

## What was built, in order

| Entry | What it needed | The rule it would not break |
| --- | --- | --- |
| 06 point cloud | extraction only | a summary is not the samples |
| 07 curve | extraction only | written order is not declared order |
| 11 vector | reader + scene | three numbers are components in a basis, not a vector |
| 09 mesh | reader + scene | vertices without faces are a point set |
| 08 surface | reader + scene | a general graph is not one of the seven families |
| 10 volume | reader + scene | a grid without values is a container |
| 12 vector field | reader + scene | a formula is recognised, never compiled |
| 13 streamline | reader + scene | the field is named in another sentence, and resolved, not guessed |
| 14 isosurface | reader + scene | the comparison and ambiguity policies are the picture's |
| 15 trajectory | reader + scene | a bare number is a curve parameter, not time |
| 16 region | reader + scene | which side is the interior is declared, never inferred |
| 17 4D state | reader + scene | bound before the fourth coordinate is understood |

## Faults this run found, worst first

1. **Two figures drew nothing, and nothing said so.** `drawPrimitive` switches
   on `object.kind`, and for the isosurface and the region that kind is not
   the entry's name. Fourteen matched by luck. The counts were right, the card
   text was right, the picture was empty, and no test failed. Found by a person
   looking at a thumbnail. A canvas census now runs every drawable figure and
   fails if one leaves no mark — and it caught the next fault within the hour.
2. **Three reading faults, one mistake in three costumes.** A line break ended
   a sentence, a shape read its neighbour's numbers, a semicolon ended a
   statement. Each was the reader's own loss, and each was reported as the
   paper's fault.
3. **A field dropped in the middle.** `mergeBindings()` rebuilt its counts and
   lost `byAttribution`, so a number that was live in the code never reached
   the page. Deployment continuity had been verified; information continuity
   had not.
4. **The region's card claimed a band it never had.** f was written in squared
   units and no gradient was supplied, so entry 16 never evaluated the display
   band — while the card went on saying it showed samples near ∂Ω.

## What the refusals now say

Every refusal carries an attribution, and `attributionOf()` throws on a reason
that has none, so nothing defaults to blaming the source.

| | |
| --- | --- |
| SOURCE_CONTRADICTION | radius 2 and diameter 5; a face indexing a vertex that does not exist |
| SOURCE_INCOMPLETE | an ellipsoid with two of its three semi-axes |
| SOURCE_SILENT | a cylinder named with no size. **Not a defect** |
| DICTIONARY_LIMIT | z = f(x, y); S³. The manuscript is fine; the work is ours |
| UNATTRIBUTED | the reading came up short of what the source declared |

The asymmetry behind the last one: more written than declared can establish a
source contradiction, because a coordinate cannot be invented here; fewer
written than declared establishes nothing, because this extraction channel has
been proven to truncate.

## Still owed by a person

| | |
| --- | --- |
| A1–A3 | point cloud as cube corners, trajectory as a circle, Möbius band — **seen and passed 2026-09-28** |
| A4 | the vector leaves its stated point of application |
| A5 | **#15 isosurface draws a sphere** — was empty, fixed, machine-verified, not yet seen |
| A6 | **#17 region shows interior and a band near ∂Ω** — same |
| A7 | #18 open mesh looks open where #9 looks closed |
| A8 | **#19 the 4D state: one point, with the card saying q₄ is present and off the axes** |
| A9 | the header's second line reads `OF THOSE 6 CONTRADICTION · 13 INCOMPLETE · 11 SILENT · NOT A DEFECT · 5 THIS DICTIONARY · 1 NOT SETTLED` |
| 17.44–17.50 | entry 17's human gates, accepted under a blanket pass; general acceptance PENDING |

## Guardrails, all three now standing

| | What it catches | Born from |
| --- | --- | --- |
| Canvas census | a figure that is counted, described, and draws nothing | #15 and #17 with empty thumbnails, found by eye |
| Conservation | Σ attributions ≠ classified — a split that vanishes, and the quieter one that loses three of five | `mergeBindings()` dropping `byAttribution` |
| End-to-end witness | a value that lives in the code and never reaches the page | verifying deployment continuity and calling it information continuity |

The witness is five sentences carrying one refusal of each attribution, run
through the same two calls ANALYZE makes and out to the header's text. To make
that last link testable the header's lines moved out of inline markup into
`sourcePrimitiveHeadline()`: that markup was unreachable from any test, which
is why a line that could never have appeared went live and only a person
noticed.

## Not built, and named as not built

- **Cross-sentence attributes.** A name resolves across sentences (entry 13's
  field U); an attribute does not. The paper was rewritten to state entry 16's
  interior declaration in one sentence rather than teach the binder to guess.
- **A schematic for the 17 binding.** The text spec was taken from GPT and
  followed; the figure was deliberately left for later, per the routine.

## Files

- `primitive-binding-test-paper-v3.md` — upload this one, whole
- `primitive-binding-acceptance-report.md` — read beside the page, never fed
- `primitive-binding-test-paper-v3-oracle.md` — never fed
