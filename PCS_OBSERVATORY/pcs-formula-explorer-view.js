/**
 * pcs-formula-explorer-view.js — the Formula & Model Explorer on the page.
 *
 * Wires the input box in index.html to the two modules that already do the
 * work, and renders the research card. It holds no judgement of its own: if
 * a sentence appears on screen here, some record upstream said it.
 *
 * The one thing this file is responsible for on its own is not letting the
 * card look like more than it is. A list of compatible dictionary entries is
 * the most persuasive thing on the screen, and a reader who skims it will
 * read "this formula is a vector field". So every candidate carries its
 * reason inline, the word COMPATIBLE is in the heading, and the three
 * boundaries are printed rather than implied.
 */

import { userExpression, parseSyntax } from "./pcs-formula-input.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { formulaResearchCard } from "./pcs-formula-card.js?v=closure-walks-offgraph-v45-ff5c8e6c";

import { bilingual, hasWords } from "./pcs-human-words.js?v=closure-walks-offgraph-v45-ff5c8e6c";

const STYLE_ID = "pcs-formula-explorer-style";

const CSS = `
  .fx-diagnosis dt { letter-spacing: .1em; }
  .fx-diagnosis--structure-read dt { color: var(--green, #22c55e); }
  .fx-diagnosis--no-input dt,
  .fx-diagnosis--corpus-not-connected dt,
  .fx-diagnosis--not-formalized dt { color: var(--muted, #9fb7d5); }
  .fx-whose { display: block; opacity: .62; margin-top: 2px; }
  .fx-en { display: block; margin-top: 2px; opacity: .55; font-style: normal;
    font-size: .66rem; letter-spacing: .02em; }
  .fx-diagnosis dd .fx-en { opacity: .45; }
.formula-explorer-result { margin-top: 8px; }
.fx-card { display: grid; gap: 6px; padding: 8px 10px; border: 1px solid rgba(31,77,120,.78); border-left-width: 3px; border-radius: 8px; background: rgba(5,25,38,.7); }
.fx-card[data-parsed=false] { border-left-color: #f59e0b; }
.fx-card[data-parsed=true] { border-left-color: #22d3ee; }
.fx-expr { margin: 0; font: .72rem/1.6 ui-monospace, monospace; color: #cfe8ff; overflow-wrap: anywhere; }
.fx-row { display: grid; grid-template-columns: minmax(0, 13ch) 1fr; gap: 1px 8px; }
.fx-row dt { margin: 0; font: 700 .55rem/1.6 ui-monospace, monospace; letter-spacing: .06em; color: #7f9db8; }
.fx-row dd { margin: 0; font-size: .6rem; line-height: 1.6; color: #cfe8ff; overflow-wrap: anywhere; }
.fx-cand { margin: 0; padding: 0; list-style: none; display: grid; gap: 3px; }
.fx-cand li { font-size: .6rem; line-height: 1.5; color: #9fe8c8; }
.fx-cand small { display: block; color: #7f9db8; }
.fx-unresolved li { color: #fbbf24; }
.fx-region { border-left: 2px solid rgba(31,77,120,.75); padding: 4px 0 4px 8px; margin: 4px 0; display: grid; gap: 3px; }
.fx-region--literature { border-left-color: rgba(96,165,250,.8); }
.fx-region--geometry { border-left-color: rgba(148,163,184,.65); }
.fx-region-title { margin: 0 0 2px; font-size: .62rem; letter-spacing: .12em; color: #9ec5e8; font-weight: 600; }
.fx-region-note { margin: 2px 0 0; font-size: .55rem; line-height: 1.6; color: #7f9db8; }
.fx-precision dt { color: #9ec5e8; }
.fx-bounds { margin: 2px 0 0; font-size: .55rem; line-height: 1.6; color: #7f9db8; border-top: 1px solid rgba(31,77,120,.5); padding-top: 4px; }
.fx-specimen { display: inline-block; margin-top: 4px; padding: 3px 8px; border: 1px solid rgba(34,211,238,.45); border-radius: 999px; font: 700 .55rem/1.5 ui-monospace, monospace; letter-spacing: .06em; color: #22d3ee; text-decoration: none; }
.fx-specimen:hover, .fx-specimen:focus { background: rgba(34,211,238,.12); border-color: #22d3ee; }
`;

