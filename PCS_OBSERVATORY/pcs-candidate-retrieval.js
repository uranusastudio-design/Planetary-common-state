/**
 * pcs-candidate-retrieval.js — PHASE 12.3D · TASK 2 + TASK 3
 *
 * 12.3C 的分類器用名稱相似度當閘門,結果兩種錯誤同時發生:
 *
 *   漏掉:熱力學第一定律 ↔ "First law for a closed system, work-on-system
 *         convention" —— 去掉 law/equation 這類通用字之後,名稱交集是 0,
 *         可是兩式的符號完全相同,只差一個正負號。
 *   選錯:Yang–Mills 場強被配到 Lagrangian,而語料庫裡其實有 curvature。
 *         `F_μν = ∂_μ A_ν − ∂_ν A_μ + [A_μ, A_ν]` 與 `F = dA + A ∧ A` 左邊
 *         都是 F,Lagrangian 左邊是 L。
 *
 * 兩個錯誤同一個成因:用單一訊號決定候選。所以這裡改成多訊號,而且把
 * **召回**與**裁定**徹底分開:
 *
 *   召回寬 —— 寧可多給人看幾個候選,也不要漏掉需要人判的那一個;
 *   裁定嚴 —— 門檻完全沒有動,仍然是 `compare()` 那六種判定。
 *
 * 召回到不等於等價。這句話寫在每一個候選物件上,不是寫在文件裡。
 */
import { compare, normaliseNotation, COMPARISON } from "./pcs-formula-normalization.js?v=knowledge-panel-v49-c4db0690";
import { conditionsOf, conditionsDiffer } from "./pcs-formula-conditions.js?v=knowledge-panel-v49-c4db0690";
import { representationsOf, sharedRepresentation } from "./pcs-notation-representations.js?v=knowledge-panel-v49-c4db0690";

const freeze = Object.freeze;

export const SIGNAL = freeze({
  LEFT_HAND_SYMBOL: "LEFT_HAND_SYMBOL",
  SYMBOL_OVERLAP: "SYMBOL_OVERLAP",
  OPERATOR_STRUCTURE: "OPERATOR_STRUCTURE",
  DOMAIN_OVERLAP: "DOMAIN_OVERLAP",
  NAME_OVERLAP: "NAME_OVERLAP",
  SHARED_REPRESENTATION: "SHARED_REPRESENTATION",
});

const STOP = new Set(["law","laws","equation","equations","theorem","relation","rule","form",
  "general","first","second","third","of","for","the","a","an","and","in","closed","system"]);

const words = (s) => new Set((String(s || "").toLowerCase().match(/[a-zà-ÿ]+/g) || []).filter((w) => !STOP.has(w)));
const symbols = (s) => new Set(normaliseNotation(s).match(/[a-zα-ω∂∇ℏ]/g) || []);
const operators = (s) => (normaliseNotation(s).match(/[+\-*/^=<>∫∮∧]/g) || []).sort().join("");
const jaccard = (a, b) => { const i = [...a].filter((x) => b.has(x)).length; const u = new Set([...a, ...b]).size; return u ? i / u : 0; };

/** 等號左邊的主符號。`F_μν = …` → `f`;`L = …` → `l`。 */
export function leftHandSymbol(expression) {
  const n = normaliseNotation(expression);
  const lhs = n.split("=")[0] ?? "";
  const m = lhs.match(/[a-zα-ω∂∇ℏ]/);
  return m ? m[0] : null;
}

const domainWords = (d) => words(Array.isArray(d) ? d.join(" ") : d);

