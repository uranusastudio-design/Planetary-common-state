# Entry 18 — text spec against the implementation

The point of building the module from the sealed text before the schematic
arrived was to make this comparison mean something. Agreement reached by
writing them together proves nothing; agreement reached separately is
evidence, and disagreement is information.

**Method.** The module `pcs-primitive-4d-vector.js` and its seventeen tests
were written from the sealed text spec, before the six-panel schematic existed.
The canonical spec then arrived in full. Below is every place the three
disagree.

## Where the picture and the text agree — independently

Six panels, checked against the sealed text: three axes carrying coordinate
names only; the arrow labelled `P123(V)` and never `V`; a free vector's tail
marked as a display anchor and PCS representation; `A → A + V` for an anchored
one; two vectors at one projected position drawn without separation, both
fourth components kept; `Displayed length ≠ source norm unless stated`. None of
it was written looking at the other.

## Disagreement 1 — a missing basis is not always the source being silent

**Spec §5:** no frame or basis, and the operation does not need one →
`SOURCE_SILENT`, not a defect. No frame or basis **and the requested operation
needs it** → `SOURCE_INCOMPLETE` *for that operation*, without cancelling the
vector's identity.

**Implementation:** `attributionOf(MISSING_BASIS)` returns `SOURCE_SILENT`
unconditionally.

**Why it matters.** The attribution depends on what was asked for, and my map
has no place to put the question. As it stands, an operation that genuinely
required a basis would report the source as silent when the source is in fact
incomplete for that operation — the map is too generous to the source, which
is the safer direction to be wrong in, but it is still wrong.

**Fix:** `attributionOf` takes the operation, or the binder passes
`operationNeedsBasis` and the classification is made there. Not yet done.

## Disagreement 2 — three components read is not three components written

**Spec §5:** the source declaring four and supplying three is
`SOURCE_INCOMPLETE`. A **parser** reading three where the source declares four,
with truncation not ruled out, is `UNATTRIBUTED / NOT_SETTLED`.

**Implementation:** `MISSING_COMPONENT → SOURCE_INCOMPLETE`, always.

**Why it matters.** This is exactly the scar the binder already carries for
entry 17: `N_read < N_declared` does not prove the source omitted anything,
because this extraction channel has been proven to truncate. Entry 18's module
cannot tell the two apart on its own — it never sees the parser — so the
classification cannot live where I put it.

**Fix:** the module reports the reason; the binder, which knows whether the
count came from the source's own declaration or from what the parser managed
to read, chooses between `SOURCE_INCOMPLETE` and `UNATTRIBUTED`. Not yet done.

## Gap 1 — no guard for coordinate transform vs projection

**Spec §4.12:** a basis or frame transform and a dimensional projection are
different operations.

**Implementation:** nothing prevents a caller from treating a 4×4 frame change
as though it were a projection. Entry 17 carries the same rule and the same
absence.

## Gap 2 — the two questions the schematic did not answer

Asked and still open, and neither the six panels nor the canonical text answers
them as a *picture*:

1. **An indefinite metric.** The text is clear that g(V,V) may be positive,
   negative or zero and that not every metric quantity is a length. The only
   panel with a metric uses a positive-definite one. What a negative g(V,V)
   looks like on screen — how long the arrow is drawn, what the readout says so
   that nobody reads "imaginary length" or "negative length" — is undrawn. So
   is the null vector, whose metric quantity is zero while the vector is not.
2. **Refusals.** A bare tuple, a missing component, a signature contradicting
   its own diagonal. Half of what this dictionary is for is refusal, and what a
   refusal looks like on the page has never been settled. Entry 17 has the same
   gap, so this is consistent rather than new.

## What the implementation has that the text did not ask for

`projectedCollision` returns `merged: false` explicitly rather than leaving it
unstated, mirroring entry 17's record. Harmless, and it keeps the two entries
answering the same question the same way.

## Disagreement 3 — the dictionary declares three projections, the spec names four

**Spec §3.1:** `P123 → v4`, `P124 → v3`, `P134 → v2`, **`P234 → v1`**.

**Implementation:** entry 17's `DECLARED_PROJECTIONS` carries three — P123,
P124, P134 — and entry 18's `projectVector` accepts any three distinct indices,
so P234 works there but has no declared counterpart on the stage.

**Why it matters.** The switcher offers three choices and v1 can never be the
hidden component, so one quarter of the rule 18 is built around cannot be
demonstrated on the page. Rule 8 again: every rule needs a case that fires it,
and "the hidden component follows the projection" is only ever shown for three
of the four coordinates.

**Fix:** add P234 to the declared projections, or state why three are enough.
Either is fine; silently having three while the spec names four is not.

## What the canonical additions confirmed rather than changed

§3.1's ban on hard-coding q4 is the defect the C walk found in entry 17's
colour switch, already fixed there: the label now follows the projection
(`COLOUR q4 / q3 / q2`). §8's four guards are C1–C4 of that walk. §4 ⑪ — a
symbol named t proves nothing — is already a test in this module.

So the canonical spec introduced one new disagreement and confirmed the rest.

## Recognised, and not yet drawn

The binder reads four-component vectors and entry 18's module builds them, but
the stage has no renderer for `VECTOR_4D`. Wiring the two together made the
canvas census go red at once — the guard written after #15 and #17 shipped with
correct cards over empty canvases.

The honest report is the one the dictionary already has a name for: the source
is complete, PCS recognised what it stated, and this dictionary cannot draw it
yet. `REPRESENTATION_NOT_IN_DICTIONARY → DICTIONARY_LIMIT`, which is not a
fault of the source. The card says so in words.

It stays that way until the renderer exists, and the renderer waits on the two
undrawn questions above — what a negative metric quantity looks like, and what
a refusal looks like. Drawing before those are settled would mean inventing a
visual language for them, which is the one thing this entry may not do.

## Divergence between entries 17 and 18, left standing

A sentence that declares four and writes three is `SOURCE_CONTRADICTION` in
entry 17's binder and `SOURCE_INCOMPLETE` in entry 18's spec. 18 follows its
own spec; 17 is frozen and was not touched. The same shape of sentence
therefore receives two different attributions depending on which entry reads
it. Recorded rather than reconciled: GPT has been asked to settle it.
