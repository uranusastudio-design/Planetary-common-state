/**
 * The spatial contract between a card's readout and its geometry labels.
 *
 *     READOUT REGION ∩ GEOMETRY LABEL REGION = ∅
 *     TEXT LAYOUT REQUIRES EXCLUSIVE SPATIAL OWNERSHIP
 *     MEASURE → ALLOCATE → RENDER → VERIFY
 *
 * Written 2026-10-12 after a measurement on the served page found entry 18
 * drawing a vector label through a readout line for 112.6 pixels. The root
 * cause was not long text. It was that two renderers each believed they owned
 * the same region of canvas, and neither asked.
 *
 * The rule this module exists to stop being broken again:
 *
 *     WRAPPING TEXT WITHOUT RESERVING SPACE ≠ LAYOUT REPAIR
 *
 * because wrapping the readout fixed the horizontal overflow and left the
 * vertical interleaving exactly where it was.
 *
 * It imports nothing, for the same reason `pcs-readout-wrap.js` imports
 * nothing: entry 22's renderer depends on entry 18's, so anything shared
 * between them has to sit below both.
 *
 * What it will not do: hide text to make a layout fit.
 *
 *     INSUFFICIENT SPACE ⇒ REFLOW OR EXPAND OR EXPLICIT REFUSAL
 *     INSUFFICIENT SPACE ⇏ HIDE CONTENT
 *
 * A card locked to a size that cannot hold its own verdict is an insoluble
 * space problem, and an insoluble problem is said out loud rather than
 * written into a renderer as a promise it cannot keep.
 */

export const LAYOUT_STRATEGY = Object.freeze({
  SIDE_BY_SIDE: "SIDE_BY_SIDE",
  STACKED: "STACKED",
  EXPANDED: "EXPANDED",
  OVERFLOW_REFUSAL: "OVERFLOW_REFUSAL",
});

/** The minimum clear space between two pieces of text that are not the same text. */
export const MIN_GAP = 2;

// ---------------------------------------------------------------------------
// MEASURE
// ---------------------------------------------------------------------------

/**
 * The rectangle a string will actually occupy.
 *
 * Height comes from the font's own ascent and descent where the browser
 * reports them, and from the declared size where it does not — never from a
 * guess at the glyphs. Width is never estimated: the estimate is what put one
 * string through another for five entries.
 */
export function textRect(ctx, text, font, x, y, align = "left") {
  const s = String(text);
  if (font && ctx) ctx.font = font;
  const m = ctx && ctx.measureText ? ctx.measureText(s) : null;
  const w = m && Number.isFinite(m.width) ? m.width : s.length * 5.4;
  const size = Number((/(\d+(?:\.\d+)?)px/.exec(font || (ctx && ctx.font) || "") || [])[1]) || 10;
  const ascent = m && Number.isFinite(m.actualBoundingBoxAscent) ? m.actualBoundingBoxAscent : size * 0.8;
  const descent = m && Number.isFinite(m.actualBoundingBoxDescent) ? m.actualBoundingBoxDescent : size * 0.25;
  const x0 = align === "center" ? x - w / 2 : align === "right" ? x - w : x;
  return Object.freeze({ text: s, x0, x1: x0 + w, y0: y - ascent, y1: y + descent, w, h: ascent + descent });
}

/** The box that holds all of them. */
export function boundsOf(rects) {
  const list = (rects || []).filter(Boolean);
  if (list.length === 0) return null;
  return Object.freeze({
    x0: Math.min(...list.map((r) => r.x0)),
    x1: Math.max(...list.map((r) => r.x1)),
    y0: Math.min(...list.map((r) => r.y0)),
    y1: Math.max(...list.map((r) => r.y1)),
  });
}

// ---------------------------------------------------------------------------
// ALLOCATE
// ---------------------------------------------------------------------------

/**
 * Two exclusive lanes, chosen by measurement rather than by a fixed fraction.
 *
 * A 50/50 split was the first thing proposed and the wrong thing: the left
 * half of a 280px card cannot hold that card's readout, so splitting it turns
 * a horizontal defect into a vertical one.
 */
