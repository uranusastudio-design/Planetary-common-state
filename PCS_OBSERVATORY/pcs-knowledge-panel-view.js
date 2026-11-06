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

import { renderExploratoryPreview } from "./pcs-exploratory-preview-view.js?v=knowledge-panel-v48-1d59016d";
import { sharedReportIsContentFree } from "./pcs-knowledge-session.js?v=knowledge-panel-v48-1d59016d";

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

  // ── 科學判定 ───────────────────────────────────────────────────────────
  // 四句話,說的是四件不同的事。它們最容易被讀成同一件事,所以每一句都把
  // 自己**不是**什麼寫出來。
  VERDICT_HEADING: ["科學判定", "Scientific determination"],
  V_STRING_IDENTICAL: [
    "與資料庫裡的某一式逐字相同",
    "Character-for-character identical to one form in the database",
  ],
  V_EQUIVALENT_UNDER_CONDITION: [
    "在一個明確寫出的條件下才是同一個陳述",
    "The same statement only under an explicitly stated condition",
  ],
  V_REQUIRES_REVIEW: [
    "這個條目整體的身分尚未裁決 —— 沒有人比對過它收錄的各種形式",
    "This entry's identity as a whole is unadjudicated — nobody has compared the forms it holds",
  ],
  V_UNDECIDABLE: [
    "目前判不出等價關係 —— 這是 PCS 的能力邊界,不是結論",
    "The equivalence cannot be decided — that is the edge of what PCS can do, not a conclusion",
  ],
  MATCHED_FORM: ["對上的是這一式", "The form it matched"],
  /*
   * 這一句是 B 項要求的那條線。一次字串命中說的是「你這條 = 那一式」,
   * 它從來不說「那個條目收錄的每一式彼此相等」—— 而後者正是讀者會自己補上
   * 的那一句,所以畫面要先把它否掉。
   */
  NOT_WHOLE_ENTRY: [
    "形式相同不等於這個條目收錄的所有形式彼此等價",
    "Matching one form does not make every form in that entry equivalent",
  ],
  UNDECIDED_SIBLINGS: [
    "同條目還有尚未裁決的形式",
    "Forms in the same entry that are still unadjudicated",
  ],

  // ── 讀取與提交的各種狀態 ────────────────────────────────────────────────
  LOADING: ["正在讀取共享候選庫…", "Loading the shared candidate pool…"],
  SCHEMA_NOT_READY: [
    "共享候選庫還沒有開放 —— 沒有東西被寫入,也沒有東西可讀",
    "The shared candidate pool is not open yet — nothing was written and there is nothing to read",
  ],
  SUBMIT_HEADING: ["提交結果", "Submission result"],
  SUBMIT_ACCEPTED: [
    "已進入待審候選區 —— 這不是驗證,也不是產圖授權",
    "Accepted into the pending pool — this is not verification and not figure authorization",
  ],
  SUBMIT_NOTHING: [
    "沒有任何一條被接受 —— 沒有東西被寫入",
    "Nothing was accepted — nothing was written",
  ],
  SUBMIT_REFUSED: [
    "這次提交沒有被接受 —— 沒有東西被寫入",
    "This submission was not accepted — nothing was written",
  ],
  SUBMIT_RATE_LIMITED_SITE: [
    "PCS 這個時段的全站提交量已滿 · 稍後再試",
    "The site-wide submission ceiling for this window is full · try again later",
  ],
  SUBMIT_RATE_LIMITED_YOU: [
    "你這個時段的提交次數已達上限 · 稍後再試",
    "You have reached your submission limit for this window · try again later",
  ],
  SUBMIT_UNAVAILABLE: [
    "送不出去 —— 這是「連不上」,不是「被拒絕」,也不是「已送出」",
    "Could not be sent — that is unreachable, not refused, and not sent",
  ],
  RETRY_AFTER: ["可以再試的時間", "You can try again in"],
  REJECTED_HEADING: ["被擋下來的,以及擋它的規則", "What was refused, and the rule that refused it"],
  EXPRESSION_TOO_LONG: ["表示式太長", "The expression is too long"],
  PAYLOAD_TOO_LARGE: ["這次送出的內容超過大小上限", "This submission is over the size limit"],
  TOO_MANY_FORMULAS: ["一次送出的公式數超過上限", "Too many formulas in one submission"],
  RATE_LIMIT_EXCEEDED: ["短時間內送出太多次", "Too many submissions in a short time"],
  REPEATED_SUBMISSION: ["同一條式子重複送出太多次", "The same formula has been submitted too many times"],
  EMPTY_EXPRESSION: ["表示式是空的", "The expression is empty"],
  CONTROL_CHARACTERS: ["表示式含有控制字元", "The expression contains control characters"],
  MISSING_DOCUMENT_ID: ["沒有文件識別碼,來源無法成立", "No document id, so there is no source"],
  REJECTION_UNKNOWN: ["後端給了一個這個版本還不認得的理由", "The backend gave a reason this version does not recognise"],
  WITHHELD_HEADING: ["不會被送出的東西", "What will not be sent"],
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
    /*
     * 「還沒開放」跟「讀不到」要分開說。前者是這個功能還沒上線,重試一百次
     * 都一樣;後者是這一次連線的問題,等一下可能就好了。寫成同一句,使用者
     * 只會一直按重新整理。
     */
    const reason = loaded?.reason ?? "UNKNOWN";
    // 只認後端自己說的那一句。裸的 503 可能來自代理或重啟中的 Worker,
    // 把它讀成「還沒開放」是替別人的狀態碼說話。
    const notReady = reason === "SCHEMA_NOT_READY";
    const note = el(doc, "p", notReady ? "kp-not-ready" : "kp-unavailable",
      panelWords(notReady ? "SCHEMA_NOT_READY" : "SHARED_UNAVAILABLE").sentence);
    note.setAttribute("data-unavailable", reason);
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

