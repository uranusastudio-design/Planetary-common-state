/**
 * Wrapping a readout value to the card it is drawn on.
 *
 * Entry 22 solved this in its own renderer and the solution stayed there.
 * Entries 18, 19, 20 and 21 each kept a `drawReadout` that draws every value
 * as one line, with no width and no measurement, so a long value runs off the
 * edge and the canvas clips it. Measured on a 280px card, entry 18 drew
 *
 *     display anchor · PCS representation · the tail is not a claim
 *
 * from x = 8 to x = 366. A reader saw about half of it and nothing said the
 * rest existed.
 *
 *     CORRECT VALUE + UNREADABLE PRESENTATION ≠ ACCEPTED RESULT
 *
 * This module has no imports, so the four entries that need it can use it
 * without any of them importing a later entry — 22's renderer already depends
 * on 18's, and the cycle that would create is the reason the fix never
 * travelled in the first place.
 *
 * Nothing is dropped or shortened. A value too long for one line continues on
 * the next, and a single unbreakable token wider than the column is broken
 * where it must be rather than allowed off the edge.
 */

const measure = (ctx, text, font) => {
  if (font && ctx) ctx.font = font;
  const m = ctx && ctx.measureText ? ctx.measureText(String(text)) : null;
  return m && Number.isFinite(m.width) ? m.width : String(text).length * 5.4;
};

/** One token with no break in it, cut where it must be. */
function hardBreak(ctx, word, font, maxWidth) {
  const out = [];
  let rest = String(word);
  while (measure(ctx, rest, font) > maxWidth && rest.length > 1) {
    let cut = rest.length;
    while (cut > 1 && measure(ctx, rest.slice(0, cut), font) > maxWidth) cut -= 1;
    out.push(rest.slice(0, cut));
    rest = rest.slice(cut);
  }
  out.push(rest);
  return out;
}

export function wrapToWidth(ctx, text, font, maxWidth) {
  const width = Number.isFinite(maxWidth) && maxWidth > 8 ? maxWidth : Infinity;
  if (width === Infinity) return Object.freeze([String(text)]);
  const out = [];
  let line = "";
  for (const word of String(text).split(" ")) {
    const next = line ? `${line} ${word}` : word;
    if (line && measure(ctx, next, font) > width) {
      out.push(line);
      const pieces = hardBreak(ctx, word, font, width);
      for (let i = 0; i < pieces.length - 1; i += 1) out.push(pieces[i]);
      line = pieces[pieces.length - 1];
    } else if (!line && measure(ctx, word, font) > width) {
      const pieces = hardBreak(ctx, word, font, width);
      for (let i = 0; i < pieces.length - 1; i += 1) out.push(pieces[i]);
      line = pieces[pieces.length - 1];
    } else {
      line = next;
    }
  }
  if (line) out.push(line);
  return Object.freeze(out.length > 0 ? out : [""]);
}

/** The column a readout value may use, given where it starts and how wide the card is. */
export function valueColumn(ctx, { x = 8, width = null, margin = 8 } = {}) {
  const frame = Number.isFinite(width) ? width
    : (ctx && ctx.canvas && ctx.canvas.width ? ctx.canvas.width : 420);
  return Math.max(40, frame - x - margin);
}
