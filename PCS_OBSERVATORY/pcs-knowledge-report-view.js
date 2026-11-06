/**
 * pcs-knowledge-report-view.js — Knowledge Acquisition Report,畫在頁面上
 *
 * 報告分七類,而不是「成功/失敗」兩類,因為這七件事在科學上不是同一件事:
 * 一條公式 PCS 已經有了、一條存進待審區了、一條搜尋逾時、一條因為條件不同
 * 被留下來給人判 —— 把它們混成一個百分比,就等於把判不出來說成沒有。
 *
 * 畫面上的每一個數字都來自報告裡實際落地的統計,不是來自這個模組重算。
 */
const WORDS = Object.freeze({
  NEW_CANDIDATE: ["新增候選", "New candidate"],
  ALREADY_IN_REGISTRY: ["PCS 已經有了", "Already in the registry"],
  SOURCE_LINK_ADDED: ["補上一筆來源", "Source link added"],
  ALREADY_RECORDED: ["這篇已經記過", "Already recorded from this paper"],
  PENDING_HUMAN_REVIEW: ["條件不同,留給人判", "Held for human review"],
  UNDECIDABLE: ["判不出來", "Undecidable"],
  SEARCH_FAILED: ["搜尋失敗", "Search failed"],
  PERSIST_FAILED: ["寫入失敗", "Not saved"],
});

const el = (doc, tag, cls, text) => {
  const n = doc.createElement(tag);
  if (cls) n.className = cls;
  if (typeof text === "string") n.textContent = text;
  return n;
};

export function renderKnowledgeReport(doc, report) {
  const box = el(doc, "section", "ka-report");
  box.setAttribute("data-document", report.documentId ?? "");

  const h = el(doc, "h3", "ka-title", "知識庫更新 / Knowledge acquisition");
  const when = el(doc, "small", "ka-when",
    `${report.documentId} · ${report.generatedAt}`);
  h.append(when);
  box.append(h);

  const c = report.counts;
  const row = el(doc, "dl", "ka-counts");
  for (const [label, value] of [
    ["檢視 / Examined", c.examined],
    ["新增 / New", c.newCandidates],
    ["已有 / Already known", c.alreadyInRegistry],
    ["補來源 / Source links", c.sourceLinksAdded],
    ["已記過 / Already recorded", c.alreadyRecorded],
    ["待人判 / Held for review", c.pendingHumanReview],
    ["搜尋失敗 / Search failed", c.searchFailed],
    ["寫入失敗 / Not saved", c.persistFailed],
  ]) {
    row.append(el(doc, "dt", "", label), el(doc, "dd", "", String(value)));
  }
  box.append(row);

  // 資料庫前後的實際數字,因為報告說的新增必須等於資料庫真的多出來的。
  const store = el(doc, "p", "ka-store",
    `待審區:${report.storeBefore.candidates} → ${report.storeAfter.candidates} 條候選 · `
    + `${report.storeAfter.pendingReview} 條待人工審查 · `
    + `產圖授權 ${report.figureAuthorizationChanged ? "**已變動**" : "未變動"}`);
  box.append(store);

  const list = el(doc, "ul", "ka-items");
  for (const item of report.items) {
    const li = el(doc, "li", `ka-item ka-${item.outcome.toLowerCase().replace(/_/g, "-")}`);
    li.setAttribute("data-outcome", item.outcome);
    const [zh, en] = WORDS[item.outcome] ?? [item.outcome, item.outcome];
    li.append(el(doc, "b", "", `${zh} / ${en}`));
    li.append(el(doc, "code", "ka-expr", item.expression));
    const meta = [];
    if (item.candidateId) meta.push(item.candidateId);
    if (item.registryId) meta.push(`${item.where}:${item.registryId}`);
    if (item.source?.page) meta.push(`p.${item.source.page}`);
    if (item.searchResult) meta.push(`搜尋 ${item.searchResult}`);
    if (item.searchEvidenceLevel) meta.push(`證據 ${item.searchEvidenceLevel}`);
    li.append(el(doc, "small", "ka-meta", meta.join(" · ")));
    if (item.adjudication) {
      li.append(el(doc, "small", "ka-why", item.adjudication.because));
    }
    if (item.searchEvidenceLevel === "BIBLIOGRAPHIC_ONLY") {
      li.append(el(doc, "small", "ka-caveat",
        "只有書目資料 · 不構成「這篇論文寫了這條公式」的證據"));
    }
    list.append(li);
  }
  box.append(list);

  /*
   * 兩個數字,兩行,永遠不相加。把它們放在同一行會讓人把後者讀成前者的
   * 一部分,而這兩件事在 PCS 裡是分開的閘門。
   */
  if (report.eligibility) {
    const use = el(doc, "dl", "ka-use");
    use.append(el(doc, "dt", "", "可供分析 / Usable for analysis"),
      el(doc, "dd", "ka-analysable", String(report.eligibility.usableForAnalysis)));
    use.append(el(doc, "dt", "", "可供正式產圖 / Authorised for scientific figures"),
      el(doc, "dd", "ka-authorised", String(report.eligibility.authorisedForScientificFigure)));
    box.append(use);
    box.append(el(doc, "small", "ka-use-note", report.eligibility.note));
  }

  box.append(el(doc, "p", "ka-bounds",
    "待審區不是 canonical · 入庫不等於已驗證 · 這裡沒有任何一條取得產圖授權"));
  return box;
}

/** 讀最近一次跑出來的報告。靜態主機上瀏覽器不能寫檔,所以只讀。 */
export async function loadLatestReport(fetcher = fetch,
  url = "./data/knowledge-acquisition/latest-report.json") {
  try {
    const res = await fetcher(url, { cache: "no-store" });
    if (!res.ok) return { ok: false, reason: `HTTP ${res.status}` };
    return { ok: true, report: await res.json() };
  } catch (error) {
    return { ok: false, reason: String(error?.message || error) };
  }
}