/** 多訊號評分。沒有任何一個訊號可以單獨決定候選。 */
export function score(observatoryForm, canonicalRecord, observatoryEntry) {
  const theirs = canonicalRecord.expression ?? "";
  const signals = {};

  /*
   * 第六個訊號:兩邊有沒有任何一組寫法對得上。
   *
   * PCS-TEST-001 的高斯/法拉第三條掉在這裡。bundle 用 `div`/`curl` 字詞,
   * 論文用 LaTeX,normaliseNotation 把 LaTeX 轉成 `∇`,於是符號交集是 0、
   * 左邊主符號一個 `∇` 一個 `d`,分數永遠到不了門檻 —— 儘管那三條就在
   * bundle 裡。兩邊都正規化了,只是正規化到不同的表示法。
   *
   * 對上寫法給滿分,是因為那幾乎確定是同一條式子的兩種寫法;但它仍然只是
   * **召回**,底下的 compare() 一樣拿原始字串跑,判定一個字都沒有被改。
   */
  const shared = sharedRepresentation(observatoryForm, theirs);
  signals[SIGNAL.SHARED_REPRESENTATION] = shared.matched ? 1 : 0;
  const lhsA = leftHandSymbol(observatoryForm), lhsB = leftHandSymbol(theirs);
  signals[SIGNAL.LEFT_HAND_SYMBOL] = lhsA && lhsB && lhsA === lhsB ? 1 : 0;
  signals[SIGNAL.SYMBOL_OVERLAP] = jaccard(symbols(observatoryForm), symbols(theirs));
  signals[SIGNAL.OPERATOR_STRUCTURE] = operators(observatoryForm) === operators(theirs) ? 1 : 0;
  signals[SIGNAL.DOMAIN_OVERLAP] = jaccard(domainWords(observatoryEntry?.domain), domainWords(canonicalRecord.domain));
  signals[SIGNAL.NAME_OVERLAP] = jaccard(words(observatoryEntry?.canonicalName), words(canonicalRecord.canonical_name));
  const total = signals[SIGNAL.SHARED_REPRESENTATION] * 2.0
    + signals[SIGNAL.LEFT_HAND_SYMBOL] * 1.5
    + signals[SIGNAL.SYMBOL_OVERLAP] * 2.0
    + signals[SIGNAL.OPERATOR_STRUCTURE] * 0.5
    + signals[SIGNAL.DOMAIN_OVERLAP] * 0.5
    + signals[SIGNAL.NAME_OVERLAP] * 1.0;
  return freeze({ total, signals: freeze(signals), sharedRepresentation: shared });
}

export const RECALL_THRESHOLD = 0.8;

/**
 * 召回候選,並把每一個候選的證據一起帶出來。
 *
 * 候選物件保留:原始兩式、canonical id、比對判定與理由、兩邊的條件紀錄、
 * 條件是否不同、以及「為什麼判不出來」。被召回的候選**一律**帶著
 * `recallIsNotEquivalence: true`,因為這是最容易在下游被讀錯的一句話。
 */
export function retrieveCandidates(entry, canonicalRecords, { limit = 5 } = {}) {
  const scored = [];
  for (const c of canonicalRecords) {
    if (!c.expression) continue;
    let best = null;
    for (const mine of entry.canonicalForms) {
      const s = score(mine, c, entry);
      if (!best || s.total > best.s.total) best = { mine, s };
    }
    if (!best || best.s.total < RECALL_THRESHOLD) continue;
    const verdict = compare(best.mine, c.expression);
    const mineConditions = conditionsOf(entry);
    const theirConditions = canonicalConditions(c);
    scored.push(freeze({
      kind: "FORMULA_CANDIDATE",
      observatoryId: entry.id,
      canonicalId: c.id,
      canonicalName: c.canonical_name,
      observatoryExpression: best.mine,
      canonicalExpression: c.expression,
      recallScore: +best.s.total.toFixed(3),
      signals: best.s.signals,
      comparison: freeze({
        verdict: verdict.verdict,
        condition: verdict.condition ?? null,
        evidence: verdict.evidence,
        doesNotSay: verdict.doesNotSay,
      }),
      observatoryConditions: mineConditions,
      canonicalConditions: theirConditions,
      conditionsComparison: compareConditions(mineConditions, theirConditions),
      undecidedBecause: verdict.verdict === COMPARISON.UNDECIDABLE
        ? verdict.evidence.filter((e) => /沒有|未/.test(e))
        : freeze([]),
      // 最容易被讀錯的一句,寫在物件上。
      recallIsNotEquivalence: true,
      mayAutoMerge: false,
      grantsFigureAuthorization: false,
    }));
  }
  return freeze(scored.sort((a, b) => b.recallScore - a.recallScore).slice(0, limit));
}

/** canonical 那側的條件,原樣帶出,不改寫、不補。 */
function canonicalConditions(record) {
  const list = Array.isArray(record.conditions) ? record.conditions : [];
  return freeze({
    kind: "CANONICAL_CONDITIONS",
    declared: list.length > 0,
    statements: freeze(list.map((c) => freeze({
      text: c.statement ?? null, status: c.status ?? null, origin: c.origin ?? null,
    }))),
  });
}

/** 兩側條件能不能比,以及比了之後如何。 */
function compareConditions(mine, theirs) {
  if (!theirs.declared) {
    return freeze({ comparable: false, why: "canonical 那側沒有宣告條件" });
  }
  const mineDeclared = mine.unknownFields.length < 5;
  if (!mineDeclared) {
    return freeze({ comparable: false, why: "Observatory 那側五個條件欄位全部 UNKNOWN —— 沒有欄位就無法比較,而不是相同" });
  }
  return freeze({
    comparable: true,
    why: "兩側都有已宣告的條件,但欄位結構不同,仍需人工對照",
    observatoryUnknownFields: mine.unknownFields,
    canonicalStatementCount: theirs.statements.length,
  });
}

export { conditionsDiffer };
