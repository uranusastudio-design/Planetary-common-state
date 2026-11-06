#!/usr/bin/env node
/**
 * pcs-corpus-form-audit.mjs — 52 條裡,哪些條目把不同的陳述收成了同一條
 *
 * PCS-TEST-001 抓到 `NEWTON_SECOND_LAW` 同時收錄一般式與質量固定形式,而
 * `matchRegistry` 把兩者都回報成「Registry 已有、逐字相同」。那一個實例已經修好。
 *
 * 這支腳本問的是下一個問題:**同樣的形狀在其他 51 條裡還有幾個。**
 * 修好一個實例不等於修好那個問題。
 *
 * 為什麼不能自動判:`compare()` 對「看不懂的排版」與「可能是不同的陳述」
 * 回的是**同一個答案** —— `UNDECIDABLE`。那是它的能力邊界,不是結論。
 * 所以這支腳本不下判定,它做分流:把幾乎確定只是排版的挑掉,剩下的交給人。
 *
 * 分流用的放寬規則**只活在這支腳本裡**,刻意不放進 `pcs-notation-representations.js`。
 * 理由很直接:放寬正規化會讓「只是排版」那一桶變大,而每一筆被放進那一桶的
 * 真實物理差異,就從此不會有人再看它一眼。稽核可以寬,產品不行。
 *
 *   node pcs-corpus-form-audit.mjs            逐條列出
 *   node pcs-corpus-form-audit.mjs --json     輸出證據檔
 */

import { REFERENCE_CORPUS } from "./pcs-reference-corpus.js";
import { compare, COMPARISON } from "./pcs-formula-normalization.js";
import { sharedRepresentation } from "./pcs-notation-representations.js";
import { formsInterchangeable } from "./pcs-formula-conditions.js";

/** 無條件相同:這些形式對沒有問題。 */
const UNCONDITIONAL = new Set([
  COMPARISON.STRING_IDENTICAL,
  COMPARISON.SYNTACTIC_STRUCTURE_MATCH,
  COMPARISON.MATHEMATICALLY_EQUIVALENT,
]);

/**
 * 稽核專用的字形放寬。
 *
 * 只處理**同一個字元的不同寫法**:Unicode 上下標、乘號、希臘字母拼寫。
 * 不碰結構、不重排、不約分。一筆在這之後還對不上的,兩邊的符號內容就真的不同,
 * 而符號內容不同通常意味著陳述不同。
 */
const SUP = { "²": "^2", "³": "^3", "⁴": "^4", "¹": "^1", "⁰": "^0", "⁻": "-" };
const SUB = { "₀": "_0", "₁": "_1", "₂": "_2", "₃": "_3", "ᵢ": "_i", "ⱼ": "_j" };
/** 數學符號的不同寫法。純字形,不碰結構。 */
const MATHGLYPH = {
  "√": "sqrt", "∫": "int", "∮": "int", "∑": "sum", "Σ": "sum", "∏": "prod",
  "∝": "propto", "≥": ">=", "≤": "<=", "≠": "!=", "≈": "~=", "·": "*", "×": "*",
  "½": "0.5", "¼": "0.25", "′": "'", "ℝ": "R", "ℂ": "C", "ℤ": "Z",
};

const GREEK = {
  α: "alpha", β: "beta", γ: "gamma", δ: "delta", ε: "epsilon", ζ: "zeta", η: "eta",
  θ: "theta", κ: "kappa", λ: "lambda", μ: "mu", ν: "nu", π: "pi", ρ: "rho",
  σ: "sigma", τ: "tau", φ: "phi", χ: "chi", ψ: "psi", ω: "omega",
  Γ: "Gamma", Δ: "Delta", Λ: "Lambda", Σ: "Sigma", Φ: "Phi", Ω: "Omega",
  ℏ: "hbar", ħ: "hbar", "∂": "d", "∇": "nabla", "□": "box", "∞": "inf",
};

