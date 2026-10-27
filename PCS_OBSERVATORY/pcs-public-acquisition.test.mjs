/**
 * PUBLIC SCIENTIFIC FORMULA ACQUISITION V2 · 端到端驗收
 *
 * 兩個獨立使用者,九條驗收。核心那一條是第 5 條:未授權候選**不能**進入
 * 正式科學產圖 —— 資料庫長大與產圖門檻之間必須沒有任何一條通路。
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { acquireFromPaper } from "./pcs-knowledge-acquisition.mjs";
import { loadStore, storeSummary } from "./pcs-knowledge-store.mjs";
import { screenSubmission, minimiseForSharing, auditRecord, REJECTION, LIMITS }
  from "./pcs-public-submission.mjs";
import { submitterId } from "./pcs-public-submission-id.mjs";
import { eligibilityOf, eligibilitySummary, USE, STATUS } from "./pcs-formula-eligibility.js";

const bundle = JSON.parse(readFileSync("data/canonical-formulas/formulas-0001.json", "utf8"));
const canon = Array.isArray(bundle) ? bundle : bundle.records;
const freshPath = () => join(mkdtempSync(join(tmpdir(), "pcs-v2-")), "pending.json");
const SALT = "test-salt-not-the-production-one";
const USER_A = submitterId("alice", SALT);
const USER_B = submitterId("bob", SALT);
const noSearch = null;

const submit = async (storePath, who, documentId, formulas) => {
  const screened = screenSubmission({ submitterId: who, documentId, formulas });
  if (!screened.ok) return { screened, report: null };
  const minimised = screened.accepted.map((f) => minimiseForSharing(f).shared);
  const report = await acquireFromPaper({
    documentId, formulas: minimised, canonicalRecords: canon, storePath, searchAdapter: noSearch,
  });
  return { screened, report };
};

test("1 · 兩個使用者都能分析並提交公式", async () => {
  const path = freshPath();
  const a = await submit(path, USER_A, "PAPER-A", [{ expression: "σ_eff = σ_0 exp(-E_a / kT)", page: "2" }]);
  const b = await submit(path, USER_B, "PAPER-B", [{ expression: "τ_relax = γ / (ω² + Γ²)", page: "5" }]);
  assert.equal(a.report.counts.newCandidates, 1);
  assert.equal(b.report.counts.newCandidates, 1);
  assert.equal(loadStore(path).candidates.length, 2);
});

test("2 · 重複公式不會造成重複紀錄", async () => {
  const path = freshPath();
  const f = [{ expression: "σ_eff = σ_0 exp(-E_a / kT)", page: "2" }];
  await submit(path, USER_A, "PAPER-A", f);
  const again = await submit(path, USER_B, "PAPER-B", f);
  assert.equal(again.report.counts.newCandidates, 0, "同一條式子產生了第二筆紀錄");
  assert.equal(again.report.counts.sourceLinksAdded, 1);
  assert.equal(loadStore(path).candidates.length, 1);
  // canonical 一條都沒有被新增
  assert.equal(canon.length, 44);
});

test("3 · 不同來源保留獨立證據", async () => {
  const path = freshPath();
  const f = [{ expression: "σ_eff = σ_0 exp(-E_a / kT)", page: "2" }];
  await submit(path, USER_A, "PAPER-A", f);
  await submit(path, USER_B, "PAPER-B", f);
  const [c] = loadStore(path).candidates;
  assert.equal(c.sources.length, 2);
  assert.deepEqual(c.sources.map((s) => s.documentId).sort(), ["PAPER-A", "PAPER-B"]);
  for (const s of c.sources) assert.ok(s.extractedAt || s.linkedAt);
});

test("4 · 未驗證候選能供探索性分析,但畫面必須標示", async () => {
  const path = freshPath();
  await submit(path, USER_A, "PAPER-A", [{ expression: "σ_eff = σ_0 exp(-E_a / kT)", page: "2" }]);
  const [c] = loadStore(path).candidates;
  const e = eligibilityOf(c);
  assert.equal(e.status, STATUS.PENDING_CANDIDATE);
  assert.equal(e[USE.EXPLORATORY_PREVIEW].allowed, true);
  assert.equal(e[USE.EXPLORATORY_PREVIEW].mustLabel, true);
  assert.match(e[USE.EXPLORATORY_PREVIEW].label, /未驗證|不是 PCS 的科學結論/);
  assert.equal(e[USE.EXPLORATORY_PREVIEW].isolated, true);
  assert.equal(e[USE.EXPLORATORY_PREVIEW].requiresSourceAndAssumptions, true);
});

test("5 · 未授權候選不能進入正式科學產圖", async () => {
  const path = freshPath();
  await submit(path, USER_A, "PAPER-A", [{ expression: "σ_eff = σ_0 exp(-E_a / kT)", page: "2" }]);
  const store = loadStore(path);
  for (const c of store.candidates) {
    const e = eligibilityOf(c);
    assert.equal(e[USE.SCIENTIFIC_FIGURE].allowed, false);
    assert.ok(e[USE.SCIENTIFIC_FIGURE].blockers.length > 0);
    assert.equal(c.grantsFigureAuthorization, false);
  }
  // 而且整個資料庫長大之後,授權數仍然是 3
  assert.equal(eligibilitySummary(canon).authorisedForScientificFigure, 3);
  assert.equal(storeSummary(store).figureAuthorized, 0);
});

test("6 · 私人文件不會因提交而公開", () => {
  const m = minimiseForSharing({
    expression: "E = mc^2", page: "3",
    passage: "我們未發表的推導過程", fullText: "整篇論文", fileName: "draft-v7.pdf",
    userEmail: "someone@example.com", notes: "私人筆記",
  });
  assert.deepEqual(m.shared, { expression: "E = mc^2", page: "3" });
  for (const dropped of ["passage", "fullText", "fileName", "userEmail", "notes"]) {
    assert.ok(m.droppedFields.includes(dropped), `${dropped} 被保存了`);
    assert.ok(!(dropped in m.shared));
  }
  // 審計紀錄也不得含使用者內容
  const audit = auditRecord({ submitterId: USER_A, documentId: "D", accepted: [], rejected: [] });
  assert.equal(audit.containsUserContent, false);
  assert.ok(!JSON.stringify(audit).includes("未發表"));
});

test("7 · 重新載入後紀錄仍存在", async () => {
  const path = freshPath();
  await submit(path, USER_A, "PAPER-A", [{ expression: "σ_eff = σ_0 exp(-E_a / kT)", page: "2" }]);
  assert.ok(existsSync(path));
  const reread = loadStore(path);
  assert.equal(reread.candidates.length, 1);
  assert.equal(reread.candidates[0].verifiedByHuman, false);
});

test("8 · 報告與實際資料庫一致", async () => {
  const path = freshPath();
  const { report } = await submit(path, USER_A, "PAPER-A", [
    { expression: "σ_eff = σ_0 exp(-E_a / kT)", page: "2" },
    { expression: "div B = 0", page: "1" },
  ]);
  const actual = storeSummary(loadStore(path));
  assert.equal(report.storeAfter.candidates, actual.candidates);
  assert.equal(report.counts.newCandidates, actual.candidates);
  assert.equal(report.counts.alreadyInRegistry, 1);
  assert.equal(report.figureAuthorizationChanged, false);
});

test("9 · 濫用、惡意輸入與寫入失敗能被安全處理", async () => {
  // 超長
  const long = screenSubmission({ submitterId: USER_A, documentId: "D",
    formulas: [{ expression: "x".repeat(LIMITS.maxExpressionChars + 1) }] });
  assert.equal(long.rejected[0].reason, REJECTION.EXPRESSION_TOO_LONG);

  // 控制字元
  const ctrl = screenSubmission({ submitterId: USER_A, documentId: "D",
    formulas: [{ expression: "a=\u0000b" }] });
  assert.equal(ctrl.rejected[0].reason, REJECTION.CONTROL_CHARACTERS);

  // 速率
  const history = Array.from({ length: LIMITS.maxSubmissionsPerWindow },
    (_, i) => ({ submitterId: USER_A, at: Date.now() - i * 1000, expression: "a=b" }));
  const limited = screenSubmission({ submitterId: USER_A, documentId: "D", formulas: [{ expression: "a=b" }], history });
  assert.equal(limited.rateLimited, true);
  assert.equal(limited.rejected[0].reason, REJECTION.RATE_LIMIT_EXCEEDED);
  assert.ok(limited.retryAfterMs > 0);

  // 另一個使用者不受影響 —— 速率限制是針對提交者,不是全站
  const other = screenSubmission({ submitterId: USER_B, documentId: "D", formulas: [{ expression: "a=b" }], history });
  assert.equal(other.rateLimited, false);
  assert.equal(other.accepted.length, 1);

  // 同一條式子重複洗
  const spam = Array.from({ length: LIMITS.maxRepeatsOfSameFormula },
    (_, i) => ({ submitterId: USER_A, at: Date.now() - i, expression: "a=b" }));
  const repeated = screenSubmission({ submitterId: USER_B, documentId: "D", formulas: [{ expression: "a=b" }],
    history: spam.map((h) => ({ ...h, submitterId: USER_B })) });
  assert.equal(repeated.rejected[0].reason, REJECTION.REPEATED_SUBMISSION);

  // payload 過大
  const big = screenSubmission({ submitterId: USER_A, documentId: "D",
    formulas: [{ expression: "a=b", pad: "x".repeat(LIMITS.maxPayloadBytes) }] });
  assert.equal(big.rejected[0].reason, REJECTION.PAYLOAD_TOO_LARGE);

  // 寫入失敗:不可寫的路徑
  const report = await acquireFromPaper({ documentId: "D", formulas: [{ expression: "q = 1" }],
    canonicalRecords: canon, storePath: "/proc/definitely-not-writable/pending.json" });
  assert.ok(report.persistError, "寫入失敗卻沒有回報");
  assert.equal(report.counts.newCandidates, 0, "寫入失敗卻宣稱新增了");
});

test("提交者身分可做速率限制,不足以還原是誰", () => {
  assert.notEqual(USER_A, USER_B);
  assert.equal(submitterId("alice", SALT), USER_A, "同一個人同一個鹽應該穩定");
  assert.notEqual(submitterId("alice", "another-salt"), USER_A, "換鹽就該換 id");
  assert.ok(!USER_A.includes("alice"));
  assert.throws(() => submitterId("alice", ""), /需要鹽/);
});

test("可供分析與可供產圖是兩個數字,不得相加", () => {
  const s = eligibilitySummary(canon);
  assert.equal(s.usableForAnalysis, 44);
  assert.equal(s.authorisedForScientificFigure, 3);
  assert.match(s.note, /不得相加/);
  assert.ok(s.usableForAnalysis !== s.authorisedForScientificFigure);
});

test("報告畫面把兩個閘門分成兩行,而且數字不同", async () => {
  const { renderKnowledgeReport } = await import("./pcs-knowledge-report-view.js");
  const path = freshPath();
  const { report } = await submit(path, USER_A, "PAPER-A", [{ expression: "σ_eff = σ_0 exp(-E_a / kT)", page: "2" }]);
  assert.ok(report.eligibility, "報告沒有帶兩個閘門的數字");
  assert.equal(report.eligibility.authorisedForScientificFigure, 3);
  assert.ok(report.eligibility.usableForAnalysis > report.eligibility.authorisedForScientificFigure);

  const nodes = [];
  const mk = (tag) => {
    const n = { tagName: tag.toUpperCase(), children: [], attrs: {}, className: "", _text: "",
      append(...k) { k.forEach((x) => n.children.push(x)); },
      setAttribute(a, b) { n.attrs[a] = b; },
      set textContent(v) { n._text = String(v); }, get textContent() { return n._text; } };
    nodes.push(n); return n;
  };
  const box = renderKnowledgeReport({ createElement: mk }, report);
  const read = (n) => (n._text ? `${n._text}\n` : "") + (n.children || []).map(read).join("");
  const text = read(box);
  assert.match(text, /可供分析/);
  assert.match(text, /可供正式產圖/);
  assert.match(text, /不得相加/);
  const analysable = nodes.find((n) => n.className === "ka-analysable")._text;
  const authorised = nodes.find((n) => n.className === "ka-authorised")._text;
  assert.notEqual(analysable, authorised, "兩個閘門顯示成同一個數字");
  assert.equal(authorised, "3");
});
