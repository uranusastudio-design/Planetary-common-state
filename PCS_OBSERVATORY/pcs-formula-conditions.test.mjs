/**
 * PHASE 12.3D · TASK 1 · 條件與約定的結構。
 *
 * 這裡每一支測試擋的都是同一件事:把物理常識寫成「來源說過」。
 */
import test from "node:test";
import assert from "node:assert/strict";

import {
  conditionsOf, conditionsDiffer, statement, EVIDENCE_BASIS, BASIS_WEAKNESS,
  CONDITION_FIELD, UNKNOWN, DECLARED_CONDITIONS,
} from "./pcs-formula-conditions.js";
import { REFERENCE_CORPUS } from "./pcs-reference-corpus.js";

test("沒有宣告就是 UNKNOWN,而且說得出哪些還不知道", () => {
  const c = conditionsOf("BAYES_THEOREM");
  assert.equal(c.unknownFields.length, 5);
  for (const f of Object.values(CONDITION_FIELD)) {
    assert.equal(c[f].declared, false);
    assert.equal(c[f].value, UNKNOWN);
    assert.equal(c[f].basis, EVIDENCE_BASIS.NOT_DECLARED);
  }
  assert.match(c.line, /還沒有紀錄/);
});

test("向後相容:52 條一個欄位都沒改,每一條都問得到條件", () => {
  assert.equal(REFERENCE_CORPUS.length, 52);
  for (const e of REFERENCE_CORPUS) {
    assert.ok(!("conditions" in e), `${e.id} 的 schema 被改了`);
    const c = conditionsOf(e);
    assert.equal(c.formulaId, e.id);
    assert.ok(Array.isArray(c.unknownFields));
  }
});

test("熱力學第一定律:正負號約定被記下來,但沒有替它選一個", () => {
  const c = conditionsOf("FIRST_LAW_THERMODYNAMICS");
  assert.equal(c.signConventions.declared, true);
  const text = c.signConventions.value.join(" ");
  // 兩個約定都寫出來
  assert.match(text, /系統對外作的功/);
  assert.match(text, /外界對系統作的功/);
  // 但沒有說本條目用哪一個
  assert.equal(c.signConventions.basis, EVIDENCE_BASIS.NOT_DECLARED);
  assert.equal(c.anyFieldIsSourceStated, false, "宣稱了來源說過,但沒人翻過 Reif");
  // 條目本身早就知道
  const e = REFERENCE_CORPUS.find((x) => x.id === "FIRST_LAW_THERMODYNAMICS");
  assert.match(e.whatItDoesNotSay, /sign convention/);
});

test("牛頓第二定律:兩式的適用範圍被記下來,但沒有被解決", () => {
  const c = conditionsOf("NEWTON_SECOND_LAW");
  assert.equal(c.applicableConditions.declared, true);
  const text = c.applicableConditions.value.join(" ");
  assert.match(text, /質量固定/);
  assert.match(text, /一般式/);
  assert.equal(c.applicableConditions.basis, EVIDENCE_BASIS.NOT_DECLARED);
});

test("宣稱來源明文寫出,就必須附得出位置", () => {
  assert.throws(() => statement({ text: "x", basis: EVIDENCE_BASIS.SOURCE_STATED }),
    /必須附上可以翻到的位置/);
  const ok = statement({ text: "x", basis: EVIDENCE_BASIS.SOURCE_STATED, locator: "§5.2" });
  assert.equal(ok.basis, EVIDENCE_BASIS.SOURCE_STATED);
  assert.throws(() => statement({ text: "x", basis: "PROBABLY" }), /unknown evidence basis/);
  assert.throws(() => statement({ text: "", basis: EVIDENCE_BASIS.NOT_DECLARED }), /需要文字/);
});

test("欄位取最弱的那一筆 basis —— 一筆沒有來源,整個欄位就不是來源說的", () => {
  assert.ok(BASIS_WEAKNESS.NOT_DECLARED < BASIS_WEAKNESS.PCS_INFERRED_PENDING_REVIEW);
  assert.ok(BASIS_WEAKNESS.PCS_INFERRED_PENDING_REVIEW < BASIS_WEAKNESS.SOURCE_SILENT);
  assert.ok(BASIS_WEAKNESS.SOURCE_SILENT < BASIS_WEAKNESS.SOURCE_STATED);
  // 目前兩筆宣告都是 NOT_DECLARED,所以沒有任何欄位宣稱有來源
  for (const id of Object.keys(DECLARED_CONDITIONS)) {
    assert.equal(conditionsOf(id).anyFieldIsSourceStated, false,
      `${id} 宣稱了來源,但這一輪不該有任何來源宣稱`);
  }
});

test("PCS 推論的條件永遠不等於來源", () => {
  const s = statement({ text: "理想氣體", basis: EVIDENCE_BASIS.PCS_INFERRED_PENDING_REVIEW });
  assert.notEqual(s.basis, EVIDENCE_BASIS.SOURCE_STATED);
  assert.equal(s.locator, null);
});

test("沒宣告不是相同:兩邊都空的欄位不算一致", () => {
  const a = conditionsOf("BAYES_THEOREM");
  const b = conditionsOf("PYTHAGOREAN_THEOREM");
  const d = conditionsDiffer(a, b);
  assert.equal(d.differ, false);
  assert.equal(d.comparable, 0, "把兩個 UNKNOWN 當成可比較的相同");
});
