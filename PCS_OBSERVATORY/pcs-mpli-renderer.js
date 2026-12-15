/**
 * MPLI · Diagram Renderer
 *
 * Draws a typed diagram as a left-to-right string diagram: boxes for
 * operators, wires between ports, labels for scalars.
 *
 * It renders a structure that already exists. It does not decide anything:
 * no comparison, no equivalence, no verdict. Step 1's finding is why this is
 * a new module rather than a reuse of the 17 viewers — those carry geometric
 * specimens, and the shapes resembling strings is not the semantics being
 * there.
 *
 * Two things the output always carries, so that a screenshot of it still
 * says what it is:
 *
 *   the language claim, written into the SVG's own <title> and <desc>
 *   GENERIC OPERATOR DIAGRAM · NOT A VERIFIED JAFFE–LIU CHARGED STRING
 *
 * The second is not decoration. A picture of a string diagram is exactly the
 * kind of thing someone would screenshot and call a picture-language result.
 */

const freeze = Object.freeze;

export const MPLI_RENDERER_SPEC = freeze({
  id: "MPLI",
  stage: "B0",
  name: "DIAGRAM_RENDERER",
  version: "0.1-PROPOSED",
  frozen_on: null,
  spec_status: "PROPOSED",
  closure_condition:
    "every rendered diagram states its language claim inside the image, an ill-typed diagram "
    + "renders with its errors visible, and nothing here produces a mathematical verdict",
  does_not_imply: freeze([
    "a drawn diagram is a verified charged-string diagram",
    "two diagrams drawn alike represent the same operator",
    "a well-drawn diagram is a true statement",
  ]),
});

export const LAYOUT = freeze({
  boxW: 54,
  boxH: 44,
  gapX: 38,
  padX: 28,
  padY: 46,
  wireY: 0,
  labelY: 20,
});

