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

import { renderKnowledgePanel, renderLoading } from "./pcs-knowledge-panel-view.js?v=knowledge-panel-v50-c4db0690";
import { loadSharedReport, loadSessionReport } from "./pcs-knowledge-session.js?v=knowledge-panel-v50-c4db0690";
import { loadCandidates } from "./pcs-exploratory-preview-view.js?v=knowledge-panel-v50-c4db0690";
import { mountSubmitControl } from "./pcs-knowledge-submit-control.js?v=knowledge-panel-v50-c4db0690";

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
  { submission = null } = {},
) {
  const host = doc?.getElementById?.(HOST);
  if (!host) return null;

  const base = apiBase(doc);
  /*
   * 先畫讀取中,再去要資料。
   *
   * 沒有這一步時,慢的後端換來的是一塊空白 —— 而空白與「待審區沒有候選」
   * 在畫面上是同一個東西。這整個面板的設計前提就是那三件事不能長一樣:
   * 還在讀、讀不到、真的沒有。
   */
  host.replaceChildren(renderLoading(doc));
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
    submission,
  });
  panel.setAttribute("data-api-base", base || "same-origin");
  host.append(panel);

  /*
   * 提交按鈕。重畫由這裡負責,不由按鈕自己做 —— 讓兩個地方都能重畫同一塊
   * 畫面,是 bug 的溫床。送出後重掛一次,把剛剛的結果帶進去。
   */
  mountSubmitControl(doc, panel, {
    base, fetcher, storage: globalThis.localStorage, session: storage,
    onSubmitted: (sent) => { void mountKnowledgePanel(doc, fetcher, storage, { submission: sent }); },
  });
  return panel;
}

if (typeof document !== "undefined") {
  const start = () => { void mountKnowledgePanel(); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
}