function glyphFold(text) {
  // 先拆出組合附加符號(q̇ 的那一點、Ĥ 的那個帽子)再丟掉它們 ——
  // 那些是排版記號,不是另一個符號。
  let out = String(text).normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  for (const [from, to] of Object.entries({ ...SUP, ...SUB, ...GREEK, ...MATHGLYPH })) {
    out = out.split(from).join(to);
  }
  out = out
    .replace(/\\(mathbf|vec|left|right|dot|hat|bar|,|;|!)\s*/g, "")
    .replace(/\\([a-zA-Z]+)/g, "$1")
    .replace(/[{}()\[\]|]/g, "")
    .replace(/[\s_'.]+/g, "")
    .toLowerCase();

  /*
   * LaTeX 的字詞寫法要摺到跟 Unicode 同一個地方。
   *
   * `\partial` 經過上面那一步變成 `partial`,而 `∂` 已經被 GREEK 換成 `d` ——
   * 同一個算子落在兩個字串上。這一遍把字詞拉回來。順序有意義:
   * `nabla*` 必須在單獨的 `nabla` 之前,否則散度會被拆散。
   */
  for (const [from, to] of [
    ["nabla*", "div"], ["nabla×", "curl"], ["curl", "curl"],
    ["partial", "d"], ["cdot", "*"], ["times", "*"], ["propto", "propto"],
  ]) {
    out = out.split(from).join(to);
  }
  return out;
}

const pairsOf = (entry) => {
  const out = [];
  for (let i = 0; i < entry.canonicalForms.length; i += 1) {
    for (let j = i + 1; j < entry.canonicalForms.length; j += 1) {
      out.push([entry.canonicalForms[i], entry.canonicalForms[j]]);
    }
  }
  return out;
};

export function auditCorpusForms(corpus = REFERENCE_CORPUS) {
  const rows = [];
  for (const entry of corpus) {
    for (const [a, b] of pairsOf(entry)) {
      const verdict = compare(a, b).verdict;
      if (UNCONDITIONAL.has(verdict)) continue;

      const declared = formsInterchangeable(entry.id);
      let bucket;
      if (verdict === COMPARISON.EQUIVALENT_UNDER_CONDITION) {
        bucket = "DECLARED_CONDITIONAL";
      } else if (sharedRepresentation(a, b).matched) {
        bucket = "SPELLING_PRODUCT_LAYER";
      } else if (glyphFold(a) === glyphFold(b)) {
        bucket = "SPELLING_AUDIT_ONLY";
      } else {
        bucket = "NEEDS_HUMAN_REVIEW";
      }

      rows.push({
        entryId: entry.id,
        canonicalName: entry.canonicalName,
        a, b, verdict, bucket,
        formConditionsDeclared: declared.declared,
        foldedA: glyphFold(a),
        foldedB: glyphFold(b),
      });
    }
  }
  return rows;
}

const BUCKET_MEANING = Object.freeze({
  DECLARED_CONDITIONAL: "已經有人手寫過條件式等價宣告 —— 這一類是已知且已處理的",
  SPELLING_PRODUCT_LAYER: "產品的表示法層就認得出是同一條,召回不會漏",
  SPELLING_AUDIT_ONLY: "只有字形差異(上下標、乘號、希臘字母拼法),但產品的表示法層目前認不出來",
  NEEDS_HUMAN_REVIEW: "字形放寬之後兩邊符號內容仍然不同 —— 很可能是兩個不同的陳述,需要人判",
});

function main() {
  const rows = auditCorpusForms();
  const byBucket = {};
  for (const r of rows) (byBucket[r.bucket] ??= []).push(r);

  if (process.argv.includes("--json")) {
    console.log(JSON.stringify({
      kind: "PCS_CORPUS_FORM_AUDIT",
      ranAt: new Date().toISOString(),
      corpusEntries: REFERENCE_CORPUS.length,
      pairsExamined: REFERENCE_CORPUS.reduce((n, e) => n + pairsOf(e).length, 0),
      bucketMeaning: BUCKET_MEANING,
      counts: Object.fromEntries(Object.entries(byBucket).map(([k, v]) => [k, v.length])),
      rows,
    }, null, 2));
    return;
  }

  console.log(`52 條,共 ${REFERENCE_CORPUS.reduce((n, e) => n + pairsOf(e).length, 0)} 組形式對`);
  console.log(`其中「非無條件相同」${rows.length} 組:\n`);
  for (const [bucket, list] of Object.entries(byBucket)) {
    console.log(`  ${bucket.padEnd(24)} ${String(list.length).padStart(3)}  ${BUCKET_MEANING[bucket]}`);
  }

  const human = byBucket.NEEDS_HUMAN_REVIEW ?? [];
  const entries = [...new Set(human.map((r) => r.entryId))];
  console.log(`\n需要人判的 ${human.length} 組,分布在 ${entries.length} 個條目:\n`);
  for (const id of entries) {
    const rs = human.filter((r) => r.entryId === id);
    console.log(`  ${id}  (${rs[0].canonicalName})`);
    for (const r of rs) console.log(`      ${JSON.stringify(r.a)}\n      ${JSON.stringify(r.b)}`);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) main();
