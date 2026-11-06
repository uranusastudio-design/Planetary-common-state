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

import { analysePassage, CAPABILITIES, SPAN_ORIGIN } from "./pcs-paper-workbench.js?v=knowledge-panel-v48-1d59016d";
import { bilingual, hasWords, capabilityWords } from "./pcs-human-words.js?v=knowledge-panel-v48-1d59016d";
import { leanProjectFiles, PINNED } from "./pcs-lean-export.js?v=knowledge-panel-v48-1d59016d";
import { writeZip } from "./pcs-zip.js?v=knowledge-panel-v48-1d59016d";
import { importResult, REPORTED_STATUS } from "./pcs-lean-import.js?v=knowledge-panel-v48-1d59016d";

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
  .pa-row .fx-en { opacity: .45; }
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

/**
 * A row.
 *
 * `code` is the state's identifier and goes in data-state, where a machine
 * and an export can find it. What a reader sees is the two sentences.
 * Alvin's correction: the screens were showing identifiers, and a person
 * cannot read USER_ASSERTED.
 */
const row = (doc, label, code, extra = null) => {
  const dl = doc.createElement("dl");
  dl.className = "fx-row pa-row";
  dl.setAttribute("data-row", label.toLowerCase().replace(/[^a-z0-9]+/g, "-"));
  const dt = doc.createElement("dt");
  dt.textContent = label;
  const dd = doc.createElement("dd");

  if (code !== null && code !== undefined && hasWords(code)) {
    dl.setAttribute("data-state", code);
    const w = bilingual(code);
    dd.textContent = w.zh;
    const en = doc.createElement("small");
    en.className = "fx-whose fx-en";
    en.textContent = w.en;
    dd.append(en);
    if (w.noteZh) {
      const n = doc.createElement("small");
      n.className = "fx-whose";
      n.textContent = w.noteZh;
      dd.append(n);
    }
    if (w.noteEn) {
      const ne = doc.createElement("small");
      ne.className = "fx-whose fx-en";
      ne.textContent = w.noteEn;
      dd.append(ne);
    }
  } else {
    // Not a state — a literal value such as the expression the reader typed.
    dd.textContent = code === null || code === undefined ? "" : String(code);
  }

  if (extra) {
    const x = doc.createElement("small");
    x.className = "fx-whose";
    x.textContent = extra;
    dd.append(x);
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
    add("這段還不能分析 / Not ready", null, result.line);
  } else {
    // First, and deliberately first: where the span came from.
    add("這段從哪來 / Where this came from", result.spanOrigin);
    add("位置代號 / Span id", result.spanId);

    if (result.structure) {
      add("這是什麼 / What this is", result.structure.blockKind ?? result.structure.kind);
      add("誰在說 / Whose words", result.reading.voice);
    }
    add("肯定還是否定 / Polarity", result.reading.polarity, result.reading.method);
    add("口氣 / How it is stated", result.reading.modality);

    if (result.claim) {
      add("當成一個主張記下來 / Recorded as a claim", null,
        result.claim.reason ? `${result.claim.reason} · ${result.claim.line ?? ""}` : (result.claim.line ?? ""));
    }

    if (result.formula) {
      // The record nests the block under `formula`; the text lives there.
      add("公式 / Formula", result.formula.formula?.text ?? "(none)",
        result.formula.numberStated
          ? `式 ${result.formula.number.text}`
          : "沒有式號 / no equation number");
    }
    if (result.inspection) {
      const open = result.inspection.openQuestions ?? [];
      /*
       * The row reports the pipeline axis, not the inspection's internal
       * extractionStatus — that one says EXTRACTED for anything a human
       * pasted, and printing it here would contradict the span above it.
       */
      /*
       * The subjects used to print as their identifiers — SYMBOL_DEFINED,
       * ASSUMPTION_STATED. A reader wants to know which checks were not
       * made, and those are the names of the checks, not sentences.
       */
      const notChecked = open
        .map((q) => (hasWords(q.subject) ? bilingual(q.subject).zh : q.subject))
        .join("、");
      add("PCS 讀出了什麼 / What PCS read out", result.axes.pcsPipeline,
        `${open.length} 個檢查沒做 / ${open.length} checks not made · ${notChecked}`);
    }

    add("這篇論文有沒有講 / Does the paper say it",
      result.evidence.source?.attribution ?? "NOT_SETTLED");
    add("PCS 畫的東西有沒有問題 / Is PCS's own output sound",
      result.evidence.representation?.verdict ?? "NOT_SETTLED");
  }

  // the two axes, side panel
  const axes = $(doc, "pa-axes");
  if (axes) {
    axes.innerHTML = "";
    const pairs = result.ready
      ? [
        ["這篇論文有沒有講 / Does the paper say it", result.axes.sourceAttribution ?? "NOT_SETTLED", "論文說了什麼"],
        ["PCS 讀出了什麼 / What PCS read out", result.axes.pcsPipeline ?? "NOT_ATTEMPTED", "PCS 做到了什麼"],
        ["PCS 畫的東西有沒有問題 / Is PCS\u0027s output sound", result.axes.pcsIntegrity ?? "NOT_SETTLED", "PCS 畫出來的東西有沒有問題"],
        ["有沒有被混在一起 / Merged", String(result.axes.merged), "兩條軸不會合成一個判定"],
      ]
      : [["SOURCE ATTRIBUTION", "—", "還沒有輸入"], ["PCS PIPELINE", "—", "還沒有輸入"]];
    for (const [k, v, why] of pairs) {
      const li = doc.createElement("li");
      li.setAttribute("data-axis", k);
      li.setAttribute("data-value", v);
      const st = doc.createElement("span");
      st.className = "st";
      /*
       * This panel used to print the raw state — NOT_SETTLED, NOT_EXTRACTED.
       * The rows had been converted and this had not, so the identifiers
       * were still on screen one column over.
       */
      st.textContent = hasWords(v) ? `${bilingual(v).zh} / ${bilingual(v).en}` : v;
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
      const cw = capabilityWords(c.state);
      const st = doc.createElement("span");
      st.className = `st ${c.state}`;
      st.textContent = `${cw.zh} / ${cw.en}`;
      li.append(st);
      const label = doc.createElement("span");
      label.textContent = ` ${c.label}`;
      li.append(label);
      const dt = doc.createElement("span");
      dt.className = "dt";
      dt.textContent = cw.noteZh ? `${c.detail} · ${cw.noteZh}` : c.detail;
      li.append(dt);
      caps.appendChild(li);
    }
  }

  return Object.freeze({ rows: written, capabilities: (result.capabilities ?? CAPABILITIES).length });
}

