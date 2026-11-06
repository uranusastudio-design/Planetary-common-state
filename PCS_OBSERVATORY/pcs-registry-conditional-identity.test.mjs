/**
 * 回歸測試:條件等價規則必須真的被執行。
 *
 * PCS-TEST-001 跑出來的事:`F = dp/dt` 與 `F = m a` 各自與
 * NEWTON_SECOND_LAW 的某一個 canonicalForm 逐字相同,於是 matchRegistry 兩次
 * 都回 STRING_IDENTICAL、兩次都判「Registry 已有」,而
 * pcs-formula-normalization.js 裡那條寫著「兩者不得無條件合併」的宣告
 * **從頭到尾沒有被呼叫過**。
 *
 * 規則存在於某個檔案裡,跟規則被執行,是兩件事。這組測試釘的是第二件。
 */
import test from "node:test";
import assert from "node:assert/strict";

import { matchRegistry } from "./pcs-knowledge-acquisition.mjs";
import { REFERENCE_CORPUS } from "./pcs-reference-corpus.js";
import {
  FORM_CONDITIONS, EVIDENCE_BASIS, formsInterchangeable, conditionsForForm, conditionsOf,
} from "./pcs-formula-conditions.js";
import { COMPARISON, compare, CONDITIONAL_EQUIVALENCE } from "./pcs-formula-normalization.js";

const MOMENTUM = "F = dp/dt";
const CONSTANT_MASS = "F = m a";

// ---------------------------------------------------------------------------
// 這一次的缺陷本身
// ---------------------------------------------------------------------------

test("牛頓兩式都不得被回報為無條件的條目身分", () => {
  for (const expression of [MOMENTUM, CONSTANT_MASS, "F = ma"]) {
    const hit = matchRegistry(expression, []);
    assert.equal(hit.found, true, `${expression} 應該在 Registry 裡`);
    assert.equal(hit.id, "NEWTON_SECOND_LAW");
    assert.equal(hit.entryIdentity, "CONDITIONAL", `${expression} 的條目身分必須是有條件的`);
    assert.notEqual(hit.verdict, COMPARISON.STRING_IDENTICAL,
      `${expression}:舊的 verdict 欄位不得再回無條件相同`);
    assert.equal(hit.verdict, COMPARISON.EQUIVALENT_UNDER_CONDITION);
    assert.ok(hit.entryIdentityBecause, "必須說出為什麼是有條件的");
  }
});

test("形式層級的事實仍然照實回報,沒有被含糊掉", () => {
  // 輸入確實與那個 canonicalForm 逐字相同 —— 那句話是真的,要保留。
  const hit = matchRegistry(CONSTANT_MASS, []);
  assert.equal(hit.matchedForm, "F = m a");
  assert.equal(hit.formVerdict, COMPARISON.STRING_IDENTICAL);
  // 真的 ≠ 足以宣稱條目身分。兩個欄位因此不同名。
  assert.notEqual(hit.formVerdict, hit.verdict);
});

test("對上的那個形式帶著自己的適用條件", () => {
  const general = matchRegistry(MOMENTUM, []);
  assert.match(general.matchedFormCondition.text, /一般式/);
  assert.ok(!/質量固定時成立/.test(general.matchedFormCondition.text), "一般式不得被標成需要質量固定");

  const constant = matchRegistry(CONSTANT_MASS, []);
  assert.match(constant.matchedFormCondition.text, /質量固定/);
});

test("條件等價規則被實際執行過,而不是只存在於宣告表裡", () => {
  const hit = matchRegistry(CONSTANT_MASS, []);
  // matchRegistry 把對上的形式與同條目其他形式真的比了一次。
  const conditional = hit.siblingForms.filter((s) => s.verdict === COMPARISON.EQUIVALENT_UNDER_CONDITION);
  assert.ok(conditional.length > 0, "必須有一組同條目形式被判為條件式等價");
  assert.equal(conditional[0].form, MOMENTUM);
  assert.match(conditional[0].condition, /質量固定/);

  // 而那個判定確實來自 CONDITIONAL_EQUIVALENCE 的那一條宣告。
  const declared = CONDITIONAL_EQUIVALENCE.find((c) => c.id === "NEWTON_SECOND_CONSTANT_MASS");
  assert.ok(declared, "宣告表裡必須還有這一條");
  assert.equal(compare(CONSTANT_MASS, MOMENTUM).condition, declared.condition);
  assert.equal(conditional[0].condition, declared.condition);
});

