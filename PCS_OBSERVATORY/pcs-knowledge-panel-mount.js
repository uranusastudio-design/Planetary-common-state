/**
 * pcs-knowledge-panel-mount.js — 把知識庫面板掛到 Paper Analysis
 *
 * 取代 pcs-knowledge-report-mount.js,理由是那一支讀
 * `./data/knowledge-acquisition/latest-report.json` —— 一個提交進版本庫、服務給
 * 每位訪客的單一檔案。那會讓 A 的論文內容出現在 B 的畫面上,也會讓真實分析
 * 的式子變成全站公開內容。
 *
 * 這裡的來源變成兩個,而且各自的範圍寫在屬性上:
 *
 *   共享彙總 ← GET /api/knowledge/report     只有數字
 *   本次分析 ← sessionStorage                只在這個分頁
 *
 * Backend 的位址由 `<body data-knowledge-api>` 或 `window.PCS_KNOWLEDGE_API`
 * 指定,預設空字串(同源)。開發時指向隔離 Worker,正式站指向正式 Worker ——
 * 這一支不自己決定要打哪裡。
 */

import { renderKnowledgePanel } from "./pcs-knowledge-panel-view.js";
import { loadSharedReport, loadSessionReport } from "./pcs-knowledge-session.js";
import { loadCandidates } from "./pcs-exploratory-preview-view.js";

const HOST = "pa-knowledge";

export function apiBase(doc = globalThis.document) {
  const attribute = doc?.body?.getAttribute?.("data-knowledge-api");
  if (typeof attribute === "string" && attribute.length > 0) return attribute;
  const global = globalThis.PCS_KNOWLEDGE_API;
  return typeof global === "string" ? global : "";
}

export async function mountKnowledgePanel(
  doc = globalThis.document,
  fetcher = globalThis.fetch,
  storage = globalThis.sessionStorage,
) {
  const host = doc?.getElementById?.(HOST);
  if (!host) return null;

  const base = apiBase(doc);
  // 兩個請求併發,而且**各自**可以失敗:讀不到共享彙總不應該讓使用者連自己
  // 這一次的分析結果都看不到。
  const [shared, candidates] = await Promise.all([
    loadSharedReport(fetcher, base),
    loadCandidates(fetcher, base),
  ]);
  const session = loadSessionReport(storage);

  host.replaceChildren();
  const panel = renderKnowledgePanel(doc, {
    shared,
    session,
    // The failure reason is passed through rather than collapsed to an empty
    // list: "could not be read" and "there are none" must not render the same.
    candidates: candidates.ok ? candidates.candidates : [],
    candidatesUnavailable: candidates.ok ? null : (candidates.reason ?? "UNKNOWN"),
  });
  panel.setAttribute("data-api-base", base || "same-origin");
  host.append(panel);
  return panel;
}

if (typeof document !== "undefined") {
  const start = () => { void mountKnowledgePanel(); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
}