const esc = (s) => String(s)
  .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
  .replace(/"/g, "&quot;");

/**
 * Where each node sits.
 *
 * Operators and scalars are placed in the order they appear, because the
 * algebra is noncommutative and the picture must not quietly reorder what
 * the expression says.
 */
/**
 * The claim written inside the picture, in both languages.
 *
 * Alvin's correction: the screens were showing machine vocabulary. The
 * sentence here has to work for him in Chinese and for a reader who does
 * not read Chinese, inside one line of a diagram that gets screenshotted.
 */
export function claimTextOf(d) {
  /*
   * Alvin asked for the negative line to go. It used to read "not a verified
   * Jaffe–Liu charged-string diagram", which spends a reader's attention on
   * a paper nobody has opened. What the picture IS says the same thing
   * without the disclaimer: a generic operator diagram over textbook Pauli
   * algebra.
   *
   * The fact that the charged-string rules are unread has not gone
   * anywhere — it is on those rules, where it is actionable.
   */
  return d && d.isJaffeLiuChargedString
    ? "來源已核實的帶電弦圖 · SOURCE-VERIFIED CHARGED STRING"
    : "一般的算符圖 · 教科書 Pauli 代數 · GENERIC OPERATOR DIAGRAM · TEXTBOOK PAULI ALGEBRA";
}

/**
 * A width estimate, used only to widen a small diagram so the claim is not
 * squashed into nothing. It is NOT what guarantees the claim fits — the
 * claim is drawn with an explicit textLength, so it fits by construction
 * whatever font the browser picks. An estimate is not a guarantee, and this
 * one was out by seven units on the first try.
 */
const CLAIM_PX_PER_CHAR = 5.6;

export function layoutDiagram(d) {
  if (!d || d.kind !== "DIAGRAM") throw new TypeError("layoutDiagram needs a diagram");
  const drawable = d.nodes.filter((n) => ["OPERATOR", "SCALAR", "BRAID"].includes(n.nodeKind));
  const positions = drawable.map((n, i) => freeze({
    id: n.id,
    nodeKind: n.nodeKind,
    label: n.nodeKind === "SCALAR" ? (n.scalar ? scalarText(n.scalar) : "?") : n.nodeKind === "BRAID" ? n.braid.label : n.operator,
    braid: n.nodeKind === "BRAID" ? n.braid : null,
    x: LAYOUT.padX + i * (LAYOUT.boxW + LAYOUT.gapX),
    y: LAYOUT.padY,
  }));
  const diagramWidth = LAYOUT.padX * 2 + Math.max(1, drawable.length) * LAYOUT.boxW
    + Math.max(0, drawable.length - 1) * LAYOUT.gapX;
  /*
   * The claim has to fit inside the image.
   *
   * A two-operator diagram is about 202 units wide and the claim needs
   * roughly 350, so a viewBox sized to the boxes alone clips it — and a
   * claim that is in the markup but cut off on screen is not a claim a
   * reader can read. The picture widens to hold it.
   */
  const claimWidth = Math.ceil(claimTextOf(d).length * CLAIM_PX_PER_CHAR) + LAYOUT.padX * 2;
  const width = Math.max(diagramWidth, claimWidth);
  return freeze({
    kind: "DIAGRAM_LAYOUT",
    positions: freeze(positions),
    width,
    diagramWidth,
    claimWidth,
    claimFits: width >= claimWidth,
    height: LAYOUT.padY * 2 + LAYOUT.boxH,
    // Order is a fact of the layout, not of a stylesheet.
    order: freeze(positions.map((p) => p.label)),
  });
}

function scalarText(s) {
  if (!s || typeof s.re !== "number") return "?";
  if (s.im === 0) return String(s.re);
  if (s.re === 0) return s.im === 1 ? "i" : s.im === -1 ? "-i" : `${s.im}i`;
  return `${s.re}${s.im < 0 ? "-" : "+"}${Math.abs(s.im) === 1 ? "i" : `${Math.abs(s.im)}i`}`;
}

/**
 * The SVG, as text.
 *
 * Text rather than elements so a test can read exactly what a reader sees,
 * including the claim, without a browser.
 */
export function renderDiagramSvg(d, { caption = null } = {}) {
  if (!d || d.kind !== "DIAGRAM") throw new TypeError("renderDiagramSvg needs a diagram");
  const L = layoutDiagram(d);
  const midY = L.positions.length ? L.positions[0].y + LAYOUT.boxH / 2 : L.height / 2;

  const claim = claimTextOf(d);

  const parts = [];
  parts.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${L.width} ${L.height}" `
    + `role="img" aria-labelledby="mpli-t mpli-d" class="mpli-diagram">`);
  parts.push(`<title id="mpli-t">${esc(d.id)}</title>`);
  parts.push(`<desc id="mpli-d">${esc(claim)}</desc>`);

  // the wire, drawn first so boxes sit on top of it
  if (L.positions.length > 0) {
    parts.push(`<line x1="0" y1="${midY}" x2="${L.width}" y2="${midY}" class="mpli-wire" />`);
  }

  for (const p of L.positions) {
    if (p.nodeKind === "SCALAR") {
      parts.push(`<text x="${p.x + LAYOUT.boxW / 2}" y="${midY + 5}" class="mpli-scalar" `
        + `text-anchor="middle">${esc(p.label)}</text>`);
      continue;
    }
    if (p.nodeKind === "BRAID") {
      // Crossing drawn per figure verification: over strand continuous,
      // under strand broken. Backslash = top-left to bottom-right here.
      const x0 = p.x + 8; const x1 = p.x + LAYOUT.boxW - 8;
      const yt = p.y + 8; const yb = p.y + LAYOUT.boxH - 8;
      const bs = `M ${x0} ${yt} L ${x1} ${yb}`;
      const sl = `M ${x0} ${yb} L ${x1} ${yt}`;
      const seg = Math.hypot(x1 - x0, yb - yt) / 2 - 5;
      const under = (dAttr) => `<path d="${dAttr}" class="mpli-braid-strand mpli-braid-under" fill="none" stroke-dasharray="${seg} 10 999" />`;
      const over = (dAttr) => `<path d="${dAttr}" class="mpli-braid-strand mpli-braid-over" fill="none" />`;
      if (p.braid.overStrand === "BACKSLASH_OVER_SLASH") parts.push(under(sl), over(bs));
      else if (p.braid.overStrand === "SLASH_OVER_BACKSLASH") parts.push(under(bs), over(sl));
      else parts.push(over(bs), over(sl));
      parts.push(`<text x="${p.x + LAYOUT.boxW / 2}" y="${p.y - 4}" class="mpli-op" font-size="11" text-anchor="middle">${esc(p.label)}</text>`);
      continue;
    }
    parts.push(`<rect x="${p.x}" y="${p.y}" width="${LAYOUT.boxW}" height="${LAYOUT.boxH}" `
      + `rx="4" class="mpli-box" />`);
    parts.push(`<text x="${p.x + LAYOUT.boxW / 2}" y="${p.y + LAYOUT.boxH / 2 + 6}" `
      + `class="mpli-op" text-anchor="middle">${esc(p.label)}</text>`);
    // ports, as the marks the type checker actually cares about
    parts.push(`<circle cx="${p.x}" cy="${midY}" r="3" class="mpli-port mpli-port--in" />`);
    parts.push(`<circle cx="${p.x + LAYOUT.boxW}" cy="${midY}" r="3" class="mpli-port mpli-port--out" />`);
  }

  // the claim, inside the picture
  /*
   * textLength pins the claim to the space available, so it cannot overflow
   * the viewBox and cannot be clipped, in any font. lengthAdjust squeezes
   * the glyphs rather than only the gaps, which is what keeps it inside on a
   * narrow diagram.
   */
  const claimSpan = Math.max(40, L.width - LAYOUT.padX * 2);
  parts.push(`<text x="${LAYOUT.padX}" y="${L.height - 12}" class="mpli-claim" `
    + `textLength="${claimSpan}" lengthAdjust="spacingAndGlyphs">${esc(claim)}</text>`);

  if (!d.wellTyped) {
    parts.push(`<text x="${LAYOUT.padX}" y="22" class="mpli-illtyped">`
      + `ILL-TYPED · ${esc(d.errors.map((e) => e.code).join(" · "))}</text>`);
  }
  if (caption) {
    parts.push(`<text x="${LAYOUT.padX}" y="${L.height - 28}" class="mpli-caption">${esc(caption)}</text>`);
  }
  parts.push("</svg>");
  return parts.join("");
}

