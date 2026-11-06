/**
 * pcs-knowledge-session.js — 兩種報告,兩個生命週期
 *
 * 這個模組存在,是因為原本的做法有一個會洩漏的機制。
 *
 * `data/knowledge-acquisition/latest-report.json` 是**一個**檔案,提交進版本庫,
 * 由靜態主機服務給**每一位訪客**,而且裡面含 `expression` 與 `documentId`。
 * 今天裡面只有 DEMO 資料,所以今天沒有洩漏 —— 但只要有一次真實分析寫進那個
 * 路徑,那個人正在讀的論文、擷取到的式子、定位,就會變成全站公開內容。
 *
 * 而且它還有第二個毛病:A 剛跑完分析,B 一打開頁面看到的是 A 的報告,
 * 並且會合理地以為那是自己的。
 *
 * 所以報告被拆成兩種,而且永遠不混:
 *
 *   SHARED    共享候選庫的彙總。只有數字,沒有任何一條式子、沒有任何 documentId。
 *             來自 `/api/knowledge/report`,所有人看到的是同一份,而那沒問題,
 *             因為裡面沒有任何人的東西。
 *
 *   SESSION   這一次分析的逐條結果。只活在這個瀏覽器的這個分頁工作階段裡,
 *             **從不寫入任何共享位置**,也不隨頁面部署。離開就沒了。
 *             要留下來的唯一途徑是明確提交 —— 而提交會先經過最小化。
 *
 * 一句話:**共享的沒有內容,有內容的不共享。**
 */

const freeze = Object.freeze;

export const REPORT_SCOPE = freeze({
  SHARED: "SHARED",
  SESSION: "SESSION",
});

/** sessionStorage 的 key。帶 scope 字樣,免得日後有人以為它是共享狀態。 */
export const SESSION_KEY = "pcs.knowledge.session-report.v1";

/**
 * 工作階段報告能放哪些欄位。
 *
 * 白名單,不是拒絕清單 —— 即使它不離開瀏覽器,原文段落也沒有理由被存下來:
 * sessionStorage 在同源下讀得到,而這個網域還有其他頁面。
 */
const SESSION_FIELDS = freeze([
  "documentId", "generatedAt", "items", "counts", "persistError",
  "searchEvidence", "storeBefore", "storeAfter",
]);

const ITEM_FIELDS = freeze([
  "expression", "outcome", "candidateId", "admission", "reviewState",
  "comparison", "searchResult", "evidenceLevel", "spanId", "page",
  "locatorPrecision", "eligibility", "adjudication", "because",
  /*
   * 條目身分的四個欄位。
   *
   * `matchedForm` 與 `undecidedSiblings` 是參考語料裡的 canonical 形式 ——
   * 公開資料,不是使用者貼進來的東西,所以放進工作階段沒有隱私問題。放進來
   * 的理由是畫面要說得出「你這條與**哪一式**相同」:少了它,一個待審的條目
   * 身分就只剩一個標籤,讀的人無從判斷那個待審是在待什麼。
   */
  "entryIdentity", "entryIdentityBecause", "matchedForm", "formVerdict",
  "undecidedSiblings", "registryId",
]);

const pick = (object, fields) => {
  const kept = {};
  const dropped = [];
  for (const [key, value] of Object.entries(object ?? {})) {
    if (fields.includes(key)) kept[key] = value; else dropped.push(key);
  }
  return { kept, dropped };
};

/** 把一次分析結果整理成可以放進工作階段的形狀。 */
export function sessionReport(raw) {
  const top = pick(raw, SESSION_FIELDS);
  const dropped = new Set(top.dropped);
  const items = (Array.isArray(top.kept.items) ? top.kept.items : []).map((item) => {
    const inner = pick(item, ITEM_FIELDS);
    for (const key of inner.dropped) dropped.add(key);
    return inner.kept;
  });
  return freeze({
    scope: REPORT_SCOPE.SESSION,
    ...top.kept,
    items: freeze(items),
    droppedFields: freeze([...dropped]),
    note: "這份報告只存在於你這個瀏覽器工作階段,沒有上傳、沒有寫入共享位置",
  });
}

/**
 * 存起來,但不要為此讓頁面壞掉。
 *
 * sessionStorage 在私密視窗、封鎖站台資料、或預覽框架裡可以直接丟例外,
 * 所以每一次讀寫都包起來,而且讀不到時回 null 而不是回一個空報告 ——
 * 空報告會被畫成「分析過了,什麼都沒找到」。
 */
export function saveSessionReport(report, storage = globalThis.sessionStorage) {
  try {
    storage?.setItem(SESSION_KEY, JSON.stringify(sessionReport(report)));
    return true;
  } catch {
    return false;
  }
}

export function loadSessionReport(storage = globalThis.sessionStorage) {
  try {
    const raw = storage?.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.scope === REPORT_SCOPE.SESSION ? parsed : null;
  } catch {
    return null;
  }
}

export function clearSessionReport(storage = globalThis.sessionStorage) {
  try {
    storage?.removeItem(SESSION_KEY);
    return true;
  } catch {
    return false;
  }
}

/**
 * 共享彙總。
 *
 * 讀不到就說讀不到。這裡不回零 —— 零會被讀成「資料庫是空的」,而那跟
 * 「讀不到資料庫」是兩件事,混淆的後果在 corpus API 的註解裡已經寫過一次。
 */
export async function loadSharedReport(fetcher = fetch, base = "") {
  try {
    const response = await fetcher(`${base}/api/knowledge/report`, { cache: "no-store" });
    if (!response.ok) {
      /*
       * 非 2xx 時仍然看一眼主體。
       *
       * 後端用 503 回報 SCHEMA_NOT_READY,而 503 也是代理、CDN、重啟中的
       * Worker 會回的東西。只看狀態碼的話,「這個功能還沒開放」與「這一刻
       * 連不上」會變成同一個字串,而那兩件事對使用者的意思相反:一個重試
       * 沒有用,一個重試可能就好了。能分辨的資訊在主體裡,所以去讀它 ——
       * 讀不到就退回狀態碼,不猜。
       */
      const stated = await response.json?.().then((b) => b?.status ?? null).catch(() => null);
      return { ok: false, reason: stated ?? `HTTP ${response.status}` };
    }
    const body = await response.json();
    if (body?.status !== "OK") return { ok: false, reason: body?.reason ?? body?.status ?? "UNKNOWN" };
    return { ok: true, scope: REPORT_SCOPE.SHARED, report: body };
  } catch (error) {
    return { ok: false, reason: String(error?.message || error) };
  }
}

/**
 * 共享彙總不得含任何人的內容。
 *
 * 這是一道執行時的檢查,不只是一個約定:如果後端哪天開始回傳 documentId 或
 * expression,這裡會擋下來,而不是把它畫到每個訪客的畫面上。
 */
const FORBIDDEN_IN_SHARED = freeze(["expression", "documentId", "spanId", "passage", "submitterId", "installId"]);

export function sharedReportIsContentFree(report) {
  const offenders = [];
  const walk = (node) => {
    if (!node || typeof node !== "object") return;
    for (const [key, value] of Object.entries(node)) {
      if (FORBIDDEN_IN_SHARED.includes(key)) offenders.push(key);
      walk(value);
    }
  };
  walk(report);
  return freeze({ ok: offenders.length === 0, offenders: freeze([...new Set(offenders)]) });
}