/**
 * 一條結果的科學判定。
 *
 * 這一塊要同時說出兩件事,而且順序有意義:**對上了哪一式**(精確的那件事)
 * 與**那代表這個條目的什麼**(含糊的那件事)。先前的畫面只說了第一件,
 * 於是「與某一式逐字相同」被讀成「跟資料庫裡那條定律是同一回事」。
 *
 * 所以逐字相同的那一式照常顯示為 STRING_IDENTICAL —— 那是真的 —— 但只要
 * 條目身分不是無條件的,就緊接著一句「形式相同不等於整個條目等價」,
 * 而且那句話不是 hover 才看得到的小字。
 */
export function renderVerdict(doc, item) {
  const identity = item.entryIdentity ?? null;
  const form = item.formVerdict ?? item.comparison?.verdict ?? null;
  if (!identity && !form) return null;

  const box = el(doc, "div", "kp-verdict");
  if (identity) box.setAttribute("data-entry-identity", identity);
  if (form) box.setAttribute("data-form-verdict", form);

  // 形式層級:精確的那一句。
  if (form === "STRING_IDENTICAL" || form === "MATHEMATICALLY_EQUIVALENT") {
    const chip = el(doc, "span", "kp-chip kp-chip--form", panelWords("V_STRING_IDENTICAL").sentence);
    chip.setAttribute("data-level", "FORM");
    box.append(chip);
    if (item.matchedForm) {
      const matched = el(doc, "div", "kp-matched-form");
      matched.append(el(doc, "span", "kp-matched-label", panelWords("MATCHED_FORM").sentence));
      matched.append(el(doc, "code", "kp-matched-value", String(item.matchedForm)));
      box.append(matched);
    }
  }

  // 條目層級:含糊的那一句,而且含糊要說出口。
  const entryWord = identity === "CONDITIONAL" ? "V_EQUIVALENT_UNDER_CONDITION"
    : identity === "REQUIRES_REVIEW" ? "V_REQUIRES_REVIEW"
      : form === "UNDECIDABLE" ? "V_UNDECIDABLE" : null;
  if (entryWord) {
    const chip = el(doc, "span", "kp-chip kp-chip--entry", panelWords(entryWord).sentence);
    chip.setAttribute("data-level", "ENTRY");
    box.append(chip);
    box.append(el(doc, "small", "kp-not-whole-entry", panelWords("NOT_WHOLE_ENTRY").sentence));
    if (item.entryIdentityBecause) {
      box.append(el(doc, "small", "kp-because", String(item.entryIdentityBecause)));
    }
    const siblings = Array.isArray(item.undecidedSiblings) ? item.undecidedSiblings : [];
    if (siblings.length > 0) {
      const list = el(doc, "ul", "kp-siblings");
      list.setAttribute("data-undecided-count", String(siblings.length));
      list.append(el(doc, "li", "kp-siblings-label", panelWords("UNDECIDED_SIBLINGS").sentence));
      for (const s of siblings) list.append(el(doc, "li", "kp-sibling", String(s)));
      box.append(list);
    }
  }
  return box;
}

