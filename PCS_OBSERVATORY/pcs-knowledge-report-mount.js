/**
 * pcs-knowledge-report-mount.js — 把知識庫更新報告掛到 Paper Analysis 上
 *
 * 分開成一個掛載檔,是因為 `pcs-knowledge-report-view.js` 要能被測試單獨
 * 呼叫而不碰 DOM、不碰網路。這裡只做三件事:讀、畫、以及在沒有報告時
 * **把沒有說出來**。
 *
 * 沒有報告不是錯誤。靜態主機上瀏覽器沒有寫入路徑,流程跑在本機或排程,
 * 所以一個還沒跑過的部署就是沒有報告 —— 畫面要說「還沒跑過」,不是留白,
 * 也不是顯示 0。0 會被讀成「分析過了,什麼都沒找到」。
 */
import { renderKnowledgeReport, loadLatestReport } from "./pcs-knowledge-report-view.js?v=knowledge-acquisition-v1";

const HOST = "pa-knowledge";

function note(doc, text) {
  const p = doc.createElement("p");
  p.className = "ka-empty";
  p.textContent = text;
  return p;
}

export async function mountKnowledgeReport(doc = globalThis.document, fetcher = globalThis.fetch) {
  const host = doc?.getElementById?.(HOST);
  if (!host) return null;
  const loaded = await loadLatestReport(fetcher);
  host.replaceChildren();
  if (!loaded.ok) {
    host.append(note(doc,
      `這個部署還沒有跑過知識庫更新 · ${loaded.reason} —— 這不是「沒有找到公式」,是「還沒有分析過」`));
    return null;
  }
  const el = renderKnowledgeReport(doc, loaded.report);
  host.append(el);
  return el;
}

if (typeof document !== "undefined") {
  const start = () => { void mountKnowledgeReport(); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
}
