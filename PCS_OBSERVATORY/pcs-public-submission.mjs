/**
 * pcs-public-submission.mjs — V2 · 公開提交的閘門
 *
 * 開放所有人提交,不等於開放無限制匿名寫入。這個模組是那條界線,而且它
 * 必須在任何東西落地**之前**跑完。
 *
 * 它守三件事,順序就是重要性:
 *
 *   隱私。使用者貼進來的是論文段落,裡面可能有他自己的草稿、未發表的內
 *   容、或個人資料。共享資料庫要的只有**公式、必要的科學描述、以及合法
 *   可用的來源資訊** —— 所以原文段落預設不保存,只留擷取到的式子與定位。
 *   這不是事後刪除,是根本不接收。
 *
 *   濫用。大小上限、每個提交者的速率上限、同一條式子的重複提交上限。
 *   拒絕要說出是哪一條規則擋的,否則使用者只會再試一次。
 *
 *   身分。提交者以**加鹽雜湊**記錄,足以做速率限制與審計,不足以還原是誰。
 *   鹽不在這個模組裡,由呼叫端提供,因為把鹽寫進原始碼等於沒有鹽。
 */
/*
 * 這支模組不得有任何只在 Node 跑得起來的頂層 import。
 *
 * 它被瀏覽器(pcs-submit-controller.js)與 Worker(vendored 副本)同時載入。
 * 原本這裡有一行 `import { createHash } from "node:crypto"`,只為了
 * submitterId() 一個函式 —— 而頂層 import 會在模組求值前解析,所以那一行
 * 讓整支模組在瀏覽器裡載不進來,連帶讓提交控制器在頁面上一行都跑不了。
 * submitterId() 已移到 pcs-public-submission-id.mjs。
 */

const freeze = Object.freeze;

export const REJECTION = freeze({
  EXPRESSION_TOO_LONG: "EXPRESSION_TOO_LONG",
  PAYLOAD_TOO_LARGE: "PAYLOAD_TOO_LARGE",
  TOO_MANY_FORMULAS: "TOO_MANY_FORMULAS",
  RATE_LIMIT_EXCEEDED: "RATE_LIMIT_EXCEEDED",
  REPEATED_SUBMISSION: "REPEATED_SUBMISSION",
  EMPTY_EXPRESSION: "EMPTY_EXPRESSION",
  CONTROL_CHARACTERS: "CONTROL_CHARACTERS",
  MISSING_DOCUMENT_ID: "MISSING_DOCUMENT_ID",
});

export const LIMITS = freeze({
  maxExpressionChars: 2000,
  maxFormulasPerSubmission: 50,
  maxPayloadBytes: 256 * 1024,
  maxSubmissionsPerWindow: 20,
  windowMs: 60 * 60 * 1000,
  maxRepeatsOfSameFormula: 3,
});

/**
 * 只留下共享資料庫需要的東西。
 *
 * 原文段落、檔名、使用者自己的筆記一律不進來 —— 不是遮蔽,是不接收。
 * 回傳物件裡明確列出被丟掉的欄位,好讓介面可以告訴使用者「你貼的原文沒
 * 有被保存」。
 */
export function minimiseForSharing(submission) {
  const dropped = [];
  const keep = {};
  for (const [k, v] of Object.entries(submission ?? {})) {
    if (["passage", "fullText", "rawDocument", "fileName", "notes", "userEmail", "userName"].includes(k)) {
      dropped.push(k);
      continue;
    }
    keep[k] = v;
  }
  return freeze({
    shared: freeze(keep),
    droppedFields: freeze(dropped),
    note: "共享資料庫只保存公式、必要科學描述與來源資訊;原文段落與個人資料不保存",
  });
}

const hasControlChars = (s) => /[\u0000-\u0008\u000B\u000C\u000E-\u001F]/.test(s);

