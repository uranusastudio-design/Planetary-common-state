/**
 * pcs-exploratory-preview-view.js — 待審候選的探索性預覽
 *
 * 這個視圖存在的理由,是為了讓一條「還沒有人核對過的式子」**看起來就像**還
 * 沒有人核對過。
 *
 * 公式庫會長大,因為所有使用者都能提交。危險不在於資料變多,而在於畫面把
 * 待審候選畫得跟已驗證的一樣好看 —— 一條陌生人五分鐘前貼進來的式子,只因
 * 為「資料庫裡有」,就長得跟勞侖茲力一樣可信,然後被截圖當成科學成果。
 *
 * 所以這裡有四條硬規則,每一條都有對應的測試:
 *
 *   1. 每一張卡片都帶標籤。標籤不是角落的小字,是卡片的第一個元素。
 *   2. 每一張卡片都要有來源與定位。沒有來源的候選不畫 —— 不是畫成「來源未知」,
 *      是拒畫,因為一條無法回溯的式子在探索階段也沒有用。
 *   3. 兩個資格分開顯示,永遠。「可供分析」與「可供正式產圖」各自一行,中間
 *      不放總結,因為任何總結都會變成其中一個。
 *   4. 自相矛盾的紀錄拒畫。如果一筆待審候選同時宣稱已獲產圖授權,那不是一筆
 *      可以小心處理的資料,那是一個壞了的上游 —— 畫出來等於替它背書。
 *
 * 識別碼只進 `data-*`。畫面上的句子一律來自詞彙表,因為使用者讀的是句子。
 */

const freeze = Object.freeze;

/**
 * 畫面上的句子。
 *
 * 與 pcs-formula-eligibility.js 的 STATUS_WORDS 平行但不重複 —— 那邊回答
 * 「這條是什麼狀態」,這邊回答「所以畫面要對使用者說什麼」。
 */
export const PREVIEW_WORDS = freeze({
  EXPLORATORY_BANNER: [
    "探索性預覽 · 未經人工核對 · 不是 PCS 的科學結論",
    "Exploratory preview · not human-checked · not a PCS scientific result",
  ],
  SOURCE_HEADING: ["來源與定位", "Source and locator"],
  ASSUMPTIONS_HEADING: ["適用條件與假設", "Conditions and assumptions"],
  ASSUMPTIONS_UNDECLARED: [
    "這條式子的適用條件尚未宣告 —— 未宣告不等於沒有條件",
    "Applicable conditions are not declared — undeclared is not the same as none",
  ],
  ANALYSIS_ROW: ["可供探索分析", "Usable for exploratory analysis"],
  FIGURE_ROW: ["可供正式科學產圖", "Usable for a scientific figure"],
  YES: ["可以", "Yes"],
  NO: ["不可以", "No"],
  SEPARATE_ANSWERS: [
    "上面兩行是兩個答案,不能互相推定",
    "Those are two answers; neither implies the other",
  ],
  NO_CANDIDATES: [
    "待審區目前沒有候選 —— 這是「沒有人提交過」,不是「分析過但沒找到」",
    "No pending candidates — nobody has submitted yet, which is not the same as having searched and found nothing",
  ],
  CANDIDATES_NOT_OPEN_YET: [
    "共享候選庫還沒有開放 —— 這不是「沒有候選」,是這個功能還沒上線",
    "The shared candidate pool is not open yet — not that there are none, the feature is not live",
  ],
  CANDIDATES_UNREADABLE: [
    "讀不到待審候選 —— 這是「讀不到」,不是「沒有候選」",
    "The pending candidates could not be read — that is not the same as there being none",
  ],
  REFUSED_CONTRADICTORY: [
    "這筆紀錄自相矛盾(待審候選卻宣稱已獲產圖授權),因此不予顯示",
    "This record contradicts itself (a pending candidate claiming figure authorization) and is not shown",
  ],
  REFUSED_NO_SOURCE: [
    "這筆候選沒有可回溯的來源,因此不予顯示",
    "This candidate has no traceable source and is not shown",
  ],
  LOCATOR_IMPRECISE: [
    "章節級定位 —— 足以指出出處,不足以指出哪一式",
    "Section-level locator — enough to name the source, not enough to name the equation",
  ],
});

export const hasPreviewWords = (code) => Object.hasOwn(PREVIEW_WORDS, code);

export function previewWords(code) {
  if (!hasPreviewWords(code)) {
    // 丟出來,而不是回傳識別碼。回傳識別碼會讓 `UNSUPPORTED_RELATION` 這種
    // 字串直接出現在使用者眼前,而那不是一句話。
    throw new RangeError(`沒有這個詞彙:${code}`);
  }
  const [zh, en] = PREVIEW_WORDS[code];
  return freeze({ zh, en, sentence: `${zh} · ${en}` });
}

