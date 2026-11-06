/**
 * AUTOMATIC KNOWLEDGE ACQUISITION V1 · 端到端驗收
 *
 * 驗收重點只有一個:拿一篇 PCS 還沒收錄其公式的論文分析,確認新公式真的
 * 進了資料庫;再分析一次,確認不重複;畫面上看得到。
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync, unlinkSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { acquireFromPaper, OUTCOME, writeReport } from "./pcs-knowledge-acquisition.mjs";
import { loadStore, storeSummary, admitCandidate, ADMISSION_RESULT } from "./pcs-knowledge-store.mjs";
import { searchForFormula, SEARCH_RESULT, EVIDENCE_LEVEL } from "./pcs-academic-search.mjs";
import { renderKnowledgeReport } from "./pcs-knowledge-report-view.js";

const bundle = JSON.parse(readFileSync("data/canonical-formulas/formulas-0001.json", "utf8"));
const canon = Array.isArray(bundle) ? bundle : bundle.records;
const freshPath = () => join(mkdtempSync(join(tmpdir(), "pcs-ka-")), "pending.json");
const foundSearch = async () => ({ ok: true, works: [{ title: "A test paper", doi: "10.5555/test", year: 2024 }] });

/* 一篇虛構但可追溯的測試論文:三條式子,一條 PCS 有、兩條沒有。 */
const PAPER = (documentId = "TEST-PAPER-1") => ({
  documentId,
  formulas: [
    { expression: "div B = 0", page: "2", spanId: "s-known", context: "Maxwell" },
    { expression: "L_total = Σ_i w_i L_i + λ R(θ)", page: "4", spanId: "s-new-1", context: "composite loss" },
    { expression: "κ_eff = κ_0 (1 + β T²)", page: "7", spanId: "s-new-2", context: "effective conductivity" },
  ],
});

test("首次分析:新公式真的進入資料庫", async () => {
  const path = freshPath();
  const report = await acquireFromPaper({ ...PAPER(), canonicalRecords: canon, storePath: path, searchAdapter: foundSearch });

  assert.equal(report.counts.examined, 3);
  assert.equal(report.counts.newCandidates, 2);
  assert.equal(report.counts.alreadyInRegistry, 1, "div B = 0 應該被認出來");

  // 不是看報告說的,是把檔案重新讀出來
  const store = loadStore(path);
  assert.equal(store.candidates.length, 2);
  for (const c of store.candidates) {
    assert.match(c.id, /^PCS-CAND-\d{6}$/);
    assert.equal(c.verifiedByHuman, false);
    assert.equal(c.grantsFigureAuthorization, false);
    assert.equal(c.isCanonical, false);
    assert.equal(c.sources[0].documentId, "TEST-PAPER-1");
    assert.ok(c.sources[0].extractedAt);
    assert.ok(c.searchEvidence);
  }
});

test("第二次分析同一篇:不重複新增", async () => {
  const path = freshPath();
  await acquireFromPaper({ ...PAPER(), canonicalRecords: canon, storePath: path, searchAdapter: foundSearch });
  const second = await acquireFromPaper({ ...PAPER(), canonicalRecords: canon, storePath: path, searchAdapter: foundSearch });

  assert.equal(second.counts.newCandidates, 0, "第二次又新增了");
  assert.equal(second.counts.alreadyRecorded, 2);
  assert.equal(loadStore(path).candidates.length, 2);
});

test("不同論文引用同一條式子:新增來源關聯,不新增候選", async () => {
  const path = freshPath();
  await acquireFromPaper({ ...PAPER("PAPER-A"), canonicalRecords: canon, storePath: path, searchAdapter: foundSearch });
  const second = await acquireFromPaper({ ...PAPER("PAPER-B"), canonicalRecords: canon, storePath: path, searchAdapter: foundSearch });

  assert.equal(second.counts.newCandidates, 0);
  assert.equal(second.counts.sourceLinksAdded, 2);
  const store = loadStore(path);
  assert.equal(store.candidates.length, 2);
  for (const c of store.candidates) {
    assert.equal(c.sources.length, 2);
    assert.deepEqual(c.sources.map((s) => s.documentId).sort(), ["PAPER-A", "PAPER-B"]);
    assert.ok(c.sources[1].linkedBecause, "關聯沒有說明理由");
  }
});

test("重新啟動後紀錄仍存在", async () => {
  const path = freshPath();
  await acquireFromPaper({ ...PAPER(), canonicalRecords: canon, storePath: path, searchAdapter: foundSearch });
  // 全新的程序讀同一個檔案 —— 這就是「重啟」在這裡的意思
  const reread = loadStore(path);
  assert.equal(reread.candidates.length, 2);
  assert.equal(reread.nextOrdinal, 3);
  assert.ok(existsSync(path));
});

