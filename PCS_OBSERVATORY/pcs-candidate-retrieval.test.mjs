/**
 * PHASE 12.3D · TASK 2 + 3 · 召回修好了,裁定門檻沒有動。
 *
 * 兩個回歸案例是 GPT 指定的,而且它們是互補的:一個測漏掉(熱力學第一
 * 定律),一個測選錯(Yang–Mills)。把召回放寬到能抓到前者,很容易同時
 * 把後者弄得更糟 —— 所以兩支測試必須一起綠。
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { retrieveCandidates, score, leftHandSymbol, RECALL_THRESHOLD, SIGNAL }
  from "./pcs-candidate-retrieval.js";
import { REFERENCE_CORPUS } from "./pcs-reference-corpus.js";
import { COMPARISON } from "./pcs-formula-normalization.js";

const bundle = JSON.parse(readFileSync("data/canonical-formulas/formulas-0001.json", "utf8"));
const canon = Array.isArray(bundle) ? bundle : bundle.records;
const entry = (id) => REFERENCE_CORPUS.find((e) => e.id === id);

test("回歸一:熱力學第一定律召回得到正負號約定不同的那一筆", () => {
  const got = retrieveCandidates(entry("FIRST_LAW_THERMODYNAMICS"), canon);
  const ids = got.map((c) => c.canonicalId);
  assert.ok(ids.includes("CF-THERMO-FIRST-LAW-CLOSED"),
    `沒有召回,只拿到 ${ids.join(", ")}`);
  assert.equal(ids[0], "CF-THERMO-FIRST-LAW-CLOSED", "召回了但沒有排在最前面");

  const c = got[0];
  assert.equal(c.canonicalExpression, "dU = δQ + δW");
  assert.equal(c.observatoryExpression, "dU = δQ - δW");
  // 召回到了,但不是等價 —— 正負號的差別沒有被判成排版
  assert.notEqual(c.comparison.verdict, COMPARISON.STRING_IDENTICAL);
  assert.notEqual(c.comparison.verdict, COMPARISON.MATHEMATICALLY_EQUIVALENT);
  assert.equal(c.mayAutoMerge, false);
  // 兩側的約定都被帶出來
  assert.equal(c.canonicalConditions.declared, true);
  assert.ok(c.observatoryConditions.signConventions.declared);
});

test("回歸二:Yang–Mills 召回 curvature,而且不把 Lagrangian 當成同一條", () => {
  const got = retrieveCandidates(entry("YANG_MILLS_FIELD_STRENGTH"), canon, { limit: 8 });
  const ids = got.map((c) => c.canonicalId);
  assert.ok(ids.includes("CF-QFT-YANG-MILLS-CURVATURE"), `沒有召回 curvature:${ids.join(", ")}`);
  assert.equal(ids[0], "CF-QFT-YANG-MILLS-CURVATURE", "curvature 不是第一名");

  const lagrangian = got.find((c) => c.canonicalId === "CF-QFT-YANG-MILLS-LAGRANGIAN");
  if (lagrangian) {
    // 被召回沒關係,被判成同一條才有關係
    assert.notEqual(lagrangian.comparison.verdict, COMPARISON.STRING_IDENTICAL);
    assert.notEqual(lagrangian.comparison.verdict, COMPARISON.MATHEMATICALLY_EQUIVALENT);
    assert.equal(lagrangian.mayAutoMerge, false);
    const curv = got.find((c) => c.canonicalId === "CF-QFT-YANG-MILLS-CURVATURE");
    assert.ok(curv.recallScore > lagrangian.recallScore, "Lagrangian 排得比 curvature 前面");
  }
  // curvature 本身也不是等價 —— 微分形式與指標形式是不同寫法,PCS 判不出來
  const curv = got.find((c) => c.canonicalId === "CF-QFT-YANG-MILLS-CURVATURE");
  assert.equal(curv.comparison.verdict, COMPARISON.UNDECIDABLE);
  assert.ok(curv.undecidedBecause.length > 0, "判不出來卻說不出為什麼");
});

test("等號左邊的主符號把 F 和 L 分開 —— 這就是上一版選錯的原因", () => {
  assert.equal(leftHandSymbol("F_μν = ∂_μ A_ν - ∂_ν A_μ + [A_μ, A_ν]"), "f");
  assert.equal(leftHandSymbol("F = dA + A ∧ A"), "f");
  assert.equal(leftHandSymbol("L = (1/(4g^2)) ∫ Tr F ∧ *F"), "l");
});

test("沒有任何單一訊號可以決定候選", () => {
  const ym = entry("YANG_MILLS_FIELD_STRENGTH");
  const curv = canon.find((c) => c.id === "CF-QFT-YANG-MILLS-CURVATURE");
  const s = score(ym.canonicalForms[1], curv, ym);
  const used = Object.values(SIGNAL).filter((k) => s.signals[k] > 0);
  assert.ok(used.length >= 3, `只有 ${used.length} 個訊號有作用`);
  // 名稱不是閘門:把名稱訊號歸零,仍然召回得到
  const noName = { ...curv, canonical_name: "完全不相干的名字" };
  assert.ok(score(ym.canonicalForms[1], noName, ym).total >= RECALL_THRESHOLD,
    "名稱一改就召不回來,等於名稱還是閘門");
});

test("裁定門檻沒有被召回放寬影響", () => {
  // 召回會給出一堆候選;其中沒有任何一個因此變成等價。
  let recalled = 0, merged = 0;
  for (const e of REFERENCE_CORPUS) {
    for (const c of retrieveCandidates(e, canon, { limit: 10 })) {
      recalled += 1;
      if (c.comparison.verdict === COMPARISON.STRING_IDENTICAL
        || c.comparison.verdict === COMPARISON.MATHEMATICALLY_EQUIVALENT) merged += 1;
      assert.equal(c.mayAutoMerge, false);
      assert.equal(c.recallIsNotEquivalence, true);
      assert.equal(c.grantsFigureAuthorization, false);
    }
  }
  assert.ok(recalled > 50, `只召回 ${recalled} 個候選`);
  // 12.3C 量到的式子層級命中是 11;放寬召回不得讓這個數字膨脹。
  assert.ok(merged <= 11, `可合併的配對從 11 膨脹到 ${merged}`);
});

test("每個候選都帶著證據,包括判不出來的理由", () => {
  const got = retrieveCandidates(entry("FIRST_LAW_THERMODYNAMICS"), canon);
  for (const c of got) {
    assert.ok(c.observatoryExpression && c.canonicalExpression);
    assert.ok(c.canonicalId && c.canonicalName);
    assert.ok(c.comparison.verdict && Array.isArray(c.comparison.evidence));
    assert.ok(c.comparison.doesNotSay);
    assert.ok(c.observatoryConditions && c.canonicalConditions);
    assert.ok(c.conditionsComparison.why);
    assert.ok(Object.keys(c.signals).length === Object.values(SIGNAL).length);
  }
});

test("Observatory 那側欄位全空時,條件比較回報不可比,而不是相同", () => {
  const got = retrieveCandidates(entry("IDEAL_GAS_LAW"), canon, { limit: 3 });
  for (const c of got) {
    if (c.observatoryConditions.unknownFields.length === 5) {
      assert.equal(c.conditionsComparison.comparable, false);
      assert.match(c.conditionsComparison.why, /UNKNOWN|沒有宣告/);
    }
  }
});
