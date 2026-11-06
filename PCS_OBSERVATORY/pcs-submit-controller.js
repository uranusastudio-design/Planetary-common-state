/**
 * pcs-submit-controller.js — 把一次分析送進共享候選庫
 *
 * 這是論文分析那條線最後缺的一段。頁面已經能分析,但分析完就停在那裡 ——
 * 沒有任何路徑把結果交出去。端到端驗收時那個提交是我在主控台用 `fetch`
 * 發的,也就是這支模組要取代的那件事。
 *
 * 三條規則決定了它的形狀:
 *
 *   **原文不離開這台機器。** 分析結果裡有 `structure.text` 與 `claim.text`,
 *   那是使用者貼進來的整段原文。送出的只有式子與定位。不是遮蔽,是從一開始
 *   就不放進 payload —— 而且送出前畫面要先說清楚什麼會走、什麼不會走。
 *
 *   **冪等鍵在按下去的那一刻產生一次,重試沿用同一把。** 網路失敗之後重試
 *   不該產生第二筆候選;換一次新的提交才換一把新的鍵。
 *
 *   **回報後端真正說了什麼。** 候選 ID、入庫種類、兩個資格、被丟掉的欄位,
 *   全部照抄。寫入失敗就說失敗,不顯示任何樂觀的數字 —— 這一條在 V1 的
 *   檔案後端上錯過一次,不要在這裡再錯第二次。
 */

import { minimiseForSharing } from "./pcs-public-submission.mjs";
import { saveSessionReport } from "./pcs-knowledge-session.js?v=knowledge-panel-v50-c4db0690";

const freeze = Object.freeze;

export const SUBMIT_OUTCOME = freeze({
  ACCEPTED: "ACCEPTED",
  NOTHING_ACCEPTED: "NOTHING_ACCEPTED",
  RATE_LIMITED: "RATE_LIMITED",
  REFUSED: "REFUSED",
  UNAVAILABLE: "UNAVAILABLE",
  NOT_READY: "NOT_READY",
});

/** 這台瀏覽器的匿名識別碼。不是帳號,也不是人。 */
export const INSTALL_ID_KEY = "pcs.installId.v1";

const urlSafe = (bytes) => [...bytes]
  .map((b) => "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_"[b % 64])
  .join("");

/**
 * 讀出或產生 installId。
 *
 * 用 localStorage,因為這是「這個瀏覽器的方便值」而不是需要可靠保存的狀態:
 * 使用者清掉它就換一個身分,而那是**設計**,不是缺陷 —— 後端那一側已經寫明
 * per-submitter 限流只是減速丘,真正的天花板是全站窗口。
 *
 * 每一次讀寫都包起來:無痕視窗、封鎖站台資料、預覽框架裡 localStorage 會直接
 * 丟例外。拿不到就回一個只在這次工作階段有效的值,頁面不因此壞掉。
 */
export function installId(storage = globalThis.localStorage, random = globalThis.crypto) {
  const mint = () => {
    const bytes = new Uint8Array(18);
    if (random?.getRandomValues) random.getRandomValues(bytes);
    else for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
    return `pcs-${urlSafe(bytes)}`;
  };
  try {
    const existing = storage?.getItem(INSTALL_ID_KEY);
    if (typeof existing === "string" && /^[A-Za-z0-9_-]{8,128}$/.test(existing)) return existing;
    const minted = mint();
    storage?.setItem(INSTALL_ID_KEY, minted);
    return minted;
  } catch {
    return mint();
  }
}

/** 一次提交的冪等鍵。按下去產生一次,重試沿用。 */
export function newIdempotencyKey(random = globalThis.crypto) {
  const bytes = new Uint8Array(12);
  if (random?.getRandomValues) random.getRandomValues(bytes);
  else for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
  return `pa-${Date.now()}-${urlSafe(bytes)}`;
}