/**
 * 檢查一次提交。回傳被接受的式子與被拒絕的式子,兩邊都帶理由。
 *
 * `history` 是這個提交者近期的提交紀錄,由呼叫端提供(正式環境會是 KV 或
 * D1)。這裡不自己持有狀態,因為一個會記憶的檢查器在 Worker 裡會變成一個
 * 每個 isolate 各記一份的檢查器。
 */
export function screenSubmission({
  submitterId: who, documentId, formulas, history = [], now = Date.now(), limits = LIMITS,
}) {
  const rejected = [];
  const accepted = [];

  if (!documentId) {
    return freeze({ ok: false, accepted: freeze([]), rejected: freeze([{ reason: REJECTION.MISSING_DOCUMENT_ID }]),
      rateLimited: false });
  }

  // TextEncoder 而不是 Buffer:同樣是 UTF-8 的位元組數,但瀏覽器與 Worker
  // 都有它,而 Buffer 只有 Node(以及開了 nodejs_compat 的 Worker)才有。
  const payloadBytes = new TextEncoder().encode(JSON.stringify(formulas ?? [])).length;
  if (payloadBytes > limits.maxPayloadBytes) {
    return freeze({ ok: false, accepted: freeze([]), rateLimited: false,
      rejected: freeze([{ reason: REJECTION.PAYLOAD_TOO_LARGE, bytes: payloadBytes, limit: limits.maxPayloadBytes }]) });
  }

  const recent = history.filter((h) => now - h.at < limits.windowMs && h.submitterId === who);
  if (recent.length >= limits.maxSubmissionsPerWindow) {
    return freeze({ ok: false, accepted: freeze([]), rateLimited: true,
      rejected: freeze([{ reason: REJECTION.RATE_LIMIT_EXCEEDED, inWindow: recent.length, limit: limits.maxSubmissionsPerWindow }]),
      retryAfterMs: limits.windowMs - (now - recent[0].at) });
  }

  const list = Array.isArray(formulas) ? formulas : [];
  if (list.length > limits.maxFormulasPerSubmission) {
    return freeze({ ok: false, accepted: freeze([]), rateLimited: false,
      rejected: freeze([{ reason: REJECTION.TOO_MANY_FORMULAS, count: list.length, limit: limits.maxFormulasPerSubmission }]) });
  }

  for (const f of list) {
    const expr = typeof f?.expression === "string" ? f.expression : "";
    if (!expr.trim()) { rejected.push({ expression: expr, reason: REJECTION.EMPTY_EXPRESSION }); continue; }
    if (expr.length > limits.maxExpressionChars) {
      rejected.push({ expression: `${expr.slice(0, 60)}…`, reason: REJECTION.EXPRESSION_TOO_LONG,
        length: expr.length, limit: limits.maxExpressionChars });
      continue;
    }
    if (hasControlChars(expr)) {
      rejected.push({ expression: `${expr.slice(0, 60)}…`, reason: REJECTION.CONTROL_CHARACTERS });
      continue;
    }
    const repeats = history.filter((h) => h.submitterId === who && h.expression === expr
      && now - h.at < limits.windowMs).length;
    if (repeats >= limits.maxRepeatsOfSameFormula) {
      rejected.push({ expression: expr, reason: REJECTION.REPEATED_SUBMISSION, repeats, limit: limits.maxRepeatsOfSameFormula });
      continue;
    }
    accepted.push(f);
  }

  return freeze({
    ok: accepted.length > 0,
    accepted: freeze(accepted),
    rejected: freeze(rejected),
    rateLimited: false,
    payloadBytes,
  });
}

/** 一筆審計紀錄。記得夠回溯,不記足以還原使用者的東西。 */
export function auditRecord({ submitterId: who, documentId, accepted, rejected, outcome, at = new Date().toISOString() }) {
  return freeze({
    kind: "SUBMISSION_AUDIT",
    at,
    submitterId: who,
    documentId,
    acceptedCount: accepted?.length ?? 0,
    rejectedReasons: freeze((rejected ?? []).map((r) => r.reason)),
    outcome: outcome ?? null,
    // 說出口:這裡沒有原文,也沒有個人資料。
    containsUserContent: false,
  });
}