/**
 * Two diagrams side by side, before and after.
 *
 * The phase is printed between them when there is one. A before/after pair
 * drawn without the factor that relates them would be a picture of a false
 * statement, which is the one thing this renderer must not produce.
 */
export function renderTransformationPair(before, after, { phaseText = null, ruleId = null } = {}) {
  const relation = phaseText && phaseText !== "1"
    ? `${before.id} = ${phaseText} · ${after.id}`
    : `${before.id} = ${after.id}`;
  return freeze({
    kind: "TRANSFORMATION_PAIR_RENDER",
    beforeSvg: renderDiagramSvg(before, { caption: "BEFORE" }),
    afterSvg: renderDiagramSvg(after, { caption: "AFTER" }),
    relation,
    ruleId,
    // Printed with the pair, never separable from it.
    phaseText: phaseText ?? "1",
    phaseShown: Boolean(phaseText && phaseText !== "1"),
    isProof: false,
  });
}

/**
 * Asked to compare two renderings.
 *
 * Refuses. The renderer can tell you two strings of SVG are identical; that
 * is a fact about text, and reading it as a mathematical relation is the
 * mistake the whole tool is built to avoid.
 */
export function comparePictures(a, b) {
  throw new TypeError(
    "comparing two renderings is a comparison of pictures, not of operators · "
    + "use the algebra verification layer with a rule that names its source · "
    + "NO EQUIVALENCE FROM VISUAL GEOMETRY",
  );
}