/**
 * 從分析結果組出 payload,並說出什麼被留下了。
 *
 * 白名單式:只挑出式子與定位,其餘一概不進來。`structure.text` 與 `claim.text`
 * 是整段原文,它們連碰都不碰。回傳物件裡的 `withheld` 是要顯示給使用者看的 ——
 * 「你貼的原文沒有被送出去」這句話該由畫面說,不是藏在文件裡。
 */
export function buildSubmission(result, { installId: who, page = null } = {}) {
  if (!result || result.ready !== true) {
    return freeze({ ok: false, reason: "NOT_READY", line: result?.line ?? null });
  }
  /*
   * The expression is read from `inspection.expression`, which is the
   * inspection's own record of what was inspected, not from
   * `formula.formula.text` — the two are the same string today, and reading
   * the field that is named for the job means a change to the block shape
   * cannot silently send something else.
   */
  const expression = (result.inspection?.expression ?? "").trim();
  if (!expression) {
    return freeze({ ok: false, reason: "NO_FORMULA",
      line: "這次分析沒有式子可以提交 · 共享候選庫收的是公式,不是段落" });
  }

  /*
   * `page` comes from the caller, not from the result.
   *
   * analysePassage() accepts a page and encodes it into the spanId
   * (`user_asserted:doi:x:3:1`) but leaves `page: null` on every block it
   * builds. Parsing it back out of the spanId would make this module depend on
   * that string's format, so the page is passed in by whoever read it off the
   * form. Existing behaviour is left alone; this just does not pretend to
   * recover what the analysis dropped.
   */
  const numbered = result.formula?.numberStated === true;
  const payload = {
    documentId: result.documentId,
    installId: who,
    formulas: [{
      expression,
      spanId: result.spanId ?? null,
      page: page ?? null,
      // 式號最精確,其次頁碼,都沒有就只到章節級 —— 而章節級指不出哪一式。
      locatorPrecision: numbered ? "EQUATION_NUMBER" : (page ? "PAGE" : "SECTION"),
    }],
  };

  // 跑一次 Observatory 自己的最小化,拿它列出的 droppedFields;伺服器會再跑一次。
  const minimised = minimiseForSharing(payload);

  const withheld = [];
  if (result.structure?.text) withheld.push("passage");
  if (result.claim?.text) withheld.push("claim text");
  if (result.reading) withheld.push("voice/modality reading");

  return freeze({
    ok: true,
    payload: freeze({ ...minimised.shared, formulas: payload.formulas }),
    withheld: freeze(withheld),
    note: "共享候選庫只收式子與定位;你貼的原文留在這台機器上",
  });
}

const isJson = (r) => (r.headers?.get?.("content-type") || "").includes("json");

/**
 * 送出。
 *
 * `idempotencyKey` 由呼叫端提供並在重試時沿用 —— 這支函式不自己產生,因為
 * 「同一次提交」的界線是使用者按下按鈕那一刻,不是這個函式被呼叫的次數。
 */
