/**
 * pcs-academic-search.mjs — 學術來源搜尋
 *
 * 只有在 PCS 自己的 Registry 找不到時才會被呼叫,而且它能回報的東西比大家
 * 想要的少:OpenAlex 與 Crossref 回的是**書目**,不是公式。它們能告訴你
 * 「有一篇論文叫這個名字、DOI 是這個」,不能告訴你「那篇論文裡確實寫著
 * 這一條式子」。
 *
 * 這個差別是整個模組唯一在乎的事。所以搜尋結果一律標成
 * `BIBLIOGRAPHIC_ONLY`,而且帶著一句不能被省略的話:
 *
 *   只有 DOI、標題或摘要,不足以確認公式。
 *
 * 搜尋失敗時回 SEARCH_FAILED 並附上原因。**不編造來源**,一個都不編。
 */
import { searchPhrase, representationsOf } from "./pcs-notation-representations.js";

export const SEARCH_RESULT = Object.freeze({
  BIBLIOGRAPHIC_ONLY: "BIBLIOGRAPHIC_ONLY",
  NO_RESULT: "NO_RESULT",
  SEARCH_FAILED: "SEARCH_FAILED",
  NOT_ATTEMPTED: "NOT_ATTEMPTED",
});

export const EVIDENCE_LEVEL = Object.freeze({
  FULL_TEXT_FORMULA_CONFIRMED: "FULL_TEXT_FORMULA_CONFIRMED",
  BIBLIOGRAPHIC_ONLY: "BIBLIOGRAPHIC_ONLY",
  NONE: "NONE",
});

const CAVEAT = "只有 DOI、標題或摘要,不足以確認這篇論文寫了這條公式";

/** OpenAlex。免費、不需要金鑰,禮貌起見帶一個聯絡用的 mailto。 */
export function openAlexAdapter({ fetcher = fetch, mailto = "uranusastudio@gmail.com", timeoutMs = 8000 } = {}) {
  return async (query) => {
    const url = `https://api.openalex.org/works?search=${encodeURIComponent(query)}&per-page=3&mailto=${encodeURIComponent(mailto)}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetcher(url, { signal: controller.signal, headers: { accept: "application/json" } });
      if (!res.ok) return { ok: false, reason: `HTTP ${res.status}` };
      const body = await res.json();
      return {
        ok: true,
        works: (body.results || []).map((w) => ({
          title: w.display_name ?? null,
          doi: w.doi ?? null,
          year: w.publication_year ?? null,
          venue: w.host_venue?.display_name ?? w.primary_location?.source?.display_name ?? null,
          openAlexId: w.id ?? null,
        })),
      };
    } catch (error) {
      return { ok: false, reason: error?.name === "AbortError" ? "TIMEOUT" : String(error?.message || error) };
    } finally {
      clearTimeout(timer);
    }
  };
}

/**
 * 搜尋一條在 Registry 裡找不到的公式。
 *
 * `adapter` 可注入,測試不碰網路;正式用 OpenAlex。無論哪一種,回傳的證據
 * 等級都不會超過 BIBLIOGRAPHIC_ONLY —— 因為這條路拿不到原文公式。
 */
export async function searchForFormula({ expression, context = "", adapter, now = new Date().toISOString() }) {
  const base = {
    kind: "ACADEMIC_SEARCH",
    expression,
    searchedAt: now,
    evidenceLevel: EVIDENCE_LEVEL.NONE,
    caveat: CAVEAT,
    // 寫在物件上,因為這是下游最容易讀錯的一句。
    confirmsFormulaInSource: false,
    // 原始式子與它的其他寫法一起留下,好讓人看得出查詢是怎麼來的。
    representations: representationsOf(expression),
  };
  if (typeof adapter !== "function") {
    return Object.freeze({ ...base, result: SEARCH_RESULT.NOT_ATTEMPTED, reason: "沒有提供搜尋介面" });
  }
  /*
   * 查詢字串是**描述**,不是式子 —— 而這是量出來的,不是設計出來的。
   *
   * PCS-TEST-001 第一次跑,兩條 LaTeX 高斯定律回 NO_RESULT。我原本以為
   * 問題在拼法,於是做了多重表示法,把式子改寫成 `div b=0` 或
   * 「divergence of b equals 0」再送出去。結果高斯定律修好了,
   * **萬有引力與庫侖定律卻從有結果掉成 NO_RESULT** —— 改寫對純文字式子
   * 是雜訊。
   *
   * 所以四種查詢寫法各打一次 OpenAlex 實測,結論是只送 context 全面最好:
   *
   *   raw + ctx      重力 2 · 庫侖 3 · 磁高斯 0 · 電高斯 0
   *   ascii + ctx    重力 0 · 庫侖 0 · 磁高斯 3 · 電高斯 0
   *   verbose + ctx  重力 0 · 庫侖 0 · 磁高斯 3 · 電高斯 1
   *   **context 單獨   重力 3 · 庫侖 3 · 磁高斯 3 · 電高斯 3**
   *
   * 而且 context 單獨拿到的標題最切題。道理不難:OpenAlex 搜的是標題與
   * 摘要,式子字串在那裡是雜訊,人寫的描述才是能對上的東西。
   *
   * 這同時再一次說明為什麼證據等級封頂在 BIBLIOGRAPHIC_ONLY:我們搜到的
   * 是**關於這個主題的論文**,從來就不是「寫著這條式子的論文」。
   *
   * 沒有 context 時才退回用式子 —— 那時有總比沒有好,但那正是最弱的情況。
   */
  const phrase = searchPhrase(expression);
  const usedContext = Boolean(context && context.trim());
  const query = (usedContext ? context : phrase).slice(0, 200);
  const res = await adapter(query);
  if (!res || res.ok !== true) {
    return Object.freeze({ ...base, result: SEARCH_RESULT.SEARCH_FAILED, reason: res?.reason ?? "unknown",
      works: Object.freeze([]) });
  }
  if (!res.works || res.works.length === 0) {
    return Object.freeze({ ...base, result: SEARCH_RESULT.NO_RESULT, works: Object.freeze([]) });
  }
  return Object.freeze({
    ...base,
    result: SEARCH_RESULT.BIBLIOGRAPHIC_ONLY,
    evidenceLevel: EVIDENCE_LEVEL.BIBLIOGRAPHIC_ONLY,
    works: Object.freeze(res.works.map((w) => Object.freeze({ ...w }))),
    query,
    queryPhrase: phrase,
    queryBasis: usedContext ? "CONTEXT_DESCRIPTION" : "EXPRESSION_PHRASE",
  });
}
