/**
 * PHASE 12.3B · 條目層級裁定。
 *
 * 一個式子相同,不等於整個條目相同。這裡的每一支測試都在擋同一件事:
 * 讓某種「挑一個代表」的捷徑決定條目身分。
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { adjudicateEntryPair, ENTRY_REVIEW, ENTRY_REVIEW_MEANING, mayAutoMerge }
  from "./pcs-entry-adjudication.js";
import { COMPARISON, compare } from "./pcs-formula-normalization.js";
import { REFERENCE_CORPUS } from "./pcs-reference-corpus.js";

const V = COMPARISON;

test("NEWTON_SECOND_LAW 對上一般動量形式:一致與條件並存,判 MIXED", () => {
  // 用真實資料,不是手捏的:Observatory 那條同時收了 F = ma 與 F = dp/dt。
  const bundle = JSON.parse(readFileSync("data/canonical-formulas/formulas-0001.json", "utf8"));
  const canon = Array.isArray(bundle) ? bundle : bundle.records;
  const general = canon.find((c) => c.id === "PHY-F-00001");
  const e = REFERENCE_CORPUS.find((x) => x.id === "NEWTON_SECOND_LAW");
  assert.ok(e.canonicalForms.includes("F = dp/dt"), "這條目不再同時收錄一般式,測試前提已變");

  const formPairs = e.canonicalForms.map((f) => {
    const r = compare(f, general.expression);
    return { mine: f, theirs: general.expression, verdict: r.verdict, condition: r.condition ?? null };
  });
  const got = adjudicateEntryPair({ observatoryId: e.id, canonicalId: general.id, formPairs });

  assert.equal(got.review, ENTRY_REVIEW.MIXED_REVIEW_REQUIRED);
  assert.equal(got.mayAutoMerge, false);
  // 兩種判定都在證據裡,一個都沒被丟掉
  const verdicts = got.evidence.map((p) => p.verdict);
  assert.ok(verdicts.includes(V.STRING_IDENTICAL));
  assert.ok(verdicts.includes(V.EQUIVALENT_UNDER_CONDITION));
  assert.ok(got.conditions.some((c) => /質量固定|constant/.test(c)));
});

test("定質量形式那一側也判 MIXED,不因為方向不同而結論不同", () => {
  const bundle = JSON.parse(readFileSync("data/canonical-formulas/formulas-0001.json", "utf8"));
  const canon = Array.isArray(bundle) ? bundle : bundle.records;
  const constMass = canon.find((c) => c.id === "PHY-F-00002");
  const e = REFERENCE_CORPUS.find((x) => x.id === "NEWTON_SECOND_LAW");
  const formPairs = e.canonicalForms.map((f) => {
    const r = compare(f, constMass.expression);
    return { mine: f, theirs: constMass.expression, verdict: r.verdict, condition: r.condition ?? null };
  });
  assert.equal(adjudicateEntryPair({ observatoryId: e.id, canonicalId: constMass.id, formPairs }).review,
    ENTRY_REVIEW.MIXED_REVIEW_REQUIRED);
});

test("四種審查狀態都可達", () => {
  const seen = new Set();
  seen.add(adjudicateEntryPair({ observatoryId: "a", canonicalId: "b",
    formPairs: [{ verdict: V.STRING_IDENTICAL }, { verdict: V.MATHEMATICALLY_EQUIVALENT }] }).review);
  seen.add(adjudicateEntryPair({ observatoryId: "a", canonicalId: "b",
    formPairs: [{ verdict: V.STRING_IDENTICAL }, { verdict: V.EQUIVALENT_UNDER_CONDITION, condition: "x" }] }).review);
  seen.add(adjudicateEntryPair({ observatoryId: "a", canonicalId: "b",
    formPairs: [{ verdict: V.STRING_IDENTICAL }, { verdict: V.UNDECIDABLE }] }).review);
  seen.add(adjudicateEntryPair({ observatoryId: "a", canonicalId: "b",
    formPairs: [{ verdict: V.UNDECIDABLE }, { verdict: V.UNDECIDABLE }] }).review);
  assert.deepEqual([...seen].sort(), [
    ENTRY_REVIEW.CONSISTENT_MATCH_CANDIDATE, ENTRY_REVIEW.MIXED_REVIEW_REQUIRED,
    ENTRY_REVIEW.PARTIAL_REVIEW_REQUIRED, ENTRY_REVIEW.UNRESOLVED,
  ].sort());
});

test("不同的條件也算不一致,即使判定種類相同", () => {
  const got = adjudicateEntryPair({ observatoryId: "a", canonicalId: "b", formPairs: [
    { verdict: V.EQUIVALENT_UNDER_CONDITION, condition: "質量固定" },
    { verdict: V.EQUIVALENT_UNDER_CONDITION, condition: "靜止參考系" },
  ] });
  assert.equal(got.review, ENTRY_REVIEW.MIXED_REVIEW_REQUIRED);
  assert.equal(got.conditions.length, 2);
});

test("沒有最強、最弱或多數決:加幾個相同判定都不會改變結論", () => {
  const mixed = (n) => adjudicateEntryPair({ observatoryId: "a", canonicalId: "b", formPairs: [
    ...Array.from({ length: n }, () => ({ verdict: V.STRING_IDENTICAL })),
    { verdict: V.EQUIVALENT_UNDER_CONDITION, condition: "質量固定" },
  ] }).review;
  // 一比一、十比一、一百比一 —— 全部都是 MIXED。數量不是物理。
  assert.equal(mixed(1), ENTRY_REVIEW.MIXED_REVIEW_REQUIRED);
  assert.equal(mixed(10), ENTRY_REVIEW.MIXED_REVIEW_REQUIRED);
  assert.equal(mixed(100), ENTRY_REVIEW.MIXED_REVIEW_REQUIRED);
});

test("四種狀態一律不得自動合併,而且沒有例外可查", () => {
  for (const r of Object.values(ENTRY_REVIEW)) assert.ok(ENTRY_REVIEW_MEANING[r]);
  assert.equal(mayAutoMerge(), false);
  for (const formPairs of [
    [{ verdict: V.STRING_IDENTICAL }],
    [{ verdict: V.MATHEMATICALLY_EQUIVALENT }],
    [{ verdict: V.UNDECIDABLE }],
  ]) {
    assert.equal(adjudicateEntryPair({ observatoryId: "a", canonicalId: "b", formPairs }).mayAutoMerge, false);
  }
});

test("審查狀態不是科學驗證,也不授予產圖授權", () => {
  const got = adjudicateEntryPair({ observatoryId: "a", canonicalId: "b",
    formPairs: [{ verdict: V.STRING_IDENTICAL }] });
  assert.equal(got.isScientificVerification, false);
  assert.equal(got.grantsFigureAuthorization, false);
  assert.ok(!("verification_status" in got), "裁定結果帶了驗證狀態");
  assert.ok(!("verifiedByHuman" in got));
});

test("證據原樣保留,未排序未篩選", () => {
  const formPairs = [
    { mine: "F = ma", verdict: V.EQUIVALENT_UNDER_CONDITION, condition: "質量固定" },
    { mine: "F = dp/dt", verdict: V.STRING_IDENTICAL },
    { mine: "F = m a", verdict: V.EQUIVALENT_UNDER_CONDITION, condition: "質量固定" },
  ];
  const got = adjudicateEntryPair({ observatoryId: "a", canonicalId: "b", formPairs });
  assert.equal(got.evidence.length, 3);
  assert.deepEqual(got.evidence.map((p) => p.mine), ["F = ma", "F = dp/dt", "F = m a"]);
  assert.equal(got.counts.total, 3);
  assert.equal(got.counts.conditional, 2);
  assert.equal(got.counts.sufficient, 1);
});

test("沒有證據是呼叫錯誤,不是 UNRESOLVED", () => {
  assert.throws(() => adjudicateEntryPair({ observatoryId: "a", canonicalId: "b", formPairs: [] }),
    /需要式子對證據/);
});

test("全部六組真實條目對的裁定結果", () => {
  const bundle = JSON.parse(readFileSync("data/canonical-formulas/formulas-0001.json", "utf8"));
  const canon = Array.isArray(bundle) ? bundle : bundle.records;
  const byId = new Map(canon.map((c) => [c.id, c]));
  const expected = {
    "NEWTON_SECOND_LAW::PHY-F-00001": ENTRY_REVIEW.MIXED_REVIEW_REQUIRED,
    "NEWTON_SECOND_LAW::PHY-F-00002": ENTRY_REVIEW.MIXED_REVIEW_REQUIRED,
    "HOOKES_LAW::PHY-F-00003": ENTRY_REVIEW.PARTIAL_REVIEW_REQUIRED,
    "GAUSS_LAW_MAGNETIC::PHY-F-00007": ENTRY_REVIEW.PARTIAL_REVIEW_REQUIRED,
    "FARADAY_INDUCTION::PHY-F-00008": ENTRY_REVIEW.PARTIAL_REVIEW_REQUIRED,
    "LORENTZ_FORCE::CF-EM-LORENTZ-FORCE": ENTRY_REVIEW.PARTIAL_REVIEW_REQUIRED,
  };
  for (const [key, want] of Object.entries(expected)) {
    const [obsId, canId] = key.split("::");
    const e = REFERENCE_CORPUS.find((x) => x.id === obsId);
    const c = byId.get(canId);
    const formPairs = e.canonicalForms.map((f) => {
      const r = compare(f, c.expression);
      return { mine: f, verdict: r.verdict, condition: r.condition ?? null };
    });
    const got = adjudicateEntryPair({ observatoryId: obsId, canonicalId: canId, formPairs });
    assert.equal(got.review, want, `${key}: ${got.review} (${got.because})`);
    assert.equal(got.mayAutoMerge, false);
  }
});