/**
 * 提交的結果。
 *
 * 六種結局各自有自己的句子,因為使用者要做的下一件事不一樣:被限流的人該
 * 等,被拒絕的人該改,連不上的人該重試 —— 而把三者寫成同一句「失敗」,
 * 三個人都會做錯事。只有真的被接受時才出現任何數字。
 */
/**
 * 被擋下來的那些,連同擋它的規則。
 *
 * `pcs-public-submission.mjs` 的檔頭寫著「拒絕要說出是哪一條規則擋的,否則
 * 使用者只會再試一次」。後端照做了 —— 它回的每一筆 rejected 都帶 reason,
 * 超長的那種還帶 length 與 limit。是這個畫面把它丟掉了,只說「沒有任何一條
 * 被接受」,於是那句承諾在最後一哩斷掉。
 *
 * 兩種結果都要畫:一次提交可以有的接受有的被擋,只在全部被擋時才說理由,
 * 等於讓部分失敗安靜消失。
 */
function renderRejections(doc, rejected) {
  if (!Array.isArray(rejected) || rejected.length === 0) return null;
  const box = el(doc, "div", "kp-rejected");
  box.setAttribute("data-rejected-count", String(rejected.length));
  box.append(el(doc, "h5", "kp-subtitle", panelWords("REJECTED_HEADING").sentence));
  const list = el(doc, "ul", "kp-rejected-list");
  for (const r of rejected) {
    const code = String(r?.reason ?? "");
    const row = el(doc, "li", "kp-rejected-item");
    row.setAttribute("data-rejection", code || "UNKNOWN");
    row.append(el(doc, "span", "kp-expression", String(r?.expression ?? "")));
    const known = Object.hasOwn(PANEL_WORDS, code);
    row.append(el(doc, "span", "kp-rejection-reason",
      panelWords(known ? code : "REJECTION_UNKNOWN").sentence));
    // 後端給了數字就照原樣說出來 —— 「太長」不告訴人長到哪裡,他只會再剪一點再試。
    if (Number.isFinite(r?.length) && Number.isFinite(r?.limit)) {
      const n = el(doc, "span", "kp-rejection-numbers", `${r.length} / ${r.limit}`);
      n.setAttribute("data-length", String(r.length));
      n.setAttribute("data-limit", String(r.limit));
      row.append(n);
    }
    if (!known && code) row.append(el(doc, "span", "kp-rejection-raw", code));
    list.append(row);
  }
  box.append(list);
  return box;
}

