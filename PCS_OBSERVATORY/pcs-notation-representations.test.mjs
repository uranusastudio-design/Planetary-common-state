/**
 * 多重表示法:召回變寬,判定不動。
 *
 * PCS-TEST-001 的三條向量微積分式子一個候選都沒召回,儘管它們就在 bundle 裡
 * (PHY-F-00006/7/8)。原因不是沒有正規化 —— 召回一直都有呼叫
 * normaliseNotation —— 而是兩邊正規化**到不同的表示法**:bundle 寫
 * `div`/`curl` 字詞,論文寫 LaTeX,正規化把 LaTeX 轉成 `∇`。
 *
 * 這組測試釘三件事:三條召回得到正確的 canonical 紀錄;判定一個字都沒變;
 * 以及 div 與 curl 不得因為放寬而混在一起。
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import {
  REPRESENTATION, representationsOf, asciiOperators, searchPhrase, sharedRepresentation,
} from "./pcs-notation-representations.js";
import { retrieveCandidates, SIGNAL, score } from "./pcs-candidate-retrieval.js";
import { compare, COMPARISON, normaliseNotation } from "./pcs-formula-normalization.js";
import { searchForFormula, SEARCH_RESULT, EVIDENCE_LEVEL } from "./pcs-academic-search.mjs";

const RECORDS = JSON.parse(readFileSync("data/canonical-formulas/formulas-0001.json", "utf8")).records;

const GAUSS_E = "\\nabla \\cdot \\mathbf{E} = \\rho / \\epsilon_0";
const GAUSS_B = "\\nabla \\cdot \\mathbf{B} = 0";
const FARADAY = "\\nabla \\times \\mathbf{E} = - \\partial \\mathbf{B} / \\partial t";

const entryFor = (expression) => ({ id: "paper-extract", canonicalName: "", domain: "", canonicalForms: [expression] });
const topCandidate = (expression) => retrieveCandidates(entryFor(expression), RECORDS, { limit: 3 })[0] ?? null;

// ---------------------------------------------------------------------------
// 這一次的缺陷
// ---------------------------------------------------------------------------

test("三條向量微積分式子都召回到正確的 canonical 紀錄", () => {
  for (const [expression, expected] of [[GAUSS_E, "PHY-F-00006"], [GAUSS_B, "PHY-F-00007"], [FARADAY, "PHY-F-00008"]]) {
    const top = topCandidate(expression);
    assert.ok(top, `${expression} 應該召回到候選`);
    assert.equal(top.canonicalId, expected);
  }
});

test("召回靠的是寫法對上,而且那個訊號看得見", () => {
  const record = RECORDS.find((r) => r.id === "PHY-F-00007");
  const s = score(GAUSS_B, record, entryFor(GAUSS_B));
  assert.equal(s.signals[SIGNAL.SHARED_REPRESENTATION], 1);
  assert.equal(s.sharedRepresentation.matched, true);
  assert.equal(s.sharedRepresentation.via.mine, REPRESENTATION.ASCII_OPERATORS);
  // 每一個召回結果都帶著這句話。
  assert.equal(s.sharedRepresentation.recallIsNotEquivalence, true);
});

test("div 與 curl 不得因為放寬而混在一起", () => {
  assert.equal(sharedRepresentation("\\nabla \\times \\mathbf{E} = 0", "div E = 0").matched, false);
  assert.equal(sharedRepresentation(GAUSS_B, "curl B = 0").matched, false);
  /*
   * 這一條原本斷言的是相反的事。
   *
   * 第一版的 normaliseNotation 把 `\cdot` 與 `\times` 都映成 `*`,所以
   * 法拉第的旋度被寫成散度;表示法層因此改從原始字串認算子,而這條測試
   * 把「比對器分不出來」釘成已知限制。
   *
   * 比對器現在分得出來了:`\cdot`/`·` 映到 `·`,`\times` 映到 `×`。所以
   * 這裡改釘正確的行為。表示法層那一段**保留** —— 它現在是第二道防線,
   * 不是唯一那道,而兩道都在比一道安全。
   */
  assert.notEqual(normaliseNotation("\\nabla \\times \\mathbf{E}"), normaliseNotation("\\nabla \\cdot \\mathbf{E}"),
    "比對器必須分得出旋度與散度");
  assert.equal(normaliseNotation("\\nabla \\cdot \\mathbf{u} = 0"), normaliseNotation("∇ · u = 0"),
    "同一個算子的 LaTeX 與 Unicode 寫法必須正規化成同一個表示");
  assert.match(asciiOperators(FARADAY), /^curl /);
  assert.match(asciiOperators(GAUSS_B), /^div /);
});

// ---------------------------------------------------------------------------
// 判定沒有被動到
// ---------------------------------------------------------------------------