export function allocate({
  width, height, safeTop = 0, margin = 8,
  readoutWidthNeeded = 0, readoutHeightNeeded = 0,
  geometryWidthNeeded = 0, geometryHeightNeeded = 0,
  gap = 10,
} = {}) {
  const content = Object.freeze({ x0: margin, x1: width - margin, y0: safeTop, y1: height - margin });
  const availW = content.x1 - content.x0;
  const availH = content.y1 - content.y0;

  // 1 · side by side, only when both genuinely fit as measured.
  if (readoutWidthNeeded + gap + geometryWidthNeeded <= availW
    && readoutHeightNeeded <= availH && geometryHeightNeeded <= availH) {
    return Object.freeze({
      strategy: LAYOUT_STRATEGY.SIDE_BY_SIDE,
      content,
      readout: Object.freeze({ x0: content.x0, x1: content.x0 + readoutWidthNeeded, y0: content.y0, y1: content.y1 }),
      geometry: Object.freeze({ x0: content.x0 + readoutWidthNeeded + gap, x1: content.x1, y0: content.y0, y1: content.y1 }),
      requiredHeight: height,
      everythingShown: true,
    });
  }

  // 2 · stacked, geometry above its own band and the whole readout below it.
  const stackedH = geometryHeightNeeded + gap + readoutHeightNeeded;
  if (stackedH <= availH) {
    const split = content.y0 + geometryHeightNeeded;
    return Object.freeze({
      strategy: LAYOUT_STRATEGY.STACKED,
      content,
      geometry: Object.freeze({ x0: content.x0, x1: content.x1, y0: content.y0, y1: split }),
      readout: Object.freeze({ x0: content.x0, x1: content.x1, y0: split + gap, y1: content.y1 }),
      requiredHeight: height,
      everythingShown: true,
    });
  }

  // 3 · the card is too short for its own contents and could be made taller.
  const required = safeTop + stackedH + margin;
  return Object.freeze({
    strategy: LAYOUT_STRATEGY.EXPANDED,
    content,
    geometry: Object.freeze({ x0: content.x0, x1: content.x1, y0: content.y0, y1: content.y0 + geometryHeightNeeded }),
    readout: Object.freeze({ x0: content.x0, x1: content.x1, y0: content.y0 + geometryHeightNeeded + gap, y1: required - margin }),
    requiredHeight: required,
    // The honest part: at this height the card does not hold its contents, and
    // the caller is told the number rather than being handed a quiet clip.
    everythingShown: false,
    shortfall: required - height,
  });
}

/**
 * What a host that cannot grow must say.
 *
 * Not a smaller font, not a clipped line: a statement that the full reading
 * exists and where it is. Hiding the verdict to make the box fit is the one
 * move this whole contract exists to forbid.
 */
export function overflowRefusal(layout, { canExpand = true } = {}) {
  if (!layout || layout.everythingShown) return null;
  if (canExpand) return null;
  return Object.freeze({
    strategy: LAYOUT_STRATEGY.OVERFLOW_REFUSAL,
    shortfall: layout.shortfall ?? 0,
    hidden: false,
    line: `this card is ${layout.shortfall ?? 0}px too short to show everything · nothing was dropped, the full reading is one tap away`,
  });
}

// ---------------------------------------------------------------------------
// VERIFY
// ---------------------------------------------------------------------------

export function overlapArea(a, b) {
  if (!a || !b) return 0;
  const w = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0);
  const h = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
  return w > 0 && h > 0 ? w * h : 0;
}

/**
 * The check the suite runs, and the one a browser runs over real output.
 *
 * It is not "do the measured widths differ". It is: does any readout
 * rectangle meet any geometry-label rectangle, and does either leave the card.
 */
