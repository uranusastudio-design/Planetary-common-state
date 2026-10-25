/**
 * pcs-knowledge-panel-view.js — Paper Analysis 上的知識庫面板
 *
 * 畫三塊,順序就是它們的可信度順序:
 *
 *   1. 共享候選庫彙總(SHARED)  —— 只有數字,人人相同,裡面沒有任何人的內容。
 *   2. 這一次分析的逐條結果(SESSION) —— 只在你這個工作階段裡。
 *   3. 探索性預覽卡片 —— 由 pcs-exploratory-preview-view.js 畫,這裡不重畫。
 *
 * 逐條要顯示的七件事(指令列的),每一件都有自己的列,不合併成百分比:
 *   新發現公式 / 已存在公式 / 新增來源關聯 / 待人工審查 /
 *   學術搜尋結果與證據等級 / 可供探索分析 / 已授權正式產圖
 *
 * 最後一項永遠是 0,而且必須是**查出來的** 0。把它寫死會讓它在哪天真的不是 0
 * 的時候繼續說 0。
 */

import { renderExploratoryPreview } from "./pcs-exploratory-preview-view.js";
import { sharedReportIsContentFree } from "./pcs-knowledge-session.js";

const freeze = Object.freeze;

export const PANEL_WORDS = freeze({
  SHARED_TITLE: ["共享候選庫", "Shared candidate pool"],
  SHARED_NOTE: [
    "這些數字來自所有使用者共同累積的待審區,不含任何人的論文內容",
    "Counted across every user's contributions; contains nobody's paper content",
  ],
  SESSION_TITLE: ["這一次的分析", "This analysis"],
  SESSION_NOTE: [
    "只存在於你這個瀏覽器工作階段 · 沒有上傳 · 關掉就沒了",
    "Lives only in this browser session · not uploaded · gone when you close it",
  ],
  PREVIEW_TITLE: ["待審候選 · 探索性預覽", "Pending candidates · exploratory preview"],
  NEW_FORMULA: ["新發現公式", "Newly found formulas"],
  ALREADY_PRESENT: ["資料庫已經有的公式", "Formulas already in the database"],
  SOURCE_LINKED: ["新增的來源關聯", "Source links added"],
  AWAITING_REVIEW: ["待人工審查", "Awaiting human review"],
  SEARCH_EVIDENCE: ["學術搜尋結果與證據等級", "Academic search results and evidence level"],
  USABLE_FOR_ANALYSIS: ["可供探索分析的公式", "Formulas usable for exploratory analysis"],
  FIGURE_AUTHORISED: ["已授權正式科學產圖的公式", "Formulas authorised for a scientific figure"],
  TWO_NUMBERS: [
    "最後兩行是兩個數字,不得相加,也不得互相推定",
    "Those last two are two numbers; do not add them and do not infer one from the other",
  ],
  SHARED_UNAVAILABLE: [
    "讀不到共享候選庫 —— 這是「讀不到」,不是「資料庫是空的」",
    "The shared pool could not be read — that is not the same as it being empty",
  ],
  SESSION_EMPTY: [
    "這個工作階段還沒有跑過分析",
    "No analysis has run in this session yet",
  ],
  CONTENT_LEAK_REFUSED: [
    "共享彙總回傳了不該出現的個別內容欄位,為了保護提交者,這一塊不予顯示",
    "The shared summary returned per-submission content fields it should not; this block is withheld",
  ],
  PERSIST_FAILED: [
    "寫入共享資料庫失敗 —— 下面的項目沒有被保存",
    "Writing to the shared database failed — the items below were not saved",
  ],
});

export const panelWords = (code) => {
  if (!Object.hasOwn(PANEL_WORDS, code)) throw new RangeError(`沒有這個詞彙:${code}`);
  const [zh, en] = PANEL_WORDS[code];
  return freeze({ zh, en, sentence: `${zh} · ${en}` });
};

const el = (doc, tag, cls, text) => {
  const node = doc.createElement(tag);
  if (cls) node.className = cls;
  if (typeof text === "string") node.textContent = text;
  return node;
};

function countRow(doc, code, value, flag) {
  const row = el(doc, "div", "kp-row");
  row.setAttribute("data-count", flag);
  row.append(el(doc, "span", "kp-label", panelWords(code).sentence));
  row.append(el(doc, "span", "kp-value", String(value)));
  return row;
}

/**
 * 共享彙總。
 *
 * 畫之前先檢查它裡面有沒有個別提交的內容欄位。有的話整塊不畫 —— 後端變了而
 * 畫面照畫,等於替一次洩漏背書。
 */
