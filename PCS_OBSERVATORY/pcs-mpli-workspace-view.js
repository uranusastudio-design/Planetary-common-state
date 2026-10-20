/**
 * MPLI · Workspace view
 *
 * Puts the workspace on the page. All the decisions live in
 * `pcs-mpli-workspace.js`, which is why that module can be tested without a
 * browser; this file only moves text and SVG into elements.
 *
 * Two behaviours matter here and are tested through the stub DOM:
 *
 *   a rejected rule changes nothing on screen except the rejection notice
 *   a blocked rule is visible and unselectable, never hidden
 */

import {
  openSession, applyRuleToSession, sessionView, exportSessionText,
  exportSession, ENTRY_POINTS,
} from "./pcs-mpli-workspace.js?v=plain-words-v35-a5249bd3";
import { documentScope, SCHEMA, SCHEMA_VERSION } from "./pcs-mpli-contract.js?v=plain-words-v35-a5249bd3";
import { bilingual, hasWords, capabilityWords } from "./pcs-human-words.js?v=plain-words-v35-a5249bd3";

const $ = (doc, id) => doc.getElementById(id);

/** Draw everything a view object describes. Returns what it wrote, for tests. */
export function paint(doc, view) {
  const written = {};

  const parseLine = $(doc, "mpli-parse-line");
  if (parseLine) { parseLine.textContent = view.parseLine; written.parseLine = view.parseLine; }

  const diagramHost = $(doc, "mpli-diagram");
  if (diagramHost) {
    diagramHost.innerHTML = view.diagramSvg || "";
    written.diagramSvg = view.diagramSvg || "";
  }

  const rejectHost = $(doc, "mpli-reject");
  if (rejectHost) {
    if (view.lastRejection) {
      rejectHost.innerHTML = "";
      const box = doc.createElement("div");
      box.className = "reject";
      /*
       * The reason used to print as its enum. A reader saw
       * PATTERN_DOES_NOT_MATCH, which is a word for a program.
       */
      const rw = hasWords(view.lastRejection.reasonCode)
        ? bilingual(view.lastRejection.reasonCode)
        : null;
      box.setAttribute("data-reason", view.lastRejection.reasonCode);
      box.textContent = `沒有套用 / Not applied · ${view.lastRejection.ruleId}`
        + (rw ? ` · ${rw.zh} · ${rw.en}` : ` · ${view.lastRejection.reasonCode}`)
        + (rw && rw.noteZh ? ` · ${rw.noteZh}` : "")
        + (view.lastRejection.evidence ? ` · ${view.lastRejection.evidence}` : "");
      rejectHost.appendChild(box);
      written.rejection = box.textContent;
    } else {
      rejectHost.innerHTML = "";
      written.rejection = null;
    }
  }

  const pairHost = $(doc, "mpli-pair");
  if (pairHost) {
    pairHost.innerHTML = view.pair ? view.pair.beforeSvg + view.pair.afterSvg : "";
    written.pairShown = Boolean(view.pair);
  }

  const relation = $(doc, "mpli-relation");
  if (relation) {
    relation.textContent = view.summary ? view.summary.relation : "";
    written.relation = relation.textContent;
  }

  const history = $(doc, "mpli-history");
  if (history && view.summary) {
    history.textContent = view.summary.lines.join(" · ");
    written.history = history.textContent;
  }

  const rules = $(doc, "mpli-rules");
  if (rules) {
    rules.innerHTML = "";
    for (const r of view.rules) {
      const li = doc.createElement("li");
      li.setAttribute("data-rule", r.id);
      li.setAttribute("data-blocked", String(!r.selectable));
      const label = doc.createElement("div");
      label.className = "rl";
      label.textContent = `${r.label}${r.relationType === "UP_TO_PHASE" ? "  (差一個相位 / up to phase)" : ""}`;
      li.appendChild(label);
      const srcLine = doc.createElement("div");
      srcLine.className = r.selectable ? "rs" : "rs blocked";
      srcLine.textContent = r.selectable
        ? r.source
        : `還不能用 / Cannot be used yet · ${r.blockedBecause}`;
      li.appendChild(srcLine);
      if (r.selectable) {
        const b = doc.createElement("button");
        b.setAttribute("data-apply", r.id);
        b.textContent = "套用 / APPLY";
        li.appendChild(b);
      }
      rules.appendChild(li);
    }
    written.ruleCount = view.rules.length;
    written.blockedShown = view.rules.filter((r) => !r.selectable).length;
  }

  const registry = $(doc, "mpli-registry");
  if (registry && view.registryLine) { registry.textContent = view.registryLine; }

  const entry = $(doc, "mpli-entry");
  if (entry) {
    entry.innerHTML = "";
    for (const e of view.entryPoints || ENTRY_POINTS) {
      const li = doc.createElement("li");
      li.setAttribute("data-entry", e.id);
      const st = doc.createElement("span");
      st.className = `st ${e.state}`;
      st.textContent = e.state;
      li.appendChild(st);
      const label = doc.createElement("span");
      label.textContent = ` ${e.label}`;
      li.appendChild(label);
      const dt = doc.createElement("span");
      dt.className = "dt";
      dt.textContent = e.detail;
      li.appendChild(dt);
      entry.appendChild(li);
    }
    written.entryCount = (view.entryPoints || ENTRY_POINTS).length;
  }

  return freezeShallow(written);
}