export async function submit({
  payload, idempotencyKey, base = "", fetcher = globalThis.fetch,
}) {
  let response;
  try {
    response = await fetcher(`${base}/api/knowledge/submissions`, {
      method: "POST",
      headers: { "content-type": "application/json", "idempotency-key": idempotencyKey },
      body: JSON.stringify(payload),
    });
  } catch (error) {
    return freeze({
      outcome: SUBMIT_OUTCOME.UNAVAILABLE,
      reason: String(error?.message || error),
      line: "送不出去 —— 這是「連不上」,不是「被拒絕」,也不是「已送出」",
    });
  }

  const body = isJson(response) ? await response.json().catch(() => null) : null;

  if (response.status === 429) {
    return freeze({
      outcome: SUBMIT_OUTCOME.RATE_LIMITED,
      scope: body?.scope ?? null,
      retryAfterSeconds: Number(response.headers?.get?.("retry-after")) || null,
      inWindow: body?.inWindow ?? null,
      limit: body?.limit ?? null,
      line: body?.scope === "SITE"
        ? "PCS 這個時段的全站提交量已滿 · 稍後再試"
        : "你這個時段的提交次數已達上限 · 稍後再試",
    });
  }

  if (!response.ok || body?.status !== "OK") {
    /*
     * 任何非 OK 的回應都在這裡結束,而且不帶任何「已新增」的數字。
     * SCHEMA_NOT_READY 特別標出來,因為它的意思是「後端還沒準備好」,
     * 跟「你的東西有問題」是兩件事,使用者分得出來才不會一直重試。
     */
    return freeze({
      outcome: body?.status === "SCHEMA_NOT_READY" ? SUBMIT_OUTCOME.UNAVAILABLE : SUBMIT_OUTCOME.REFUSED,
      status: body?.status ?? `HTTP ${response.status}`,
      reason: body?.reason ?? null,
      detail: body?.detail ?? null,
      rejected: freeze(body?.rejected ?? []),
      line: body?.status === "SCHEMA_NOT_READY"
        ? "共享候選庫還沒有開放 —— 沒有東西被寫入"
        : "這次提交沒有被接受 —— 沒有東西被寫入",
    });
  }

  const accepted = body.accepted ?? [];
  return freeze({
    outcome: accepted.length > 0 ? SUBMIT_OUTCOME.ACCEPTED : SUBMIT_OUTCOME.NOTHING_ACCEPTED,
    accepted: freeze(accepted),
    rejected: freeze(body.rejected ?? []),
    droppedFields: freeze(body.droppedFields ?? []),
    replayed: body.replayed === true,
    // 每一次都照抄後端那句話,包含全部被拒的時候。
    authorization: body.authorization ?? null,
    limits: body.limits ?? null,
    line: accepted.length > 0
      ? "已進入待審候選區 —— 這不是驗證,也不是產圖授權"
      : "沒有任何一條被接受",
  });
}

/**
 * 一次完整的提交,並把結果記進這個工作階段。
 *
 * 工作階段報告只進 sessionStorage,離開就沒了 —— 它帶著式子與 documentId,
 * 那是使用者自己的東西,不該出現在任何共享位置。
 */
export async function submitAnalysis(result, {
  base = "", fetcher = globalThis.fetch,
  storage = globalThis.localStorage, session = globalThis.sessionStorage,
  random = globalThis.crypto, idempotencyKey = null, page = null,
} = {}) {
  const built = buildSubmission(result, { installId: installId(storage, random), page });
  if (!built.ok) {
    return freeze({ outcome: SUBMIT_OUTCOME.NOT_READY, reason: built.reason, line: built.line });
  }

  const key = idempotencyKey ?? newIdempotencyKey(random);
  const sent = await submit({ payload: built.payload, idempotencyKey: key, base, fetcher });

  saveSessionReport({
    documentId: result.documentId,
    generatedAt: new Date().toISOString(),
    persistError: sent.outcome === SUBMIT_OUTCOME.ACCEPTED || sent.outcome === SUBMIT_OUTCOME.NOTHING_ACCEPTED
      ? null : (sent.reason ?? sent.status ?? sent.outcome),
    counts: {
      examined: 1,
      newCandidates: (sent.accepted ?? []).filter((a) => a.admission === "NEW").length,
      alreadyInRegistry: 0,
      sourceLinksAdded: (sent.accepted ?? []).filter((a) => a.admission === "EXISTING_SOURCE_LINKED").length,
      pendingHumanReview: (sent.accepted ?? []).length,
    },
    items: (sent.accepted ?? []).map((a) => ({
      expression: a.expression, outcome: a.admission, candidateId: a.candidateId,
      eligibility: a.eligibility, because: a.adjudication?.because ?? null,
    })),
  }, session);

  return freeze({ ...sent, withheld: built.withheld, idempotencyKey: key });
}