export function renderSharedSummary(doc, loaded) {
  const box = el(doc, "section", "kp-shared");
  box.setAttribute("data-scope", "SHARED");
  box.append(el(doc, "h4", "kp-title", panelWords("SHARED_TITLE").sentence));

  if (!loaded?.ok) {
    const note = el(doc, "p", "kp-unavailable", panelWords("SHARED_UNAVAILABLE").sentence);
    note.setAttribute("data-unavailable", loaded?.reason ?? "UNKNOWN");
    box.append(note);
    return box;
  }

  const audit = sharedReportIsContentFree(loaded.report);
  if (!audit.ok) {
    const refused = el(doc, "p", "kp-refused", panelWords("CONTENT_LEAK_REFUSED").sentence);
    refused.setAttribute("data-refused", "SHARED_CONTAINED_CONTENT");
    refused.setAttribute("data-offending-fields", audit.offenders.join(","));
    box.append(refused);
    return box;
  }

  const summary = loaded.report.summary ?? {};
  const eligibility = loaded.report.eligibility ?? {};
  box.append(countRow(doc, "ALREADY_PRESENT", summary.candidates ?? 0, "SHARED_CANDIDATES"));
  box.append(countRow(doc, "AWAITING_REVIEW", summary.pendingReview ?? 0, "SHARED_PENDING"));
  box.append(countRow(doc, "USABLE_FOR_ANALYSIS", eligibility.EXPLORATORY_PREVIEW ?? 0, "SHARED_ANALYSABLE"));
  box.append(countRow(doc, "FIGURE_AUTHORISED", eligibility.SCIENTIFIC_FIGURE ?? 0, "SHARED_FIGURE"));
  box.append(el(doc, "small", "kp-two-numbers", panelWords("TWO_NUMBERS").sentence));
  box.append(el(doc, "small", "kp-note", panelWords("SHARED_NOTE").sentence));
  return box;
}

/** 這一次分析的逐條結果。 */
export function renderSessionReport(doc, report) {
  const box = el(doc, "section", "kp-session");
  box.setAttribute("data-scope", "SESSION");
  box.append(el(doc, "h4", "kp-title", panelWords("SESSION_TITLE").sentence));

  if (!report) {
    box.append(el(doc, "p", "kp-empty", panelWords("SESSION_EMPTY").sentence));
    return box;
  }

  // 寫入失敗要先說,而且說在數字前面 —— 一個人先讀到「新增 2」再讀到
  // 「寫入失敗」,已經相信了錯的那件事。
  if (report.persistError) {
    const failed = el(doc, "p", "kp-persist-failed", panelWords("PERSIST_FAILED").sentence);
    failed.setAttribute("data-persist-failed", "true");
    box.append(failed);
  }

  const counts = report.counts ?? {};
  box.append(countRow(doc, "NEW_FORMULA", counts.newCandidates ?? 0, "SESSION_NEW"));
  box.append(countRow(doc, "ALREADY_PRESENT", counts.alreadyInRegistry ?? 0, "SESSION_KNOWN"));
  box.append(countRow(doc, "SOURCE_LINKED", counts.sourceLinksAdded ?? 0, "SESSION_LINKED"));
  box.append(countRow(doc, "AWAITING_REVIEW", counts.pendingHumanReview ?? 0, "SESSION_PENDING"));

  // 學術搜尋:結果與證據等級逐條列,搜尋失敗也是一個結果,不是空白。
  const search = el(doc, "div", "kp-search");
  search.append(el(doc, "h5", "kp-subtitle", panelWords("SEARCH_EVIDENCE").sentence));
  const list = el(doc, "ul", "kp-search-list");
  for (const item of report.items ?? []) {
    const row = el(doc, "li", "kp-search-item");
    row.setAttribute("data-outcome", item.outcome ?? "");
    if (item.candidateId) row.setAttribute("data-candidate-id", item.candidateId);
    if (item.evidenceLevel) row.setAttribute("data-evidence-level", item.evidenceLevel);
    row.append(el(doc, "span", "kp-expression", item.expression ?? ""));
    if (item.searchResult) {
      const result = el(doc, "span", "kp-search-result", String(item.searchResult));
      result.setAttribute("data-search-result", String(item.searchResult));
      row.append(result);
    }
    if (item.because) row.append(el(doc, "small", "kp-because", item.because));
    list.append(row);
  }
  if ((report.items ?? []).length === 0) {
    list.append(el(doc, "li", "kp-empty", panelWords("SESSION_EMPTY").sentence));
  }
  search.append(list);
  box.append(search);
  box.append(el(doc, "small", "kp-note", panelWords("SESSION_NOTE").sentence));
  return box;
}

/** 整個面板。 */
export function renderKnowledgePanel(doc, { shared, session, candidates = [], candidatesUnavailable = null } = {}) {
  const panel = el(doc, "div", "kp-panel");
  panel.append(renderSharedSummary(doc, shared));
  panel.append(renderSessionReport(doc, session));

  const previewBox = el(doc, "section", "kp-preview");
  previewBox.append(el(doc, "h4", "kp-title", panelWords("PREVIEW_TITLE").sentence));
  previewBox.append(renderExploratoryPreview(doc, { candidates, unavailableReason: candidatesUnavailable }));
  panel.append(previewBox);
  return panel;
}
