/**
 * pcs-entry-adjudication.js — PHASE 12.3B · 條目層級身分裁定
 *
 * 一條公式可以有多種表示形式;一個條目可以包含多種物理條件;
 * 但 PCS 不能因為找到一個相同式子,就宣稱整個條目已經等價。
 *
 * 比對器回答的是「這兩個**式子**是什麼關係」。這個模組回答另一個問題:
 * 「這兩個**條目**能不能當成同一筆資料」。兩者不是同一件事,而把它們混為
 * 一談正是資料會悄悄失去條件的地方。
 *
 * 資料裡已經有現成的例子:Observatory 的 `NEWTON_SECOND_LAW` 同時收錄
 * `F = dp/dt` 與 `F = ma`。它對上 canonical 的 `F = dp/dt` 時,一個式子對
 * 是 STRING_IDENTICAL,另一個是 EQUIVALENT_UNDER_CONDITION(質量固定)。
 *
 *   取最強 → 條件被靜默丟掉
 *   取最弱 → 等於說「牛頓第二定律只在條件下與它自己相同」
 *   多數決 → 讓寫法的數量決定物理
 *
 * 三種都是錯的,所以三種都被擋掉:這裡沒有任何排序、取大、取小或計票。
 * 不一致就是 MIXED_REVIEW_REQUIRED,而所有式子對證據原樣保留。
 *
 * 這四個狀態是**接入審查狀態**,不是科學驗證資格。它們不得被寫進
 * canonical 的 verification_status,也不授予任何產圖授權。
 */
import { COMPARISON } from "./pcs-formula-normalization.js?v=knowledge-panel-v47-7e40eccf";

const freeze = Object.freeze;

export const ENTRY_REVIEW = freeze({
  CONSISTENT_MATCH_CANDIDATE: "CONSISTENT_MATCH_CANDIDATE",
  MIXED_REVIEW_REQUIRED: "MIXED_REVIEW_REQUIRED",
  PARTIAL_REVIEW_REQUIRED: "PARTIAL_REVIEW_REQUIRED",
  UNRESOLVED: "UNRESOLVED",
});

export const ENTRY_REVIEW_MEANING = freeze({
  CONSISTENT_MATCH_CANDIDATE: freeze({
    says: "所有式子對都給出一致且充分的身分證據",
    doesNotSay: "仍不得自動合併 —— 要走既有 Registry 的審查",
  }),
  MIXED_REVIEW_REQUIRED: freeze({
    says: "同一條目內出現不同的等價條件或適用範圍",
    doesNotSay: "不代表其中一個判定錯了;兩者都是真的,所以需要人裁定",
  }),
  PARTIAL_REVIEW_REQUIRED: freeze({
    says: "只有部分式子對應,其餘無法判定",
    doesNotSay: "未判定的部分不代表不等價,只代表比對器判不出來",
  }),
  UNRESOLVED: freeze({
    says: "沒有足夠的對應證據",
    doesNotSay: "不代表兩個條目不同 —— 這是證據的狀態,不是結論",
  }),
});

/** 這四個狀態一律不得自動合併。沒有例外,所以不用查表。 */
export function mayAutoMerge() { return false; }

/**
 * 充分的身分證據:只有「完全相同」與「無條件的具名重寫」算數。
 *
 * 條件式等價不算 —— 它成立與否取決於條件,而條件是物理。
 */
const SUFFICIENT = freeze([COMPARISON.STRING_IDENTICAL, COMPARISON.MATHEMATICALLY_EQUIVALENT]);
const CONDITIONAL = COMPARISON.EQUIVALENT_UNDER_CONDITION;

/**
 * 裁定一個條目對。
 *
 * `formPairs` 是該條目對底下**全部**的式子對比對結果,原樣帶入、原樣保留。
 * 回傳物件裡的 `evidence` 是輸入的同一份清單,不做篩選、不做排序 —— 任何
 * 排序都會讓「第一個」看起來像「最重要的」。
 */
export function adjudicateEntryPair({ observatoryId, canonicalId, formPairs }) {
  if (!Array.isArray(formPairs) || formPairs.length === 0) {
    throw new TypeError("條目裁定需要式子對證據;沒有證據不是 UNRESOLVED,是呼叫錯誤");
  }

  const verdicts = formPairs.map((p) => p.verdict);
  const sufficient = verdicts.filter((v) => SUFFICIENT.includes(v));
  const conditional = verdicts.filter((v) => v === CONDITIONAL);
  const undecidable = verdicts.filter((v) => v === COMPARISON.UNDECIDABLE);
  const syntactic = verdicts.filter((v) => v === COMPARISON.SYNTACTIC_STRUCTURE_MATCH);
  const semantic = verdicts.filter((v) => v === COMPARISON.PHYSICAL_SEMANTICS_MATCH);

  // 條件集合:不同的條件就是不同的適用範圍,即使判定種類相同。
  const conditions = [...new Set(formPairs.filter((p) => p.condition).map((p) => p.condition))];

  let review;
  let because;
  if (sufficient.length > 0 && conditional.length > 0) {
    review = ENTRY_REVIEW.MIXED_REVIEW_REQUIRED;
    because = "同一條目對裡,有的式子是無條件相同,有的只在條件下相同 —— 兩者都成立,所以條目身分要人裁定";
  } else if (conditions.length > 1) {
    review = ENTRY_REVIEW.MIXED_REVIEW_REQUIRED;
    because = `同一條目對出現 ${conditions.length} 種不同的條件:${conditions.join(" · ")}`;
  } else if (sufficient.length === verdicts.length) {
    review = ENTRY_REVIEW.CONSISTENT_MATCH_CANDIDATE;
    because = "全部式子對都是完全相同或無條件等價";
  } else if (sufficient.length + conditional.length + syntactic.length + semantic.length === 0) {
    review = ENTRY_REVIEW.UNRESOLVED;
    because = "沒有任何式子對給出對應證據";
  } else if (undecidable.length > 0) {
    review = ENTRY_REVIEW.PARTIAL_REVIEW_REQUIRED;
    because = `${verdicts.length - undecidable.length} 個式子對有對應,${undecidable.length} 個無法判定`;
  } else if (conditional.length > 0) {
    review = ENTRY_REVIEW.PARTIAL_REVIEW_REQUIRED;
    because = "對應只在條件下成立,條目身分不因此確立";
  } else {
    // 只剩語法相同或語意相同 —— 兩者都不是身分證據。
    review = ENTRY_REVIEW.PARTIAL_REVIEW_REQUIRED;
    because = "只有形狀或物理量相符,沒有任何一式構成身分證據";
  }

  return freeze({
    kind: "ENTRY_ADJUDICATION",
    observatoryId,
    canonicalId,
    review,
    because,
    says: ENTRY_REVIEW_MEANING[review].says,
    doesNotSay: ENTRY_REVIEW_MEANING[review].doesNotSay,
    conditions: freeze([...conditions]),
    // 原樣保留,未排序、未篩選。
    evidence: freeze(formPairs.map((p) => freeze({ ...p }))),
    counts: freeze({
      total: verdicts.length,
      sufficient: sufficient.length,
      conditional: conditional.length,
      syntactic: syntactic.length,
      semantic: semantic.length,
      undecidable: undecidable.length,
    }),
    mayAutoMerge: false,
    // 說在記錄裡,免得下游把它讀成驗證。
    isScientificVerification: false,
    grantsFigureAuthorization: false,
  });
}