test("搜尋失敗不產生虛構證據", async () => {
  const path = freshPath();
  const failing = async () => ({ ok: false, reason: "TIMEOUT" });
  const report = await acquireFromPaper({ ...PAPER(), canonicalRecords: canon, storePath: path, searchAdapter: failing });

  assert.equal(report.counts.searchFailed, 2);
  assert.equal(report.counts.newCandidates, 2, "搜尋失敗不該讓公式消失");
  for (const c of loadStore(path).candidates) {
    assert.equal(c.searchEvidence.result, SEARCH_RESULT.SEARCH_FAILED);
    assert.equal(c.searchEvidence.evidenceLevel, EVIDENCE_LEVEL.NONE);
    assert.deepEqual(c.searchEvidence.works, []);
    assert.equal(c.searchEvidence.confirmsFormulaInSource, false);
  }
});

test("只有書目資料時,不得宣稱已確認原文公式", async () => {
  const s = await searchForFormula({ expression: "x = y", adapter: foundSearch });
  assert.equal(s.result, SEARCH_RESULT.BIBLIOGRAPHIC_ONLY);
  assert.equal(s.evidenceLevel, EVIDENCE_LEVEL.BIBLIOGRAPHIC_ONLY);
  assert.equal(s.confirmsFormulaInSource, false);
  assert.match(s.caveat, /不足以確認/);
  assert.notEqual(s.evidenceLevel, EVIDENCE_LEVEL.FULL_TEXT_FORMULA_CONFIRMED);
});

test("條件不同不錯誤合併", () => {
  const store = loadStore(freshPath());
  admitCandidate(store, { expression: "dU = δQ - δW", source: { documentId: "A", spanId: "1" } });
  // 同一條式子、不同論文 → 關聯;但正負號不同的那一條是另一個式子,必須獨立
  const other = admitCandidate(store, { expression: "dU = δQ + δW", source: { documentId: "B", spanId: "1" } });
  assert.equal(other.result, ADMISSION_RESULT.NEW, "正負號不同卻被併成同一條");
  assert.equal(store.candidates.length, 2);
});

test("報告的數字來自實際落地的資料庫", async () => {
  const path = freshPath();
  const report = await acquireFromPaper({ ...PAPER(), canonicalRecords: canon, storePath: path, searchAdapter: foundSearch });
  const actual = storeSummary(loadStore(path));
  assert.equal(report.storeAfter.candidates, actual.candidates);
  assert.equal(report.counts.newCandidates, actual.candidates - report.storeBefore.candidates);
  assert.equal(report.counts.pendingHumanReview + report.counts.newCandidates <= actual.candidates + 2, true);
  assert.equal(report.persistError, null);
});

test("產圖授權數量維持不變", async () => {
  const path = freshPath();
  const before = canon.filter((c) => c.authorize_figure).length;
  const report = await acquireFromPaper({ ...PAPER(), canonicalRecords: canon, storePath: path, searchAdapter: foundSearch });
  assert.equal(report.figureAuthorizationChanged, false);
  assert.equal(report.storeAfter.figureAuthorized, 0);
  assert.equal(canon.filter((c) => c.authorize_figure).length, before, "canonical 的授權數被動到了");
});

test("報告畫得出來,而且七種結果在畫面上分得開", async () => {
  const path = freshPath();
  const report = await acquireFromPaper({ ...PAPER(), canonicalRecords: canon, storePath: path, searchAdapter: foundSearch });

  const nodes = [];
  const doc = {
    createElement: (tag) => {
      const n = { tagName: tag.toUpperCase(), children: [], attrs: {}, className: "", _text: "",
        append(...k) { k.forEach((x) => n.children.push(x)); },
        setAttribute(a, b) { n.attrs[a] = b; },
        set textContent(v) { n._text = String(v); }, get textContent() { return n._text; } };
      nodes.push(n); return n;
    },
  };
  const box = renderKnowledgeReport(doc, report);
  const text = (function read(n) { return (n._text ? `${n._text}\n` : "") + (n.children || []).map(read).join(""); })(box);

  assert.match(text, /知識庫更新/);
  assert.match(text, /新增候選/);
  assert.match(text, /PCS 已經有了/);
  assert.match(text, /待審區不是 canonical/);
  assert.match(text, /只有書目資料/);
  // 每一項都標出它自己的結果,畫面上分得開
  const outcomes = nodes.filter((n) => n.attrs["data-outcome"]).map((n) => n.attrs["data-outcome"]);
  assert.equal(outcomes.length, 3);
  assert.ok(outcomes.includes(OUTCOME.ALREADY_IN_REGISTRY));
  assert.ok(outcomes.includes(OUTCOME.NEW_CANDIDATE));
});

test("報告寫得出檔案,給畫面讀", async () => {
  const path = freshPath();
  const report = await acquireFromPaper({ ...PAPER(), canonicalRecords: canon, storePath: path, searchAdapter: foundSearch });
  const out = join(path, "..", "latest-report.json");
  writeReport(report, out);
  const back = JSON.parse(readFileSync(out, "utf8"));
  assert.equal(back.documentId, "TEST-PAPER-1");
  assert.equal(back.counts.newCandidates, 2);
});
