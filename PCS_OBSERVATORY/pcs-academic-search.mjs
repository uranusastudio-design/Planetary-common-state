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
  };
  if (typeof adapter !== "function") {
    return Object.freeze({ ...base, result: SEARCH_RESULT.NOT_ATTEMPTED, reason: "沒有提供搜尋介面" });
  }
  const query = [expression, context].filter(Boolean).join(" ").slice(0, 200);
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
  });
}
