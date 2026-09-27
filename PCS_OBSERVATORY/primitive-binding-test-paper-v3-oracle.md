# Oracle for primitive-binding-test-paper-v3.md — never fed

Kept apart from the paper because every geometric name in a fed file is read
as a statement. Feeding this would add figures the paper never stated.

## What the paper should produce, as of 2026-09-27

Eleven drawn, ten refused. Seven of the sixteen entries are reachable.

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
| 35 | DIMENSION_MISMATCH — S³ is not this dictionary's sphere |

### Not yet reachable — the open gap

Items 8, 9, 10, 11, 12, 13, 14, 15, 16 and the refusals 28–32 state entries
08 through 17 with enough detail to be built or refused, and the binder
produces nothing for them at all. They are not refused; they are unseen.

| Entry | Item | Needs |
| --- | --- | --- |
| 08 Surface | 8 | binder pattern + reader; scene case |
| 09 Mesh | 9 | binder pattern + reader; scene case |
| 10 Volume | 10 | binder pattern + reader; scene case |
| 11 Vector | 11 | binder pattern + reader; scene case |
| 12 Vector Field | 12 | binder pattern + reader; scene case |
| 13 Streamline | 13, 29 | binder pattern + reader; scene case |
| 14 Isosurface | 14, 30 | binder pattern + reader; scene case |
| 15 Trajectory | 15, 28 | binder pattern + reader; scene case |
| 16 Boundary / Region | 16, 31 | binder pattern + reader; scene case |
| 17 4D Point / State | 32 | not frozen; out of scope until it is |

Entries 06 and 07 needed extraction only — the scene already drew them.
The nine above need both halves.

### Must produce no figure at all

Items 33, 34, 36, 37, 38, 39, 40 and 41. A bare term, an adjective, a
compound noun that merely contains a shape word, and a described-but-not-
established structure each bind nothing. An UNBOUND report naming the term
is acceptable; a drawn figure is not.

## Pass criteria

Automated agreement with this table is evidence only. It does not replace the
per-entry acceptance gates, and it does not replace human visual acceptance
of what appears on the stage.
