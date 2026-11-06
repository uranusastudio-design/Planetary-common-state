/**
 * pcs-registry-undecided-identity.test.mjs — 沒有裁決過的,不准宣稱無條件相同
 *
 * 語料稽核的結論是:52 條裡 123 組形式配對,只有 15 組無條件相同、2 組已宣告
 * 條件、13 組產品層判得出是寫法。其餘 93 組沒有人裁決過,橫跨 43 個條目。
 *
 * 在這之前,`matchRegistry` 對那 93 組的預設是「可以互換」—— 於是一次字串命中
 * 就足以宣告「輸入 ≡ 這個條目」。那個預設在 8 個條目上是具體錯的(含與不含 Λ
 * 的愛因斯坦場方程、微積分基本定理的兩個部分、玻恩規則的機率與密度……),
 * 因為那些條目裝的是不同的陳述,不是不同的寫法。
 *
 * 這一支測的是預設翻面之後的三件事:
 *
 *   1. 未裁決的條目不再回報 STRING_IDENTICAL
 *   2. 形式層級的事實沒有被動到(`formVerdict` 仍然是真的)
 *   3. 翻面沒有改變流向 —— 公式仍然算「Registry 已有」,不會被重新灌進候選庫
 *
 * 第 3 點特別要釘住:更保守不等於把所有東西都倒進待審區。
 */
import test from "node:test";
import assert from "node:assert/strict";

import { matchRegistry, ENTRY_IDENTITY } from "./pcs-knowledge-acquisition.mjs";
import { COMPARISON, compare } from "./pcs-formula-normalization.js";
import { sharedRepresentation } from "./pcs-notation-representations.js";
import { REFERENCE_CORPUS } from "./pcs-reference-corpus.js";

/** 稽核點名的 8 個條目中,取 canonicalForms 裡第一式去打 matchRegistry。 */
const KNOWN_DIFFERENT_STATEMENTS = [
  "EINSTEIN_FIELD_EQUATIONS",
  "FUNDAMENTAL_THEOREM_CALCULUS",
  "KEPLER_THIRD_LAW",
  "BORN_RULE",
  "FIRST_LAW_THERMODYNAMICS",
  "CANONICAL_COMMUTATION",
  "YANG_MILLS_FIELD_STRENGTH",
  "POYNTING_VECTOR",
];

const entryById = (id) => REFERENCE_CORPUS.find((e) => e.id === id);

test("稽核點名的 8 個條目,一律不得回報無條件相同", () => {
  for (const id of KNOWN_DIFFERENT_STATEMENTS) {
    const entry = entryById(id);
    assert.ok(entry, `${id} 應該在語料裡`);
    const hit = matchRegistry(entry.canonicalForms[0], []);
    assert.equal(hit.found, true, `${id} 的第一式應該命中它自己`);
    assert.notEqual(hit.entryIdentity, ENTRY_IDENTITY.UNCONDITIONAL,
      `${id} 沒有人裁決過,不得宣稱條目身分無條件`);
    assert.notEqual(hit.verdict, COMPARISON.STRING_IDENTICAL,
      `${id} 的條目層級判定不得是逐字相同`);
    assert.ok(hit.entryIdentityBecause, `${id} 必須說出為什麼不是無條件的`);
  }
});

test("未裁決時,形式層級的事實原封不動", () => {
  const entry = entryById("EINSTEIN_FIELD_EQUATIONS");
  const hit = matchRegistry(entry.canonicalForms[0], []);
  assert.equal(hit.entryIdentity, ENTRY_IDENTITY.REQUIRES_REVIEW);
  // 降的是條目層級的宣稱。輸入與那一式確實逐字相同,那是事實,不能一起降掉。
  assert.equal(hit.formVerdict, COMPARISON.STRING_IDENTICAL);
  assert.equal(hit.matchedForm, entry.canonicalForms[0]);
  assert.ok(hit.undecidedSiblings.length > 0, "必須說得出是哪幾式還沒裁決");
  assert.ok(!hit.undecidedSiblings.includes(hit.matchedForm), "對上的那一式不是自己的兄弟");
});

test("降級沒有改變流向:仍然算 Registry 已有", async () => {
  const { acquireFromPaper, OUTCOME } = await import("./pcs-knowledge-acquisition.mjs");
  const entry = entryById("EINSTEIN_FIELD_EQUATIONS");
  const store = `${process.env.TMPDIR ?? "/tmp"}/pcs-undecided-${process.pid}.json`;
  const report = await acquireFromPaper({
    documentId: "doi:10.0000/undecided-routing",
    formulas: [{ expression: entry.canonicalForms[0] }],
    canonicalRecords: [], storePath: store,
    searchAdapter: async () => { throw new Error("未裁決的命中不該觸發學術搜尋"); },
  });
  const [item] = report.items;
  assert.equal(item.outcome, OUTCOME.ALREADY_IN_REGISTRY);
  assert.equal(item.persisted, false, "不得因為降級就把它灌進候選庫");
  // 但報告帶得出待審狀態,畫面才說得出「這一式已經有了」而不是「條目等於你這條」。
  assert.equal(item.entryIdentity, ENTRY_IDENTITY.REQUIRES_REVIEW);
  assert.ok(item.entryIdentityBecause);
});

test("已宣告條件的仍然是 CONDITIONAL,不被新的預設蓋掉", () => {
  const hit = matchRegistry("F = m a", []);
  assert.equal(hit.id, "NEWTON_SECOND_LAW");
  assert.equal(hit.entryIdentity, ENTRY_IDENTITY.CONDITIONAL);
  assert.equal(hit.verdict, COMPARISON.EQUIVALENT_UNDER_CONDITION);
  assert.match(hit.entryIdentityBecause, /質量固定/);
});

test("判準與稽核一致:產品層只寬到 sharedRepresentation", () => {
  /*
   * 這一條在意的不是數字本身,而是**產品不得偷偷變寬**。稽核腳本有一層更寬的
   * 字形摺疊可以多解掉 29 組配對;那一層一旦漏進產品,被它吞掉的每一個真實
   * 物理差異就再也不會有人看一眼。所以這裡重算一次產品層的判準,確認
   * matchRegistry 的結論跟它對得上。
   */
  const UNCOND = new Set([
    COMPARISON.STRING_IDENTICAL,
    COMPARISON.SYNTACTIC_STRUCTURE_MATCH,
    COMPARISON.MATHEMATICALLY_EQUIVALENT,
  ]);
  let checked = 0;
  for (const entry of REFERENCE_CORPUS) {
    const form = entry.canonicalForms[0];
    const expectUndecided = entry.canonicalForms.slice(1).some((other) => {
      const v = compare(form, other).verdict;
      if (v === COMPARISON.EQUIVALENT_UNDER_CONDITION) return false;
      return !UNCOND.has(v) && !sharedRepresentation(form, other).matched;
    });
    const hit = matchRegistry(form, []);
    if (!hit.found || hit.where !== "REFERENCE_CORPUS" || hit.id !== entry.id) continue;
    checked += 1;
    if (entry.id === "NEWTON_SECOND_LAW") continue; // 已宣告條件,走另一條路
    assert.equal(hit.entryIdentity === ENTRY_IDENTITY.REQUIRES_REVIEW, expectUndecided,
      `${entry.id} 的待審判定與產品層判準不符`);
  }
  assert.ok(checked >= 40, `應該檢查到絕大多數條目,實際 ${checked}`);
});
