# Entry 20 — the text, the module and the picture, compared

Three readings of one specification, made in that order and kept apart while
they were made: GPT's sealed text, an implementation written from it with no
picture in existence, and a schematic drawn from the same text without being
told what the implementation did.

    Text–Visual Agreement is not validation. Independent disagreement is evidence.

## Where my position lost, before a picture existed

I proposed that values listed at points are never a field — a field is an
assignment rule plus a domain, and a table is evidence rather than a field.

**On a declared finite domain a complete mapping is a field.** Demanding an
analytic rule would refuse a source that had given everything there was to
give. The line is not analytic-against-tabular; it is whether a domain was
established at all.

The other half tightened instead: a source saying its samples come from a
continuous field binds continuous identity and supplies no value between
them. `CONTINUITY CLAIM ≠ FIELD RECONSTRUCTION`.

## Round 1 — three collisions, one of them found by a machine

**(g) G1 and G8 were the same picture without colour.** I converted the panel
to greyscale and the global-zero field and the constant field became one
image: a regular grid of identical dots. In colour one was yellow and the
other grey.

That pair is the one the text spec singles out — *a picture showing no
variation is not a picture of no field* — so the panel existed to make a
distinction that colour alone was carrying, against a ruling from entry 18
that colour may never be the only carrier. Found by desaturating the image,
not by looking at it.

**(g) G6 drew "undefined" as a solid dot**, which is the glyph every valued
sample uses in the same figure, while G7 drew "missing" as a hollow dashed
ring. Undefined is the stronger absence and was drawn as the weaker one — as
present, in fact.

**(b) B3 enclosed a continuous field's samples in a dashed outline.** The
source said the samples come from a continuous field. It said nothing about
where the domain reaches, and a closed curve is an extent.

The third was raised as a question rather than a ruling, because a continuous
field does need *some* way to say a domain exists, and I did not know what it
was.

## Round 2 — two fixes, and a consequence worth more than both

G6 became a ringed ✗, unmistakably "no value here" and clearly distinct from
G7's dashed ring. G1 and G8 separated by dot size, which survives
desaturation — verified the same way it was found.

B3's outline came off. And then the panel for samples-with-a-continuity-claim
became pixel for pixel the panel for samples alone.

**That is correct.** GPT named it better than I had:

    intentional indistinguishability

    SAME VISIBLE EVIDENCE + DIFFERENT SOURCE CLAIM ⇒ SAME GEOMETRY
    EPISTEMIC DIFFERENCE ≠ GEOMETRIC DIFFERENCE

I had said the difference lives in the readout, which describes what is done.
His version says why it must be, and it generalises backwards: entry 19
reached the same place with a curve moving only in the hidden coordinate,
where the temptation was to draw that coordinate as a direction so the two
panels would not look alike. Both times the invented difference is the
failure and the resemblance is the honest result.

His own summary, which is the sentence to keep:

> 不是所有不同的知識狀態都必須被強迫畫成不同的幾何。只有來源證據允許視覺差異
> 時，視覺才有資格不同。

Two further invariants came out of it:

    CONTINUITY CLAIM ALONE     ⇏ DOMAIN SHAPE ADMISSION
    NO DOMAIN-EXTENT EVIDENCE  → NO DOMAIN-EXTENT-SHAPED VISUALIZATION
    DISCRETE DOMAIN MEMBERSHIP ≠ DOMAIN GEOMETRY

## Round 3 — the scar applied by the one it was written about

One defect remained: B2 was separating itself from B1 by colouring its points
blue, so "this domain was declared and is finite" was again riding on a hue.

GPT declined to redraw, and gave the reason himself without being prompted:

> 目前這個圖像生成工具的工作方式不能讓我可靠保證「只改 B2 與 B3、其餘像素完全
> 不動」；重新生成會有整張重算的風險。按照 19 留下的 scar，不能為兩處修改把你
> 已完成灰階與人眼驗收的其他六格重新變成未驗收。

That scar was written in entry 19 after exactly this happened three times.
Here it was applied before it could happen a fourth, by the party it
constrains. So v2 stands, B3's caption is a canonical correction in text, and
B2's membership marks become the renderer's job.

**What the renderer owes, in GPT's own terms:** each declared domain member
gets a small independent marker, *not coloured, not a continuous region*, and
the markers must not connect to one another, form a grid, or form an
enclosure. What a reader should see is `FINITE DECLARED MEMBERSHIP` and not
a regular grid, a continuous domain or a domain boundary.

## What agreed without being coordinated

- (f) divergence admitted beside the 4D curl refused — the pairing that makes
  the refusal a fact about four dimensions rather than about a poor field.
- (e) `df` drawn as a small plane lying on the surface and `∇f` as arrows,
  with the arrows withheld when no metric exists.
- (c) source sample support against PCS display support, as two pictures.
- (d) the same data under two value-type claims.
- (h) five gates, four operation-level rejections, every row stating that the
  field is still admitted.

## Still open, and it belongs to a person

A reader who has not read the specification. Every covered-text check so far —
including the greyscale tests, which are machine checks — establishes that the
figure does not contradict itself for someone who knows the rules. None of
them establishes that it teaches them.

## Status

Text sealed · module built from the text alone (23 tests) · binder reads a 4D
field and refuses to draw one, attributed DICTIONARY_LIMIT · schematic agreed
at v2 with B3's caption corrected in text and B2 owed by the renderer · not
frozen. The agreed picture is stored at
`assets/primitive-schematics/entry-20-field-schematic-v2.webp`.