function ensureStyle(doc) {
  if (doc.getElementById(STYLE_ID)) return;
  const el = doc.createElement("style");
  el.id = STYLE_ID;
  el.textContent = CSS;
  doc.head?.append(el);
}

const row = (doc, label, value) => {
  const dt = doc.createElement("dt"); dt.textContent = label;
  const dd = doc.createElement("dd"); dd.textContent = value;
  return [dt, dd];
};

/*
 * Two regions, because one list let a reader add facts together.
 *
 * GPT's sentence after reading the fifty-two:
 *
 *   PCS 認得公式 ≠ PCS 能畫出公式 ≠ PCS 已證明公式
 *
 * Those are three different questions and the card used to answer them in
 * one column, in the order they happened to be produced. A reader scanning
 * downwards saw "found in the literature" and "no drawing available" as two
 * halves of one verdict. They are not halves of anything: the corpus is
 * asked whether this formula is known, the dictionary is asked whether PCS
 * can draw it, and neither answer constrains the other.
 *
 * Which diagnosis belongs to which region is decided here, once, by name.
 */
const LITERATURE = new Set(["CORPUS_MATCH", "CORPUS_AMBIGUOUS", "NO_CORPUS_MATCH", "CORPUS_NOT_CONNECTED"]);
const GEOMETRY = new Set(["NO_DICTIONARY_MATCH", "UNSUPPORTED_RELATION"]);

const region = (doc, cls, zh, en) => {
  const sec = doc.createElement("section");
  sec.className = `fx-region fx-region--${cls}`;
  const h = doc.createElement("h4");
  h.className = "fx-region-title";
  h.textContent = zh;
  const small = doc.createElement("small");
  small.className = "fx-en";
  small.textContent = en;
  h.append(small);
  sec.append(h);
  return sec;
};