test("召回變寬之後,判定仍然是 UNDECIDABLE", () => {
  for (const [expression, id] of [[GAUSS_E, "PHY-F-00006"], [GAUSS_B, "PHY-F-00007"], [FARADAY, "PHY-F-00008"]]) {
    const top = topCandidate(expression);
    assert.equal(top.canonicalId, id);
    assert.equal(top.comparison.verdict, COMPARISON.UNDECIDABLE,
      "召回到不等於等價;放寬召回不得讓任何一對變成等價");
  }
});

test("compare() 仍然拿原始字串跑,沒有改用任何改寫過的寫法", () => {
  const record = RECORDS.find((r) => r.id === "PHY-F-00007");
  // 寫法對得上,但 compare 看原始兩串,所以仍然判不出來。
  assert.equal(sharedRepresentation(GAUSS_B, record.expression).matched, true);
  assert.equal(compare(GAUSS_B, record.expression).verdict, COMPARISON.UNDECIDABLE);
});

test("原始式子一個字都沒有被改", () => {
  const reps = representationsOf(GAUSS_E);
  assert.equal(reps[0].kind, REPRESENTATION.ORIGINAL);
  assert.equal(reps[0].form, GAUSS_E);
});

// ---------------------------------------------------------------------------
// 搜尋
// ---------------------------------------------------------------------------

test("查詢字串是可讀片語,不是 LaTeX", () => {
  const phrase = searchPhrase(GAUSS_B);
  assert.match(phrase, /divergence of/);
  assert.ok(!phrase.includes("\\nabla"), "LaTeX 控制序列不該出現在查詢裡");
  assert.match(searchPhrase(FARADAY), /curl of/);
});

test("有 context 時查詢用描述,沒有才退回用式子", async () => {
  // 實測出來的:OpenAlex 搜標題與摘要,式子字串在那裡是雜訊。
  let seen = null;
  const adapter = async (q) => { seen = q; return { ok: true, works: [{ title: "A paper", doi: "10.0/x", year: 2026, venue: null, openAlexId: null }] }; };

  const withContext = await searchForFormula({ expression: GAUSS_B, context: "Gauss law for magnetism", adapter });
  assert.equal(seen, "Gauss law for magnetism");
  assert.equal(withContext.queryBasis, "CONTEXT_DESCRIPTION");
  assert.ok(!seen.includes("nabla"), "式子不該出現在查詢裡");

  const withoutContext = await searchForFormula({ expression: GAUSS_B, adapter });
  assert.equal(withoutContext.queryBasis, "EXPRESSION_PHRASE");
  assert.match(seen, /divergence of/);
});

test("換了查詢字串不會把書目升級成公式確認", async () => {
  const adapter = async () => ({ ok: true, works: [{ title: "A paper", doi: "10.0/x", year: 2026, venue: null, openAlexId: null }] });
  const r = await searchForFormula({ expression: GAUSS_B, context: "Gauss law for magnetism", adapter });
  assert.equal(r.result, SEARCH_RESULT.BIBLIOGRAPHIC_ONLY);
  assert.equal(r.evidenceLevel, EVIDENCE_LEVEL.BIBLIOGRAPHIC_ONLY);
  assert.equal(r.confirmsFormulaInSource, false);
  assert.match(r.caveat, /不足以確認/);
  // 原始式子與查詢片語都留著,看得出查詢是怎麼來的。
  assert.equal(r.expression, GAUSS_B);
  assert.match(r.queryPhrase, /divergence of/);
  assert.equal(r.representations[0].form, GAUSS_B);
});

test("搜不到仍然是搜不到,不得假裝已驗證", async () => {
  const empty = await searchForFormula({ expression: GAUSS_B, adapter: async () => ({ ok: true, works: [] }) });
  assert.equal(empty.result, SEARCH_RESULT.NO_RESULT);
  assert.equal(empty.evidenceLevel, EVIDENCE_LEVEL.NONE);
  assert.equal(empty.confirmsFormulaInSource, false);

  const failed = await searchForFormula({ expression: GAUSS_B, adapter: async () => ({ ok: false, reason: "TIMEOUT" }) });
  assert.equal(failed.result, SEARCH_RESULT.SEARCH_FAILED);
  assert.equal(failed.evidenceLevel, EVIDENCE_LEVEL.NONE);
  assert.equal(failed.confirmsFormulaInSource, false);
});

// ---------------------------------------------------------------------------
// 沒有被波及的部分
// ---------------------------------------------------------------------------

test("純文字式子的召回沒有被改變", () => {
  const top = topCandidate("dU = Q - W");
  assert.ok(top);
  assert.equal(top.canonicalId, "CF-THERMO-FIRST-LAW-CLOSED");
  assert.equal(top.comparison.verdict, COMPARISON.UNDECIDABLE);
});

test("表示法去重,而且空輸入回空", () => {
  assert.deepEqual(representationsOf(""), []);
  assert.deepEqual(representationsOf(null), []);
  // F = m a 的三種寫法會塌成兩種(ASCII 與正規化相同)。
  const forms = representationsOf("F = m a").map((r) => r.form);
  assert.equal(new Set(forms.map((f) => f.replace(/[\s_]+/g, "").toLowerCase())).size, forms.length);
});