// ---------------------------------------------------------------------------
// 沒有被波及的部分
// ---------------------------------------------------------------------------

/*
 * 這一條原本寫的是「單一形式的條目」,而且拿 BOLTZMANN_ENTROPY 當例子 ——
 * 那是錯的:它收了四種形式,而且 52 條裡沒有任何一條只收一種形式。那個名字
 * 描述的情況在語料裡不存在。
 *
 * 要問的其實是:**各形式確實無條件相同的條目,不會被新的待審預設掃到。**
 * HOOKES_LAW 的兩式差別只有一個空格,比對器自己就判得出來,不靠任何放寬。
 */
test("各形式確實無條件相同的條目,身分仍然是無條件的", () => {
  const hit = matchRegistry("F = -kx", []);
  assert.equal(hit.found, true);
  assert.equal(hit.id, "HOOKES_LAW");
  assert.equal(hit.entryIdentity, "UNCONDITIONAL");
  assert.equal(hit.verdict, COMPARISON.STRING_IDENTICAL);
  assert.deepEqual(hit.undecidedSiblings, [], "沒有未裁決的兄弟形式");
  assert.equal(hit.matchedFormCondition, null, "沒有宣告過逐形式條件的條目回 null");
});

test("找不到的仍然找不到,而且照舊附上最近候選", () => {
  const miss = matchRegistry("Z_q = \\sum_i e^{-\\beta E_i}", []);
  assert.equal(miss.found, false);
  assert.ok(Array.isArray(miss.candidates));
});

// ---------------------------------------------------------------------------
// 沒有動到的東西(GPT 的四條限制)
// ---------------------------------------------------------------------------

test("語料 52 條、schema、canonicalForms 一個都沒動", () => {
  assert.equal(REFERENCE_CORPUS.length, 52);
  const newton = REFERENCE_CORPUS.find((e) => e.id === "NEWTON_SECOND_LAW");
  assert.deepEqual(newton.canonicalForms, ["F = ma", "F = m a", "F = dp/dt"],
    "一般動量形式與質量固定形式都保留在條目裡");
  for (const e of REFERENCE_CORPUS) {
    assert.ok(!("conditions" in e), `${e.id} 的 schema 不得長出 conditions 欄位`);
    assert.ok(!("formConditions" in e), `${e.id} 的 schema 不得長出 formConditions 欄位`);
  }
});

test("條件沒有被偽裝成來源說過的話", () => {
  for (const [entryId, declared] of Object.entries(FORM_CONDITIONS)) {
    for (const [form, s] of Object.entries(declared.byForm)) {
      assert.notEqual(s.basis, EVIDENCE_BASIS.SOURCE_STATED,
        `${entryId}/${form}:宣稱來源明文寫出就必須附 locator,而這幾條是人依指令寫的`);
      assert.equal(s.basis, EVIDENCE_BASIS.PCS_INFERRED_PENDING_REVIEW);
      assert.ok(s.note, "必須說明它是怎麼來的");
    }
  }
});

test("這次修正沒有授予任何驗證資格", () => {
  const newton = REFERENCE_CORPUS.find((e) => e.id === "NEWTON_SECOND_LAW");
  assert.equal(newton.verifiedByHuman, false);
  assert.equal(newton.humanReview, "NOT_REVIEWED");
  assert.equal(newton.statementMatch, "NOT_CHECKED");
});

test("沒有宣告逐形式條件的條目,formsInterchangeable 說得出自己沒被檢查過", () => {
  const undeclared = formsInterchangeable("BOLTZMANN_ENTROPY");
  assert.equal(undeclared.declared, false);
  assert.equal(undeclared.interchangeable, true);
  // true 不是「檢查過而且可以」,declared 才分得出來。
  assert.equal(undeclared.because, null);

  const newton = formsInterchangeable("NEWTON_SECOND_LAW");
  assert.equal(newton.declared, true);
  assert.equal(newton.interchangeable, false);
  assert.match(newton.because, /不得無條件互換/);
});

test("conditionsOf 仍然對 52 條都回得出完整紀錄", () => {
  for (const e of REFERENCE_CORPUS) {
    const c = conditionsOf(e);
    assert.equal(c.formulaId, e.id);
    assert.ok(Array.isArray(c.unknownFields));
  }
  assert.equal(conditionsForForm("NEWTON_SECOND_LAW", "沒有這個形式"), null);
  assert.equal(conditionsForForm("NO_SUCH_ENTRY", "F = ma"), null);
});