/** 為什麼一筆紀錄不該被畫出來。null 表示可以畫。 */
export function refusalFor(candidate) {
  const pending = candidate?.isCanonical === false || Boolean(candidate?.reviewState);
  if (pending && (candidate?.grantsFigureAuthorization || candidate?.isCanonical)) {
    return "REFUSED_CONTRADICTORY";
  }
  const sources = Array.isArray(candidate?.sources) ? candidate.sources : [];
  if (sources.length === 0 || !sources.some((s) => s?.documentId)) {
    return "REFUSED_NO_SOURCE";
  }
  return null;
}

const el = (doc, tag, cls, text) => {
  const node = doc.createElement(tag);
  if (cls) node.className = cls;
  if (typeof text === "string") node.textContent = text;
  return node;
};

function sourceList(doc, sources) {
  const list = el(doc, "ul", "xp-sources");
  for (const source of sources) {
    if (!source?.documentId) continue;
    const item = el(doc, "li", "xp-source");
    item.setAttribute("data-document-id", source.documentId);
    if (source.locatorPrecision) item.setAttribute("data-locator-precision", source.locatorPrecision);

    const where = [
      source.documentTitle || source.documentId,
      source.page == null ? null : `p.${source.page}`,
      source.spanId || null,
    ].filter(Boolean).join(" · ");
    item.append(el(doc, "span", "xp-source-where", where));

    // 定位精度要說出口。章節級與式號級不是同一件事,而「有來源」會被讀成
    // 「指得到那一式」。
    if (source.locatorPrecision && source.locatorPrecision !== "EQUATION_NUMBER") {
      item.append(el(doc, "small", "xp-locator-note", previewWords("LOCATOR_IMPRECISE").sentence));
    }
    if (source.linkedBecause) {
      const why = el(doc, "small", "xp-linked-because", source.linkedBecause);
      why.setAttribute("data-linked", "SOURCE_LINK");
      item.append(why);
    }
    list.append(item);
  }
  return list;
}

function assumptions(doc, candidate) {
  const box = el(doc, "div", "xp-assumptions");
  box.append(el(doc, "h5", "xp-heading", previewWords("ASSUMPTIONS_HEADING").sentence));

  const declared = candidate?.conditions?.declared ?? candidate?.conditions ?? null;
  const statements = declared && typeof declared === "object"
    ? Object.entries(declared).filter(([, value]) => value != null && value !== "")
    : [];

  if (statements.length === 0) {
    box.append(el(doc, "p", "xp-assumption-missing", previewWords("ASSUMPTIONS_UNDECLARED").sentence));
    box.setAttribute("data-conditions", "NOT_DECLARED");
    return box;
  }

  const list = el(doc, "dl", "xp-assumption-list");
  for (const [field, value] of statements) {
    const term = el(doc, "dt", "", field);
    term.setAttribute("data-condition-field", field);
    list.append(term, el(doc, "dd", "", String(value)));
  }
  box.setAttribute("data-conditions", "DECLARED");
  box.append(list);
  return box;
}

/**
 * 逐條資格。兩行,分開,中間不做總結。
 *
 * `eligibility` 由 pcs-formula-eligibility.js(或後端回傳的同一份形狀)提供,
 * 這裡不重算 —— 重算等於在畫面層開第二套授權規則。
 */
export function renderEligibilityRows(doc, eligibility) {
  const box = el(doc, "div", "xp-eligibility");
  const analysis = eligibility?.EXPLORATORY_PREVIEW ?? null;
  const figure = eligibility?.SCIENTIFIC_FIGURE ?? null;

  const row = (code, verdict, detail, flag) => {
    const line = el(doc, "div", "xp-eligibility-row");
    line.setAttribute("data-use", flag);
    line.setAttribute("data-allowed", String(Boolean(verdict)));
    line.append(el(doc, "span", "xp-use", previewWords(code).sentence));
    line.append(el(doc, "span", "xp-verdict", previewWords(verdict ? "YES" : "NO").sentence));
    if (detail) line.append(el(doc, "small", "xp-why", detail));
    return line;
  };

  box.append(row("ANALYSIS_ROW", analysis?.allowed === true, analysis?.label ?? null, "EXPLORATORY_PREVIEW"));
  box.append(row("FIGURE_ROW", figure?.allowed === true, figure?.why ?? null, "SCIENTIFIC_FIGURE"));
  box.append(el(doc, "small", "xp-separate", previewWords("SEPARATE_ANSWERS").sentence));
  return box;
}

