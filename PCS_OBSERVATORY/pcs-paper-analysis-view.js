/**
 * PCS · Paper Analysis view
 *
 * Renders what the workbench computed. The decisions live there; this file
 * moves text into elements, so the logic can be tested without a browser.
 *
 * The one thing this file is responsible for on its own: the span's origin
 * is printed on the result, not buried in a record. A reader who looks at
 * this page has to be able to see that PCS did not read their paper.
 */

import { analysePassage, CAPABILITIES, SPAN_ORIGIN } from "./pcs-paper-workbench.js?v=paper-analysis-v28-05bac51c";

const STYLE_ID = "pcs-paper-analysis-style";

/*
 * The rows' own style, injected by the component.
 *
 * It used to rely on .fx-whose from the Explorer's injected stylesheet,
 * which this page does not load — so on the real page every annotation ran
 * into the value before it: "BODYvoice AUTHORS". A component that only
 * looks right next to another component is not finished.
 *
 * The first fix put the label in a fixed 170px column, and the real page
 * then wrapped the values eight characters at a time: "USER_ASS / ERTED".
 * So the label stacks above the value by default and only becomes a column
 * where there is room for one. A layout that needs a wide window is a
 * layout that is broken in the window people have.
 */
const CSS = `
  .pa-row { margin: 0 0 10px; padding: 0 0 10px;
    border-bottom: 1px dashed rgba(89,214,255,.16); }
  .pa-row:last-child { border-bottom: 0; }
  .pa-row dt { margin: 0 0 3px; font: 600 .62rem/1.5 var(--mono, monospace);
    letter-spacing: .12em; color: var(--cyan, #22d3ee); }
  .pa-row dd { margin: 0; font: .8rem/1.55 var(--mono, monospace);
    color: var(--text, #fff); overflow-wrap: anywhere; }
  .pa-row .fx-whose { display: block; margin-top: 3px; opacity: .62;
    font-size: .68rem; line-height: 1.5; color: var(--muted, #9fb7d5); }
  @media (min-width: 1100px) {
    .pa-row { display: grid; grid-template-columns: 170px minmax(0, 1fr); gap: 12px; }
    .pa-row dt { margin: 0; }
  }
`;

function ensureStyle(doc) {
  if (!doc || typeof doc.getElementById !== "function") return;
  if (doc.getElementById(STYLE_ID)) return;
  const el = doc.createElement("style");
  el.id = STYLE_ID;
  el.textContent = CSS;
  (doc.head ?? doc.body)?.append?.(el);
}

const $ = (doc, id) => doc.getElementById(id);

const row = (doc, label, value, extra = null) => {
  const dl = doc.createElement("dl");
  dl.className = "fx-row pa-row";
  dl.setAttribute("data-row", label.toLowerCase().replace(/[^a-z0-9]+/g, "-"));
  const dt = doc.createElement("dt"); dt.textContent = label;
  const dd = doc.createElement("dd"); dd.textContent = value;
  if (extra) {
    const s = doc.createElement("small");
    s.className = "fx-whose";
    s.textContent = extra;
    dd.append(s);
  }
  dl.append(dt, dd);
  return dl;
};

