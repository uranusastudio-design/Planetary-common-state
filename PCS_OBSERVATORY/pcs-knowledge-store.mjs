/**
 * pcs-knowledge-store.mjs — AUTOMATIC KNOWLEDGE ACQUISITION V1 · 持久層
 *
 * 新候選要落在「既有 Registry 的待審查區域」。PCS 的 Registry 在私有語料庫,
 * 由人收錄、經允許清單匯出、版本化發布;**論文分析不能直接寫進那裡**,否則
 * 自動流程會變成 canonical 的作者。
 *
 * 所以這裡是待審區:一個檔案後端的候選庫,有永久 ID、有來源、有時間、有
 * 比對證據,但**沒有任何一條能自己走進 canonical**。晉升是另一個人的動作。
 *
 * 三條規則決定了這個檔案的形狀:
 *
 *   同一篇論文再分析一次,不得重複新增。靠的是正規化後的式子 + 論文 span id,
 *   不是時間戳,也不是「看起來很像」。
 *
 *   不同論文引用同一條式子,在身分證據足夠時**加一筆來源關聯**而不是新增
 *   候選;證據不足就各自獨立,留給人判。足夠與否由 12.3B 的裁定決定,不是
 *   由字串相等決定。
 *
 *   寫入是原子的。先寫暫存檔再 rename,因為中斷的寫入會留下一個看起來像
 *   資料庫的東西。
 */
import { readFileSync, writeFileSync, renameSync, existsSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { createHash } from "node:crypto";

import { normaliseNotation, compare, COMPARISON } from "./pcs-formula-normalization.js";
import { adjudicateEntryPair, ENTRY_REVIEW } from "./pcs-entry-adjudication.js";

export const DEFAULT_STORE = "data/knowledge-acquisition/pending.json";

export const ADMISSION_RESULT = Object.freeze({
  NEW: "NEW",
  EXISTING_SOURCE_LINKED: "EXISTING_SOURCE_LINKED",
  EXISTING_UNCHANGED: "EXISTING_UNCHANGED",
  HELD_SEPARATE_FOR_REVIEW: "HELD_SEPARATE_FOR_REVIEW",
});

export const REVIEW_STATE = Object.freeze({
  PENDING_HUMAN_REVIEW: "PENDING_HUMAN_REVIEW",
});

const EMPTY = Object.freeze({
  schema: "pcs-knowledge-candidates/1",
  note: "論文分析自動發現的候選。待審查區,不是 canonical。"
      + "這裡沒有任何一條具有科學驗證資格或產圖授權,晉升必須由人執行。",
  nextOrdinal: 1,
  candidates: [],
});

export function loadStore(path = DEFAULT_STORE) {
  if (!existsSync(path)) return structuredClone(EMPTY);
  const raw = JSON.parse(readFileSync(path, "utf8"));
  return { ...structuredClone(EMPTY), ...raw };
}

/** 原子寫入:暫存檔 → rename。中斷不會留下半個資料庫。 */
export function saveStore(store, path = DEFAULT_STORE) {
  mkdirSync(dirname(path), { recursive: true });
  const tmp = `${path}.tmp-${process.pid}`;
  writeFileSync(tmp, `${JSON.stringify(store, null, 2)}\n`);
  renameSync(tmp, path);
  return path;
}

const mintId = (n) => `PCS-CAND-${String(n).padStart(6, "0")}`;
const formKey = (expression) => createHash("sha256").update(normaliseNotation(expression)).digest("hex").slice(0, 16);

/** 這一筆來源是不是已經記過了 —— 同一篇、同一個位置。 */
const sameSource = (a, b) =>
  a.documentId === b.documentId && a.spanId === b.spanId && a.page === b.page;

/**
 * 把一個候選放進待審區,並說明發生了什麼。
 *
 * `identityEvidence` 由呼叫端提供(12.3B 的裁定結果)。沒有提供時一律視為
 * 證據不足 —— 預設不是「相同」。
 */
export function admitCandidate(store, {
  expression, source, conditions = null, comparison = null, searchEvidence = null,
  now = new Date().toISOString(),
}) {
  if (typeof expression !== "string" || !expression.trim()) {
    throw new TypeError("候選需要式子");
  }
  if (!source || !source.documentId) throw new TypeError("候選需要論文來源");

  const key = formKey(expression);
  const existing = store.candidates.find((c) => c.formKey === key);

  if (existing) {
    if (existing.sources.some((s) => sameSource(s, source))) {
      return { result: ADMISSION_RESULT.EXISTING_UNCHANGED, candidate: existing, store };
    }
    // 不同來源、相同正規化式子 —— 仍要身分裁定才建立關聯。
    const pairs = [{ mine: expression, theirs: existing.expression, ...compare(expression, existing.expression) }];
    const verdict = adjudicateEntryPair({
      observatoryId: `paper:${source.documentId}`, canonicalId: existing.id,
      formPairs: pairs.map((p) => ({ mine: p.mine, verdict: p.verdict, condition: p.condition ?? null })),
    });
    if (verdict.review === ENTRY_REVIEW.CONSISTENT_MATCH_CANDIDATE) {
      existing.sources.push({ ...source, linkedAt: now, linkedBecause: verdict.because });
      existing.updatedAt = now;
      return { result: ADMISSION_RESULT.EXISTING_SOURCE_LINKED, candidate: existing, adjudication: verdict, store };
    }
    const held = newCandidate(store, { expression, source, conditions, comparison, searchEvidence, now, key });
    held.heldSeparateBecause = verdict.because;
    held.adjudication = { review: verdict.review, because: verdict.because };
    return { result: ADMISSION_RESULT.HELD_SEPARATE_FOR_REVIEW, candidate: held, adjudication: verdict, store };
  }

  const created = newCandidate(store, { expression, source, conditions, comparison, searchEvidence, now, key });
  return { result: ADMISSION_RESULT.NEW, candidate: created, store };
}

function newCandidate(store, { expression, source, conditions, comparison, searchEvidence, now, key }) {
  const candidate = {
    id: mintId(store.nextOrdinal),
    formKey: key,
    expression,
    normalisedForm: normaliseNotation(expression),
    sources: [{ ...source, extractedAt: now }],
    conditions,
    comparison,
    searchEvidence,
    reviewState: REVIEW_STATE.PENDING_HUMAN_REVIEW,
    createdAt: now,
    updatedAt: now,
    // 說在紀錄上,不是說在文件裡。
    verifiedByHuman: false,
    grantsFigureAuthorization: false,
    isCanonical: false,
  };
  store.nextOrdinal += 1;
  store.candidates.push(candidate);
  return candidate;
}

/** 待審區的統計,直接從實際紀錄數出來。 */
export function storeSummary(store) {
  return Object.freeze({
    candidates: store.candidates.length,
    sources: store.candidates.reduce((n, c) => n + c.sources.length, 0),
    pendingReview: store.candidates.filter((c) => c.reviewState === REVIEW_STATE.PENDING_HUMAN_REVIEW).length,
    verifiedByHuman: store.candidates.filter((c) => c.verifiedByHuman).length,
    figureAuthorized: store.candidates.filter((c) => c.grantsFigureAuthorization).length,
  });
}