const freezeShallow = (o) => Object.freeze({ ...o });

/** Wire the page. Returns the controller so a test can drive it. */
export function mountWorkspace(doc = globalThis.document) {
  if (!doc || typeof doc.getElementById !== "function") return null;
  const input = $(doc, "mpli-input");
  if (!input) return null;

  let session = null;

  const schemaLine = $(doc, "schema-line");
  if (schemaLine) schemaLine.textContent = `${SCHEMA}/${SCHEMA_VERSION}`;

  const repaint = () => {
    const view = session ? sessionView(session) : {
      ready: false, parseLine: "尚未讀取", diagramSvg: null, summary: null,
      rules: sessionView(openSession({ raw: "" })).rules, entryPoints: ENTRY_POINTS,
    };
    const written = paint(doc, view);
    // rule buttons are rebuilt on every paint, so they are rebound here
    const list = $(doc, "mpli-rules");
    if (list && typeof list.querySelectorAll === "function") {
      for (const b of list.querySelectorAll("[data-apply]")) {
        b.addEventListener("click", () => {
          if (!session || !session.ready) return;
          session = applyRuleToSession(session, b.getAttribute("data-apply"));
          repaint();
        });
      }
    }
    return written;
  };

  const parse = () => {
    session = openSession({ raw: input.value });
    const out = $(doc, "mpli-export-out");
    if (out) { out.hidden = true; out.textContent = ""; }
    const scope = $(doc, "mpli-doc-scope");
    if (scope) scope.textContent = "";
    return repaint();
  };

  const parseBtn = $(doc, "mpli-parse");
  if (parseBtn) parseBtn.addEventListener("click", parse);

  const resetBtn = $(doc, "mpli-reset");
  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      input.value = "";
      session = null;
      repaint();
    });
  }

  const exportBtn = $(doc, "mpli-export");
  if (exportBtn) {
    exportBtn.addEventListener("click", () => {
      if (!session || !session.ready) return;
      const out = $(doc, "mpli-export-out");
      if (out) { out.textContent = exportSessionText(session); out.hidden = false; }
      const scope = $(doc, "mpli-doc-scope");
      if (scope) scope.textContent = documentScope(exportSession(session)).line;
    });
  }

  repaint();

  return {
    parse,
    apply: (ruleId) => { if (session && session.ready) { session = applyRuleToSession(session, ruleId); repaint(); } },
    get session() { return session; },
    repaint,
  };
}

if (typeof document !== "undefined") {
  const start = () => mountWorkspace(document);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
}