export function renderSubmission(doc, result) {
  if (!result) return null;
  const box = el(doc, "section", "kp-submission");
  box.setAttribute("data-scope", "SUBMISSION");
  box.setAttribute("data-outcome", result.outcome ?? "UNKNOWN");
  box.append(el(doc, "h4", "kp-title", panelWords("SUBMIT_HEADING").sentence));

  const say = (code, cls) => box.append(el(doc, "p", cls, panelWords(code).sentence));

  switch (result.outcome) {
    case "ACCEPTED": {
      say("SUBMIT_ACCEPTED", "kp-submit-ok");
      const accepted = Array.isArray(result.accepted) ? result.accepted : [];
      const list = el(doc, "ul", "kp-search-list");
      for (const a of accepted) {
        const row = el(doc, "li", "kp-search-item");
        if (a.candidateId) row.setAttribute("data-candidate-id", a.candidateId);
        if (a.admission) row.setAttribute("data-admission", a.admission);
        row.append(el(doc, "span", "kp-expression", a.expression ?? ""));
        if (a.admission) {
          const chip = el(doc, "span", "kp-search-result", String(a.admission));
          chip.setAttribute("data-admission", String(a.admission));
          row.append(chip);
        }
        list.append(row);
      }
      box.append(list);
      break;
    }
    case "NOTHING_ACCEPTED": say("SUBMIT_NOTHING", "kp-refused"); break;
    case "RATE_LIMITED": {
      say(result.scope === "SITE" ? "SUBMIT_RATE_LIMITED_SITE" : "SUBMIT_RATE_LIMITED_YOU", "kp-refused");
      if (result.retryAfterSeconds) {
        const row = el(doc, "div", "kp-row");
        row.setAttribute("data-count", "RETRY_AFTER");
        row.append(el(doc, "span", "kp-label", panelWords("RETRY_AFTER").sentence));
        row.append(el(doc, "span", "kp-value", `${result.retryAfterSeconds}s`));
        box.append(row);
      }
      break;
    }
    case "UNAVAILABLE":
      say(result.status === "SCHEMA_NOT_READY" ? "SCHEMA_NOT_READY" : "SUBMIT_UNAVAILABLE", "kp-unavailable");
      break;
    default: say("SUBMIT_REFUSED", "kp-refused");
  }

  const refused = renderRejections(doc, result.rejected);
  if (refused) box.append(refused);

  // 被扣住的欄位要在畫面上說出來,而且提交成功與否都說 —— 那是對提交者的
  // 承諾,不是一句只在順利時才兌現的話。
  const withheld = Array.isArray(result.withheld) ? result.withheld : [];
  if (withheld.length > 0) {
    const held = el(doc, "p", "kp-held");
    held.setAttribute("data-withheld", withheld.join(","));
    held.textContent = `${panelWords("WITHHELD_HEADING").sentence}:${withheld.join("、")}`;
    box.append(held);
  }
  return box;
}

/** 讀取中。空狀態與讀取中長得一樣的畫面,會讓人以為資料庫是空的。 */
export function renderLoading(doc) {
  const panel = el(doc, "div", "kp-panel");
  panel.setAttribute("data-state", "LOADING");
  const note = el(doc, "p", "kp-loading", panelWords("LOADING").sentence);
  note.setAttribute("aria-live", "polite");
  panel.append(note);
  return panel;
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
    const verdict = renderVerdict(doc, item);
    if (verdict) row.append(verdict);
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
export function renderKnowledgePanel(doc, {
  shared, session, candidates = [], candidatesUnavailable = null, submission = null,
} = {}) {
  const panel = el(doc, "div", "kp-panel");
  panel.setAttribute("data-state", "READY");
  // 提交結果放最前面:它是使用者剛剛做的那件事的回答,而且它可能是
  // 「沒有東西被寫入」—— 那句話必須在任何數字之前被讀到。
  const submitted = renderSubmission(doc, submission);
  if (submitted) panel.append(submitted);
  panel.append(renderSharedSummary(doc, shared));
  panel.append(renderSessionReport(doc, session));

  const previewBox = el(doc, "section", "kp-preview");
  previewBox.append(el(doc, "h4", "kp-title", panelWords("PREVIEW_TITLE").sentence));
  previewBox.append(renderExploratoryPreview(doc, { candidates, unavailableReason: candidatesUnavailable }));
  panel.append(previewBox);
  return panel;
}