/** 一張候選卡片,或者一句拒畫的理由。 */
export function renderCandidate(doc, candidate) {
  const refusal = refusalFor(candidate);
  if (refusal) {
    const refused = el(doc, "li", "xp-card xp-refused", previewWords(refusal).sentence);
    refused.setAttribute("data-refused", refusal);
    if (candidate?.id) refused.setAttribute("data-candidate-id", candidate.id);
    return refused;
  }

  const card = el(doc, "li", "xp-card");
  card.setAttribute("data-candidate-id", candidate.id ?? "");
  card.setAttribute("data-review-state", candidate.reviewState ?? "");
  card.setAttribute("data-form-key", candidate.formKey ?? "");
  // 隔離的預覽:說在屬性上,樣式層才有東西可以掛。
  card.setAttribute("data-isolated", "true");
  card.setAttribute("data-exploratory", "true");

  // 規則 1:標籤是第一個元素,不是角落的小字。
  const banner = el(doc, "p", "xp-banner", previewWords("EXPLORATORY_BANNER").sentence);
  banner.setAttribute("data-banner", "EXPLORATORY_PREVIEW");
  card.append(banner);

  const expression = el(doc, "p", "xp-expression", candidate.expression ?? "");
  expression.setAttribute("data-normalised", candidate.normalisedForm ?? "");
  card.append(expression);

  const sources = el(doc, "div", "xp-source-box");
  sources.append(el(doc, "h5", "xp-heading", previewWords("SOURCE_HEADING").sentence));
  sources.append(sourceList(doc, candidate.sources));
  card.append(sources);

  card.append(assumptions(doc, candidate));
  card.append(renderEligibilityRows(doc, candidate.eligibility));

  // 為什麼它被單獨留下來給人判,如果有的話。
  if (candidate.heldSeparateBecause) {
    const held = el(doc, "p", "xp-held", candidate.heldSeparateBecause);
    held.setAttribute("data-held", "HELD_SEPARATE_FOR_REVIEW");
    card.append(held);
  }
  return card;
}

/**
 * 整個探索性預覽區。
 *
 * 空的時候說「沒有人提交過」,而不是顯示 0 —— 0 會被讀成「分析過了,什麼都
 * 沒找到」,那是另一件事。
 */
export function renderExploratoryPreview(doc, { candidates = [], unavailableReason = null } = {}) {
  const box = el(doc, "section", "xp-preview");
  box.setAttribute("data-region", "EXPLORATORY_PREVIEW");

  // Read failure first, and it is NOT an empty list.
  //
  // The mount used to coerce a failed read into `[]`, which rendered "nobody
  // has submitted yet" while the backend was down -- the exact conflation
  // loadCandidates() returns a reason to prevent. Caught in a real browser
  // with the worker stopped.
  if (unavailableReason) {
    /*
     * 「還沒開放」與「讀不到」是兩句話。面板另一半(共享彙總)早就分開說了,
     * 這一半不分開,同一次故障就會在同一個畫面上出現兩句互相矛盾的解釋。
     */
    const notReady = unavailableReason === "SCHEMA_NOT_READY";
    const note = el(doc, "p", notReady ? "xp-not-ready" : "xp-unavailable",
      previewWords(notReady ? "CANDIDATES_NOT_OPEN_YET" : "CANDIDATES_UNREADABLE").sentence);
    note.setAttribute("data-unavailable", unavailableReason);
    box.append(note);
    return box;
  }

  box.setAttribute("data-candidate-count", String(candidates.length));

  if (candidates.length === 0) {
    box.append(el(doc, "p", "xp-empty", previewWords("NO_CANDIDATES").sentence));
    return box;
  }

  const list = el(doc, "ul", "xp-cards");
  for (const candidate of candidates) list.append(renderCandidate(doc, candidate));
  box.append(list);
  return box;
}

/**
 * 讀候選。
 *
 * 讀不到就說讀不到。這裡刻意不回空清單 —— 一個把「讀不到」當成「沒有候選」
 * 的介面,最後會在缺席上畫出一張圖。這條跟 corpus API 的 fail-closed 是同一
 * 條理由。
 */
export async function loadCandidates(fetcher = fetch, base = "", limit = 50) {
  try {
    const response = await fetcher(`${base}/api/knowledge/candidates?limit=${limit}`, { cache: "no-store" });
    if (!response.ok) {
      /*
       * 非 2xx 時也看一眼主體,理由與 loadSharedReport 相同:後端用 503 回報
       * SCHEMA_NOT_READY,而 503 也是代理或重啟中的 Worker 會回的東西。
       *
       * 這裡還多一個理由 —— 面板的兩半讀的是兩個端點。只有一半去讀主體時,
       * 同一次故障會被畫成「還沒有開放」加「讀不到」兩句互相矛盾的話,而讀
       * 的人沒有辦法知道哪一句才是真的。
       */
      const stated = await response.json?.().then((b) => b?.status ?? null).catch(() => null);
      return { ok: false, reason: stated ?? `HTTP ${response.status}` };
    }
    const body = await response.json();
    if (body?.status !== "OK") return { ok: false, reason: body?.status ?? "UNKNOWN" };
    return { ok: true, candidates: Array.isArray(body.candidates) ? body.candidates : [] };
  } catch (error) {
    return { ok: false, reason: String(error?.message || error) };
  }
}