/** Draw one analysis. Returns what was written, for tests. */
export function paint(doc, result) {
  ensureStyle(doc);
  const line = $(doc, "pa-line");
  const rows = $(doc, "pa-rows");
  if (rows) rows.innerHTML = "";
  if (line) line.textContent = result.line ?? "";

  const written = [];
  const add = (label, value, extra) => {
    if (rows) rows.appendChild(row(doc, label, value, extra));
    written.push(label);
  };

  if (!result.ready) {
    add("NOT READY", result.reason, result.line);
  } else {
    // First, and deliberately first: where the span came from.
    add("SPAN ORIGIN", result.spanOrigin,
      result.spanIsExtracted
        ? "一個抽取器在文件裡找到的位置"
        : "你貼進來並說它在哪 · PCS 沒有去看過");
    add("SPAN ID", result.spanId);

    if (result.structure) {
      add("BLOCK", `${result.structure.blockKind ?? result.structure.kind}`,
        `voice ${result.reading.voice}`);
    }
    add("POLARITY", result.reading.polarity, result.reading.method);
    add("MODALITY", result.reading.modality, "文本沒說的就是 UNDETERMINED,不猜");

    if (result.claim) {
      add("CLAIM", result.claim.kind,
        result.claim.reason ? `${result.claim.reason} · ${result.claim.line ?? ""}` : (result.claim.line ?? ""));
    }

    if (result.formula) {
      // The record nests the block under `formula`; the text lives there.
      add("FORMULA", result.formula.formula?.text ?? "(none)",
        result.formula.numberStated ? `式 ${result.formula.number.text}` : "沒有式號");
    }
    if (result.inspection) {
      const open = result.inspection.openQuestions ?? [];
      /*
       * The row reports the pipeline axis, not the inspection's internal
       * extractionStatus — that one says EXTRACTED for anything a human
       * pasted, and printing it here would contradict the span above it.
       */
      add("PCS EXTRACTION", result.axes.pcsPipeline,
        `${open.length} 個沒做的檢查 · ${open.map((q) => q.subject).join(", ")}`
        + (result.axes.pcsExtractedNothing ? " · PCS 沒有抽取任何東西" : ""));
    }

    add("SOURCE VERDICT", result.evidence.source?.attribution ?? "NOT_SETTLED",
      result.evidence.source?.line ?? "沒有抽取,所以沒有可判定的來源歸因");
    add("PCS INTEGRITY", result.evidence.representation?.verdict ?? "NOT_SETTLED",
      "PCS 自己畫了什麼 · 跟論文說了什麼是兩回事");
  }

  // the two axes, side panel
  const axes = $(doc, "pa-axes");
  if (axes) {
    axes.innerHTML = "";
    const pairs = result.ready
      ? [
        ["SOURCE ATTRIBUTION", result.axes.sourceAttribution ?? "NOT_SETTLED", "論文說了什麼"],
        ["PCS PIPELINE", result.axes.pcsPipeline ?? "NOT_ATTEMPTED", "PCS 做到了什麼"],
        ["PCS INTEGRITY", result.axes.pcsIntegrity ?? "NOT_SETTLED", "PCS 畫出來的東西有沒有問題"],
        ["MERGED", String(result.axes.merged), "兩條軸不會合成一個判定"],
      ]
      : [["SOURCE ATTRIBUTION", "—", "還沒有輸入"], ["PCS PIPELINE", "—", "還沒有輸入"]];
    for (const [k, v, why] of pairs) {
      const li = doc.createElement("li");
      li.setAttribute("data-axis", k);
      const st = doc.createElement("span");
      st.className = "st";
      st.textContent = v;
      li.append(st);
      const label = doc.createElement("span");
      label.textContent = ` ${k}`;
      li.append(label);
      const dt = doc.createElement("span");
      dt.className = "dt";
      dt.textContent = why;
      li.append(dt);
      axes.appendChild(li);
    }
  }

  const caps = $(doc, "pa-caps");
  if (caps) {
    caps.innerHTML = "";
    for (const c of (result.capabilities ?? CAPABILITIES)) {
      const li = doc.createElement("li");
      li.setAttribute("data-cap", c.id);
      const st = doc.createElement("span");
      st.className = `st ${c.state}`;
      st.textContent = c.state;
      li.append(st);
      const label = doc.createElement("span");
      label.textContent = ` ${c.label}`;
      li.append(label);
      const dt = doc.createElement("span");
      dt.className = "dt";
      dt.textContent = c.detail;
      li.append(dt);
      caps.appendChild(li);
    }
  }

  return Object.freeze({ rows: written, capabilities: (result.capabilities ?? CAPABILITIES).length });
}

/** Wire the page. Returns the controller so a test can drive it. */
export function mountPaperAnalysis(doc = globalThis.document) {
  if (!doc || typeof doc.getElementById !== "function") return null;
  const docIdEl = $(doc, "pa-doc");
  if (!docIdEl) return null;

  const read = () => analysePassage({
    documentId: docIdEl.value,
    page: $(doc, "pa-page")?.value || null,
    passage: $(doc, "pa-passage")?.value ?? "",
    formula: $(doc, "pa-formula")?.value ?? "",
    formulaNumber: $(doc, "pa-number")?.value || null,
    spanOrigin: SPAN_ORIGIN.USER_ASSERTED,
  });

  const analyse = () => paint(doc, read());

  $(doc, "pa-analyse")?.addEventListener("click", analyse);
  $(doc, "pa-reset")?.addEventListener("click", () => {
    for (const id of ["pa-doc", "pa-page", "pa-passage", "pa-formula", "pa-number"]) {
      const el = $(doc, id);
      if (el) el.value = "";
    }
    analyse();
  });

  analyse();
  return { analyse, read };
}

if (typeof document !== "undefined") {
  const start = () => mountPaperAnalysis(document);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
}
