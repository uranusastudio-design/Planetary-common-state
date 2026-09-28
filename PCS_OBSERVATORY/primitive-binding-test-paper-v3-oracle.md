# Oracle for primitive-binding-test-paper-v3.md — never fed

Kept apart from the paper because every geometric name in a fed file is read
as a statement. Feeding this would add figures the paper never stated.

## What the paper should produce, as of 2026-09-27

Twenty-four drawn, thirty-four refused. **All sixteen entries are reachable.**

The generated sheet `primitive-binding-acceptance-report.md` carries the full
per-card expectation and is regenerated from the binder; this file states what
a correct system should do, which is not the same claim.

### Drawn

| # | Item | Entry | Expected |
| --- | --- | --- | --- |
| 1 | sphere r = 2 at (10,0,3) | 01 | BOUND |
| 2 | ellipsoid (3,2,1) at (0,6,0) | 02 | BOUND |
| 3 | box 4×2×1 at (−6,0,0) | 03 | BOUND |
| 4 | cylinder r = 1, h = 5 at (0,−6,0) | 04 | BOUND |
| 5 | cone with base centre and apex | 05 | BOUND — placed through a named reference point, not a guessed one |
| 6 | nine-point cloud | 06 | BOUND_LOCAL_FRAME · own frame, not merged |
| 7 | four-point ordered curve | 07 | BOUND_LOCAL_FRAME · order declared |
| 17 | cylinder, no centre | 04 | BOUND_LOCAL_FRAME |
| 18 | 球體, no centre | 01 | BOUND_LOCAL_FRAME |
| 19 | cone, no centre | 05 | BOUND_LOCAL_FRAME |
| 20 | three-vertex polyline | 07 | BOUND_LOCAL_FRAME · order NOT declared |
| 11 | vector a = (1,2,3) at (0,0,0), world frame | 11 | BOUND — placed by its point of application, which is not a centre |
| 21 | vector b = (0,0,4), world frame, no point | 11 | BOUND_LOCAL_FRAME — a free vector has no place; the tail at the origin is the picture's choice |

### Refused, each for its own reason

| # | Expected reason |
| --- | --- |
| 21 | PARAMETERS_NOT_IN_SOURCE |
| 22 | INCOMPLETE_PARAMETERS |
| 23 | CONFLICTING_PARAMETERS |
| 24 | INVALID_PARAMETERS |
| 25 | PARAMETERS_NOT_IN_SOURCE — a lone triple after "recorded at" is a location, not a list of points |
| 26 | CONFLICTING_PARAMETERS — claims 3, writes 4 |
| 27 | INCOMPLETE_PARAMETERS — one point is not a path |
| 33 | PARAMETERS_NOT_IN_SOURCE — a vector named without components |
| 34 | INCOMPLETE_PARAMETERS — three numbers are components in a basis; no frame is named |
| 35 | DIMENSION_MISMATCH — S³ is not this dictionary's sphere |

### Not yet reachable — the open gap

Items 8, 9, 10, 12, 13, 14, 15, 16 and their matching refusals state entries
08, 09, 10, 12, 13, 14, 15, 16 and 17 with enough detail to be built or
refused, and the binder produces nothing for them at all. They are not
refused; they are unseen.

The vector field is deliberately left unseen rather than mislabelled: the
vector pattern refuses to claim the word inside "vector field", so entry 12
stays absent until it has a reader of its own.

| Entry | Item | Needs |
| --- | --- | --- |
| 17 4D Point / State | 32 | not frozen; out of scope until it is |

Entries 06 and 07 needed extraction only — the scene already drew them.
Every entry of the dictionary now has both halves. 06 and 07 needed
extraction only; the rest needed a reader and a scene case.

Entry 16 stores a relation rather than a shape, and the one thing it refuses
to infer is which side of ∂Ω is the interior — f < 0 is a common convention,
not a universal one. A source that does not declare it is refused in those
words. What the notation does say is read: strict inequalities put ∂Ω outside
the set and non-strict ones put it inside.

Known limit, recorded rather than hidden: an attribute stated in a FOLLOWING
sentence is not yet read. "Ω = … centred at c. Its interior is declared to be
the shell material." binds only when the declaration is in the same sentence.
Cross-sentence resolution exists for a named reference (entry 13's field U)
and not yet for an attribute.

Entry 15 refuses a bare number as time — that is a curve parameter, which is
entry 07 — and refuses positions with no spatial frame. Both refusals are
carried in the primitive's own words. Writing it found the last of the
reading faults: a semicolon was treated as a full stop, so "r(t) = …; t is
physical time in seconds" was cut in two and the unit, which was right there,
was reported as absent.

Entry 14 will not extract until the comparison and ambiguity policies are
declared, because identical data resolves to different topology under
different policies. No manuscript states them, so this picture declares them
and the card says whose they are.

Entry 13 was the first object defined by naming another: a streamline of U,
where U is stated in a different sentence. Readers now see what the document
has already bound, and a name that resolves to nothing is UNRESOLVED_REFERENCE
rather than an integration against whichever field was at hand.

Entry 12 forced a line this binder now holds everywhere: a formula in a
manuscript is recognised against a closed list of forms, never compiled into
running code. The evaluator is written here; the source's own formula is kept
beside it as provenance. A form outside the list is the dictionary's limit and
says so.

Entry 08 carries a fixed list of families and no general graph z = f(x, y).
The paper's first surface statement named one, and the paper was wrong, not
the code: a frozen entry is not widened to make a fixture pass. The graph
statement now stands as a refusal witness under
REPRESENTATION_NOT_IN_DICTIONARY, which says whose limit it is.

### Must produce no figure at all

Items 33, 34, 36, 37, 38, 39, 40 and 41. A bare term, an adjective, a
compound noun that merely contains a shape word, and a described-but-not-
established structure each bind nothing. An UNBOUND report naming the term
is acceptable; a drawn figure is not.

### One statement written across two sentences

Item 69 binds one REGION with interiorSide NEGATIVE, and its card must carry
`read across a sentence break from: "Its interior is declared to be the shell
material."` — the interior is stated in the second sentence and reading only
the first would report the source as silent about something it said.

Item 70 must NOT join. The following sentence names some other set, so the
region stays UNBOUND under INCOMPLETE_PARAMETERS with no continuation
recorded. The pair is the demonstrability requirement for this rule: one
sample that fires it and one that does not.

## Pass criteria

Automated agreement with this table is evidence only. It does not replace the
per-entry acceptance gates, and it does not replace human visual acceptance
of what appears on the stage.