/** The card as elements. Exported so a test can read it without a browser. */
export function renderFormulaCard(doc, card, syntax) {
  ensureStyle(doc);
  const box = doc.createElement("div");
  box.className = "fx-card";
  box.dataset.parsed = String(Boolean(syntax?.parsed));

  const expr = doc.createElement("p");
  expr.className = "fx-expr";
  // As typed. Never a normalised or prettified version.
  expr.textContent = card.expression;
  box.append(expr);

  const dl = doc.createElement("dl");
  dl.className = "fx-row";
  /*
   * These two rows were the last identifiers on this card. The diagnosis
   * rows had been converted and these had not, because they are older and
   * sit above them — a row-by-row pass does not look at the rows it already
   * walked past.
   */
  dl.append(...row(doc, "這段從哪來 / Where this came from",
    hasWords(card.evidenceClassification)
      ? `${bilingual(card.evidenceClassification).zh} / ${bilingual(card.evidenceClassification).en}`
      : card.evidenceClassification));
  dl.append(...row(doc, "來源 / Source", card.sourceReferenceNote));
  if (card.structures.length) {
    dl.append(...row(doc, "PCS 讀到的形狀 / Shapes PCS read",
      card.structures.map((x) => (hasWords(x) ? bilingual(x).zh : x)).join("、")));
  }
  if (card.statedConditions.length) {
    dl.append(...row(doc, "寫出來的條件 / Conditions stated", card.statedConditions.join(" · ")));
  }
  box.append(dl);

  let candidateBlock = null;
  if (card.candidates.length) {
    const h = doc.createElement("dl");
    h.className = "fx-row";
    const dt = doc.createElement("dt");
    // COMPATIBLE is in the label, not only in the small print.
    dt.textContent = "STRUCTURE COMPATIBLE";
    const dd = doc.createElement("dd");
    const ul = doc.createElement("ul");
    ul.className = "fx-cand";
    for (const c of card.candidates) {
      const li = doc.createElement("li");
      /*
       * matchedOn holds the same structure codes as the STRUCTURE row, so
       * it leaks the same identifiers; it is read through the same words.
       */
      const on = c.matchedOn.map((x) => (hasWords(x) ? bilingual(x).zh : x)).join("、");
      const name = hasWords(c.primitive)
        ? `${bilingual(c.primitive).zh} / ${bilingual(c.primitive).en}`
        : c.primitive;
      li.setAttribute("data-primitive", c.primitive);
      li.textContent = `${name} — 因為式子裡${on} / matched on `
        + `${c.matchedOn.map((x) => (hasWords(x) ? bilingual(x).en : x)).join(", ")}`;
      const why = doc.createElement("small");
      why.textContent = c.because;
      li.append(why);
      const link = card.specimenLinks.find((l) => l.primitive === c.primitive);
      if (link) {
        const a = doc.createElement("a");
        a.className = "fx-specimen";
        a.setAttribute("href", link.href);
        a.setAttribute("target", "_blank");
        a.setAttribute("rel", "noopener");
        a.textContent = link.label;
        const note = doc.createElement("small");
        note.textContent = link.note;
        li.append(a, note);
      }
      ul.append(li);
    }
    dd.append(ul);
    h.append(dt, dd);
    // Held, not appended: the drawings are the geometry region's answer and
    // the region does not exist yet at this point in the paint.
    candidateBlock = h;
  }

  /*
   * A6 · one row per named state.
   *
   * This used to be a single NOT ESTABLISHED heading over a list of
   * sentences, and five different facts shared it: an empty box, an
   * unreadable input, a question with no relation in it, a formula the
   * dictionary does not cover, and conditions the reader did not state. They
   * read as one error, and the one people reached for was "the database is
   * disconnected" — which was never any of them.
   *
   * Each state now prints its own name, and the two about PCS's own wiring
   * print on every card so their absence cannot be read as an answer.
   */
  const diagnosisRow = (d) => {
      const row = doc.createElement("dl");
      row.className = `fx-row fx-diagnosis fx-diagnosis--${d.code.toLowerCase().replace(/_/g, "-")}`;
      row.setAttribute("data-diagnosis", d.code);
      /*
       * Alvin's correction: the label used to be the enum name. A reader
       * saw CORPUS_NOT_CONNECTED, which is an identifier for a program.
       * Now the row carries a Chinese sentence for him and an English one
       * for readers who do not read Chinese, and the code travels in
       * data-diagnosis for provenance — where a machine looks, not a person.
       */
      const w = bilingual(d.code);
      const dt = doc.createElement("dt");
      dt.textContent = w.zh;
      const dtEn = doc.createElement("small");
      dtEn.className = "fx-en";
      dtEn.textContent = w.en;
      dt.append(dtEn);
      const dd = doc.createElement("dd");
      dd.textContent = d.line;
      if (w.noteZh) {
        const note = doc.createElement("small");
        note.className = "fx-whose";
        note.textContent = w.noteZh;
        dd.append(note);
      }
      if (w.noteEn) {
        const noteEn = doc.createElement("small");
        noteEn.className = "fx-whose fx-en";
        noteEn.textContent = w.noteEn;
        dd.append(noteEn);
      }
      row.append(dt, dd);
      return row;
  };

  if (card.diagnostics && card.diagnostics.length) {
    const lit = region(doc, "literature", "文獻辨識", "Literature identification");
    const geo = region(doc, "geometry", "幾何表達", "Geometric expression");
    if (candidateBlock) geo.append(candidateBlock);
    const rest = [];
    for (const d of card.diagnostics) {
      const el = diagnosisRow(d);
      if (LITERATURE.has(d.code)) lit.append(el);
      else if (GEOMETRY.has(d.code)) geo.append(el);
      else rest.push(el);
    }
    /*
     * The locator's precision rides with the entry it belongs to, inside the
     * literature region. It was carried all the way from the corpus and
     * dropped one line before the screen; now it is printed where the
     * citation is, so "Chapter 5" and "Lex II" stop looking like the same
     * kind of promise.
     */
    for (const e of (card.corpus?.entries || [])) {
      if (!e.locatorPrecision || !hasWords(e.locatorPrecision)) continue;
      const w = bilingual(e.locatorPrecision);
      const dl = doc.createElement("dl");
      dl.className = "fx-row fx-precision";
      dl.setAttribute("data-locator-precision", e.locatorPrecision);
      const dt = doc.createElement("dt");
      dt.textContent = w.zh;
      const dtEn = doc.createElement("small");
      dtEn.className = "fx-en";
      dtEn.textContent = w.en;
      dt.append(dtEn);
      /*
       * The citation itself is one row above, in the corpus answer. Printing
       * it again here made the card read as two findings where there is one,
       * so this row carries only what it adds: how far the locator reaches.
       */
      const dd = doc.createElement("dd");
      dd.textContent = w.noteZh;
      const noteEn = doc.createElement("small");
      noteEn.className = "fx-whose fx-en";
      noteEn.textContent = w.noteEn;
      dd.append(noteEn);
      dl.append(dt, dd);
      lit.append(dl);
    }
    /*
     * Said out loud, in the geometry region, because this is the exact
     * place a reader was adding the two answers together.
     */
    if (geo.children.length > 1) {
      const n = doc.createElement("p");
      n.className = "fx-region-note";
      n.textContent = "不影響文獻辨識結果 / This does not affect what the literature search found";
      geo.append(n);
    }
    if (lit.children.length > 1) box.append(lit);
    if (geo.children.length > 1) box.append(geo);
    for (const el of rest) box.append(el);
  } else {
    if (candidateBlock) box.append(candidateBlock);
    if (card.missingOrUnresolved.length) {
    // A card built before A6. Kept so an older record still renders.
    const u = doc.createElement("dl");
    u.className = "fx-row";
    const dt = doc.createElement("dt"); dt.textContent = "NOT ESTABLISHED";
    const dd = doc.createElement("dd");
    const ul = doc.createElement("ul");
    ul.className = "fx-cand fx-unresolved";
    for (const m of card.missingOrUnresolved) {
      const li = doc.createElement("li"); li.textContent = m; ul.append(li);
    }
      dd.append(ul); u.append(dt, dd); box.append(u);
    }
  }

  // Printed, not implied. These are the three sentences the feature turns on.
  const bounds = doc.createElement("p");
  bounds.className = "fx-bounds";
  bounds.textContent = "結構相容 ≠ 數學等價 · 畫得出來 ≠ 證明 · 縮小範圍 ≠ 解決問題";
  box.append(bounds);

  return box;
}

/** Read the box, build the card, put it on the page. */
export function analyseInput(doc, raw) {
  const expression = userExpression({ raw });
  const syntax = parseSyntax(expression);
  const card = formulaResearchCard({ expression, syntax });
  return { expression, syntax, card, element: renderFormulaCard(doc, card, syntax) };
}

export function mountFormulaExplorer(doc = globalThis.document) {
  if (!doc || typeof doc.getElementById !== "function") return null;
  const input = doc.getElementById("formula-explorer-input");
  const button = doc.getElementById("formula-explorer-analyse");
  const out = doc.getElementById("formula-explorer-result");
  if (!input || !button || !out) return null;

  const run = () => {
    const { element } = analyseInput(doc, input.value);
    out.replaceChildren(element);
  };
  button.addEventListener("click", run);
  // The input stays as the user left it, so they can keep narrowing the same
  // gap rather than retyping it — the brief's seventh acceptance item.
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); run(); }
  });
  return { input, button, out, run };
}

if (typeof document !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => mountFormulaExplorer());
  } else {
    mountFormulaExplorer();
  }
}