/**
 * The theorem file and the manifest, fetched from where they are committed.
 *
 * They are not inlined into this module: what the reader downloads has to be
 * the same bytes a reader can open in the repository, and a copy pasted into
 * a bundle is a second source of truth waiting to drift.
 */
async function leanAssets(fetchImpl) {
  const get = async (path) => {
    const res = await fetchImpl(path);
    if (!res.ok) throw new Error(`${path} could not be fetched (${res.status})`);
    return res.text();
  };
  const [theoremSource, manifestJson] = await Promise.all([
    get(`./lean/PcsVerify/PauliB0.lean?v=knowledge-panel-v48-1d59016d`),
    get(`./lean/lake-manifest.json?v=knowledge-panel-v48-1d59016d`),
  ]);
  return { theoremSource, manifestJson };
}

/** Paint an imported Lean result. Exported so a test can read it without a page. */
export function paintLeanResult(doc, result) {
  const host = $(doc, "pa-lean-result");
  if (!host) return null;
  host.innerHTML = "";
  const rows = [];
  const add = (label, code, extra) => { host.appendChild(row(doc, label, code, extra)); rows.push(label); };

  if (!result.accepted) {
    add("這份回報 / This report", result.status, result.line);
    return Object.freeze({ rows, status: result.status });
  }

  add("你回報的結果 / What you reported", result.status);
  add("定理是不是那個問題 / Is the theorem the question", result.alignment);
  add("你跑的版本 / Versions you ran",
    result.versions.complete
      ? `Lean ${result.versions.lean} · Lake ${result.versions.lake} · ${result.versions.toolchain}`
      : "(缺少版本資訊 / versions missing)",
    result.versionsMatchPinned
      ? `跟 PCS 釘住的一樣 / matches the version PCS pinned (${PINNED.toolchain})`
      : `跟 PCS 釘住的不同 / differs from what PCS pinned (${PINNED.toolchain})`);
  if (result.theorems.length > 0) {
    add("日誌裡的定理 / Theorems in the log", result.theorems.join("、"),
      result.usedSorry ? "其中有 sorry / one of them used sorry" : null);
  }
  if (result.unauthorizedAxioms.length > 0) {
    add("授權集以外的公理 / Axioms outside the authorized set", result.unauthorizedAxioms.join("、"));
  }
  return Object.freeze({ rows, status: result.status });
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

  /* ---- Lean, run on the reader's own machine ---- */

  const exportLean = async ({ fetchImpl = globalThis.fetch, download = defaultDownload } = {}) => {
    const line = $(doc, "pa-lean-export-line");
    try {
      const { theoremSource, manifestJson } = await leanAssets(fetchImpl);
      /*
       * This page only ever holds what the reader pasted, so the expression is the
       * formula field and its origin is always user-provided. The analysis result
       * has no provenance object to read: reading current.prov.origin threw on
       * every download made after ANALYSE.
       */
      const files = leanProjectFiles({
        expression: ($(doc, "pa-formula")?.value ?? "").trim(),
        origin: "USER_PROVIDED_EXPRESSION",
        theoremSource,
        manifestJson,
        generatedAt: new Date().toISOString().slice(0, 10),
      });
      const bytes = writeZip(files);
      download("pcs-lean-verification.zip", bytes);
      if (line) {
        line.textContent = `${Object.keys(files).length} 個檔案 · ${bytes.length} 位元組 · `
          + `${PINNED.toolchain} / ${Object.keys(files).length} files, ${bytes.length} bytes · `
          + "PCS 沒有執行它 / PCS did not run it";
      }
      return { ok: true, files, bytes };
    } catch (e) {
      if (line) line.textContent = `下載失敗 / download failed · ${e.message}`;
      return { ok: false, error: e.message };
    }
  };

  const importLean = () => {
    const log = $(doc, "pa-lean-log")?.value ?? "";
    // Same field the export uses; the analysis result has no parsed.raw to read.
    const formula = ($(doc, "pa-formula")?.value ?? "").trim();
    const result = importResult({
      log,
      name: "build.log",
      expression: formula || null,
      claim: docIdEl.value || null,
      reportedAt: new Date().toISOString(),
    });
    paintLeanResult(doc, result);
    return result;
  };

  $(doc, "pa-lean-export")?.addEventListener("click", () => { exportLean(); });
  $(doc, "pa-lean-import")?.addEventListener("click", importLean);

  analyse();
  return { analyse, read, exportLean, importLean };
}

/** Hand the archive to the browser. Separated so a test can take it instead. */
function defaultDownload(filename, bytes) {
  if (typeof document === "undefined" || typeof Blob === "undefined") return;
  const url = URL.createObjectURL(new Blob([bytes], { type: "application/zip" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

if (typeof document !== "undefined") {
  const start = () => mountPaperAnalysis(document);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
}