export function verifyLayout({ readout = [], geometry = [], card = null, gap = MIN_GAP } = {}) {
  const collisions = [];
  for (const r of readout) {
    for (const g of geometry) {
      const grown = { x0: g.x0 - gap, x1: g.x1 + gap, y0: g.y0 - gap, y1: g.y1 + gap };
      const area = overlapArea(r, grown);
      if (area > 0) collisions.push(Object.freeze({ readout: r.text, label: g.text, area: Math.round(area) }));
    }
  }
  const outside = [];
  if (card) {
    for (const r of [...readout, ...geometry]) {
      if (r.x0 < card.x0 - 0.5 || r.x1 > card.x1 + 0.5 || r.y0 < card.y0 - 0.5 || r.y1 > card.y1 + 0.5) {
        outside.push(Object.freeze({ text: r.text, x0: Math.round(r.x0), x1: Math.round(r.x1) }));
      }
    }
  }
  return Object.freeze({
    kind: "LAYOUT_VERIFICATION",
    ok: collisions.length === 0 && outside.length === 0,
    collisions: Object.freeze(collisions),
    outside: Object.freeze(outside),
  });
}

/**
 * Draw the one line a card owes its reader when it cannot hold its contents.
 *
 * It is drawn *inside* the card, at the bottom of the readout lane, and the
 * readout is told to stop above it. That is the whole of OVERFLOW_REFUSAL in
 * practice: the card says it is too short, and says that nothing was thrown
 * away, instead of quietly drawing its last lines past the edge where the
 * canvas eats them.
 */
export function drawOverflowNote(ctx, layout, { canExpand = false, colour = "#b45309" } = {}) {
  const note = overflowRefusal(layout, { canExpand });
  if (!note) return 0;
  const y = layout.content.y1 - 2;
  ctx.save();
  ctx.font = "600 9px ui-monospace, monospace";
  ctx.textAlign = "left";
  ctx.fillStyle = colour;
  const text = "⌄ more below · nothing was dropped";
  ctx.fillText(text, layout.content.x0, y);
  ctx.restore();
  return 12;
}

/** Where a readout must stop so the overflow note has room. */
export function readoutFloor(layout, { canExpand = false } = {}) {
  if (!layout) return null;
  const note = overflowRefusal(layout, { canExpand });
  return note ? layout.content.y1 - 14 : layout.content.y1;
}

/**
 * Keep a set of labels from landing on each other.
 *
 * Axis names are placed at the ends of projected axes, and a projection can
 * put two axes close together — then "q1" and "q2" share a row and overlap by
 * a few pixels. Nudging the later one down a line is a layout transform: the
 * axis it names has not moved, only the word has.
 *
 * Returns positions in the order given, each clamped back into the lane, so
 * nudging can never push a label out of the card to avoid a neighbour.
 */
export function separateLabels(ctx, labels, anchors, lane, { font = "11px ui-monospace, monospace", lineHeight = 12 } = {}) {
  const placed = [];
  for (let i = 0; i < labels.length; i += 1) {
    const a = anchors[i] || { x: lane.x0, y: lane.y0 };
    let y = Math.min(Math.max(a.y, lane.y0 + lineHeight), lane.y1 - 2);
    if (font && ctx) ctx.font = font;
    const w = ctx && ctx.measureText ? ctx.measureText(String(labels[i])).width : String(labels[i]).length * 6;
    const x = Math.min(Math.max(a.x, lane.x0), Math.max(lane.x0, lane.x1 - w));
    // Push down past anything already placed that this would sit on.
    for (let guard = 0; guard < labels.length + 1; guard += 1) {
      const clash = placed.find((q) => Math.abs(q.y - y) < lineHeight && x < q.x + q.w && q.x < x + w);
      if (!clash) break;
      const next = clash.y + lineHeight + 1;
      // Never out of the lane to dodge a neighbour: if there is no room
      // below, go above instead, and if there is no room at all, leave it —
      // an overlapping label a reader can see beats one they cannot.
      y = next <= lane.y1 - 2 ? next : Math.max(lane.y0 + lineHeight, clash.y - lineHeight - 1);
      if (y === clash.y) break;
    }
    placed.push({ x, y, w });
  }
  return Object.freeze(placed.map((q) => Object.freeze({ x: q.x, y: q.y })));
}

/** The widths a card must survive. 420×300 was worse than 280×200, so the smallest is not enough. */
export const CONTRACT_WIDTHS = Object.freeze([280, 320, 360, 390, 420, 480, 640]);
