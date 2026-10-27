/**
 * 提交控制器:原文不離開、重試不重複、失敗不假裝成功。
 *
 * 這三件事在前面幾輪各踩過一次,所以每一條都有自己的測試,而不是靠讀程式碼
 * 相信它。
 */
import test from "node:test";
import assert from "node:assert/strict";

import {
  SUBMIT_OUTCOME, INSTALL_ID_KEY, installId, newIdempotencyKey,
  buildSubmission, submit, submitAnalysis,
} from "./pcs-submit-controller.js";
import { analysePassage } from "./pcs-paper-workbench.js";
import { loadSessionReport } from "./pcs-knowledge-session.js";

const PASSAGE = "We therefore obtain the relation stated below, which holds for constant mass.";
const SECRET = "THIS PARAGRAPH MUST NOT LEAVE THE MACHINE";

const analysed = (over = {}) => analysePassage({
  documentId: "doi:10.1103/PhysRev.47.777",
  page: "3",
  passage: PASSAGE,
  formula: "F = m a",
  formulaNumber: "2",
  ...over,
});

function memoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    _map: map,
  };
}
const throwingStorage = () => ({
  getItem() { throw new Error("blocked"); },
  setItem() { throw new Error("blocked"); },
  removeItem() { throw new Error("blocked"); },
});

const okResponse = (body, status = 201) => ({
  ok: status < 400, status,
  headers: { get: (h) => (h === "content-type" ? "application/json" : null) },
  json: async () => body,
});

const ACCEPTED_BODY = {
  status: "OK", outcome: "ACCEPTED",
  accepted: [{
    expression: "F = m a", candidateId: "PCS-CAND-000044", admission: "NEW",
    reviewState: "PENDING_HUMAN_REVIEW",
    eligibility: {
      EXPLORATORY_PREVIEW: { allowed: true, mustLabel: true },
      SCIENTIFIC_FIGURE: { allowed: false, why: "NOT_CANONICAL" },
    },
  }],
  rejected: [], droppedFields: [],
  authorization: { scientificFigure: false, because: "pending only" },
};

// ---------------------------------------------------------------------------
// 原文不離開
// ---------------------------------------------------------------------------

test("送出的 payload 只有式子與定位,沒有原文", () => {
  const built = buildSubmission(analysed({ passage: SECRET }), { installId: "pcs-abcdefghij", page: 3 });
  assert.equal(built.ok, true);
  const wire = JSON.stringify(built.payload);
  assert.ok(!wire.includes(SECRET), "原文不得出現在 payload 裡");
  assert.ok(!wire.includes("voice"), "語氣判讀不是共享候選庫要的東西");
  assert.deepEqual(Object.keys(built.payload).sort(), ["documentId", "formulas", "installId"]);
  assert.deepEqual(Object.keys(built.payload.formulas[0]).sort(),
    ["expression", "locatorPrecision", "page", "spanId"]);
});

test("畫面拿得到「什麼被留下了」的清單", () => {
  const built = buildSubmission(analysed(), { installId: "pcs-abcdefghij", page: 3 });
  assert.ok(built.withheld.includes("passage"));
  assert.match(built.note, /原文留在這台機器上/);
});

test("式子從 inspection.expression 讀,而且定位精度跟著證據走", () => {
  // 第一版從 result.formula.expression 讀,而那個欄位不存在 —— 分析結果裡
  // 的式子在 formula.formula.text,檢查紀錄裡的在 inspection.expression。
  // 兩者今天同值,但後者是以這份工作命名的欄位,所以讀它。
  const r = analysed();
  assert.equal(r.inspection.expression, "F = m a");
  assert.equal(r.formula.expression, undefined, "這個欄位不存在,不要再讀它");

  // 有式號 → 式號級
  assert.equal(buildSubmission(r, { installId: "pcs-abcdefghij", page: 3 })
    .payload.formulas[0].locatorPrecision, "EQUATION_NUMBER");
  // 沒式號但有頁碼 → 頁碼級
  assert.equal(buildSubmission(analysed({ formulaNumber: null }), { installId: "pcs-abcdefghij", page: 3 })
    .payload.formulas[0].locatorPrecision, "PAGE");
  // 兩者皆無 → 章節級,指不出哪一式
  assert.equal(buildSubmission(analysed({ formulaNumber: null }), { installId: "pcs-abcdefghij" })
    .payload.formulas[0].locatorPrecision, "SECTION");
});

test("頁碼由呼叫端給,因為分析結果把它丟掉了", () => {
  // analysePassage 收了 page 卻在每個 block 上留 null,只把它編進 spanId。
  const r = analysed({ page: "7" });
  assert.equal(r.structure.page, null);
  assert.equal(r.formula.formula.page, null);
  assert.match(r.spanId, /:7:/, "只有 spanId 還留著頁碼");
  // 所以不從結果裡撈,由呼叫端傳。
  assert.equal(buildSubmission(r, { installId: "pcs-abcdefghij", page: 7 }).payload.formulas[0].page, 7);
  assert.equal(buildSubmission(r, { installId: "pcs-abcdefghij" }).payload.formulas[0].page, null);
});

test("分析沒好、或沒有式子,都不會組出 payload", () => {
  assert.equal(buildSubmission(analysePassage({}), {}).reason, "NOT_READY");
  const noFormula = buildSubmission(analysed({ formula: "" }), { installId: "pcs-abcdefghij", page: 3 });
  assert.equal(noFormula.ok, false);
  assert.equal(noFormula.reason, "NO_FORMULA");
  assert.match(noFormula.line, /收的是公式,不是段落/);
});

// ---------------------------------------------------------------------------
// 身分
// ---------------------------------------------------------------------------

test("installId 產生一次就記住,而且是後端收得下的形狀", () => {
  const s = memoryStorage();
  const a = installId(s);
  const b = installId(s);
  assert.equal(a, b, "同一個瀏覽器要拿到同一個");
  assert.match(a, /^[A-Za-z0-9_-]{8,128}$/);
  assert.deepEqual([...s._map.keys()], [INSTALL_ID_KEY]);
});

test("localStorage 不能用時照常運作,不讓頁面壞掉", () => {
  const id = installId(throwingStorage());
  assert.match(id, /^[A-Za-z0-9_-]{8,128}$/);
});

test("存著的值壞掉時重新產生,不會送出一個後端會拒的身分", () => {
  const s = memoryStorage();
  s.setItem(INSTALL_ID_KEY, "短");
  assert.match(installId(s), /^[A-Za-z0-9_-]{8,128}$/);
});

// ---------------------------------------------------------------------------
// 冪等:重試不得產生第二筆
// ---------------------------------------------------------------------------

test("重試沿用同一把鍵,新的提交才換新的", async () => {
  const keys = [];
  const fetcher = async (_u, init) => { keys.push(init.headers["idempotency-key"]); return okResponse(ACCEPTED_BODY); };
  const s = memoryStorage(), sess = memoryStorage();

  const first = await submitAnalysis(analysed(), { fetcher, storage: s, session: sess });
  // 重試:把第一次的鍵傳回去
  await submitAnalysis(analysed(), { fetcher, storage: s, session: sess, idempotencyKey: first.idempotencyKey });
  assert.equal(keys[0], keys[1], "重試必須沿用同一把鍵");

  await submitAnalysis(analysed(), { fetcher, storage: s, session: sess });
  assert.notEqual(keys[2], keys[0], "新的提交要換一把新的鍵");
  for (const k of keys) assert.match(k, /^[A-Za-z0-9_:.-]{8,128}$/, "鍵要符合後端的格式要求");
});

test("每一把鍵都不一樣", () => {
  const seen = new Set(Array.from({ length: 200 }, () => newIdempotencyKey()));
  assert.equal(seen.size, 200);
});

// ---------------------------------------------------------------------------
// 回報後端真正說的話
// ---------------------------------------------------------------------------

test("接受時照抄候選 ID、入庫種類與兩個資格", async () => {
  const r = await submit({ payload: {}, idempotencyKey: "k-12345678", fetcher: async () => okResponse(ACCEPTED_BODY) });
  assert.equal(r.outcome, SUBMIT_OUTCOME.ACCEPTED);
  assert.equal(r.accepted[0].candidateId, "PCS-CAND-000044");
  assert.equal(r.accepted[0].admission, "NEW");
  assert.equal(r.accepted[0].eligibility.SCIENTIFIC_FIGURE.allowed, false);
  assert.equal(r.authorization.scientificFigure, false);
  assert.match(r.line, /不是驗證,也不是產圖授權/);
});

test("全部被拒時仍然回報,而且仍然說產圖沒有被授權", async () => {
  const body = { ...ACCEPTED_BODY, outcome: "REJECTED", accepted: [],
    rejected: [{ expression: "x", reason: "EMPTY_EXPRESSION" }] };
  const r = await submit({ payload: {}, idempotencyKey: "k-12345678", fetcher: async () => okResponse(body, 200) });
  assert.equal(r.outcome, SUBMIT_OUTCOME.NOTHING_ACCEPTED);
  assert.equal(r.rejected[0].reason, "EMPTY_EXPRESSION");
  assert.equal(r.authorization.scientificFigure, false);
});

// ---------------------------------------------------------------------------
// 失敗不假裝成功
// ---------------------------------------------------------------------------

test("連不上就說連不上,不說已送出", async () => {
  const r = await submit({ payload: {}, idempotencyKey: "k-12345678",
    fetcher: async () => { throw new Error("Failed to fetch"); } });
  assert.equal(r.outcome, SUBMIT_OUTCOME.UNAVAILABLE);
  assert.match(r.line, /不是「被拒絕」,也不是「已送出」/);
  assert.equal(r.accepted, undefined, "沒有任何 accepted 清單可以被誤讀");
});

test("schema 還沒好,跟「你的東西有問題」要分得出來", async () => {
  const r = await submit({ payload: {}, idempotencyKey: "k-12345678",
    fetcher: async () => okResponse({ status: "SCHEMA_NOT_READY", reason: "MIGRATION_NOT_APPLIED" }, 503) });
  assert.equal(r.outcome, SUBMIT_OUTCOME.UNAVAILABLE);
  assert.match(r.line, /還沒有開放/);
  assert.equal(r.accepted, undefined);
});

test("被限流時說出是哪一層,並帶 retry-after", async () => {
  const r = await submit({ payload: {}, idempotencyKey: "k-12345678", fetcher: async () => ({
    ok: false, status: 429,
    headers: { get: (h) => (h === "retry-after" ? "1105" : "application/json") },
    json: async () => ({ status: "RATE_LIMITED", scope: "SUBMITTER", inWindow: 21, limit: 20 }),
  }) });
  assert.equal(r.outcome, SUBMIT_OUTCOME.RATE_LIMITED);
  assert.equal(r.scope, "SUBMITTER");
  assert.equal(r.retryAfterSeconds, 1105);
  assert.match(r.line, /你這個時段/);

  const site = await submit({ payload: {}, idempotencyKey: "k-12345678", fetcher: async () => ({
    ok: false, status: 429, headers: { get: () => "application/json" },
    json: async () => ({ status: "RATE_LIMITED", scope: "SITE" }),
  }) });
  assert.match(site.line, /全站提交量已滿/);
});

// ---------------------------------------------------------------------------
// 工作階段紀錄
// ---------------------------------------------------------------------------

test("成功時記進工作階段,而且 persistError 是空的", async () => {
  const sess = memoryStorage();
  await submitAnalysis(analysed(), { fetcher: async () => okResponse(ACCEPTED_BODY), storage: memoryStorage(), session: sess });
  const rep = loadSessionReport(sess);
  assert.equal(rep.counts.newCandidates, 1);
  assert.equal(rep.items[0].candidateId, "PCS-CAND-000044");
  assert.equal(rep.persistError, null);
});

test("失敗時工作階段記的是失敗,不是新增 1", async () => {
  const sess = memoryStorage();
  await submitAnalysis(analysed(), {
    fetcher: async () => { throw new Error("Failed to fetch"); },
    storage: memoryStorage(), session: sess,
  });
  const rep = loadSessionReport(sess);
  assert.ok(rep.persistError, "寫入失敗必須被記下來");
  assert.equal(rep.counts.newCandidates, 0, "失敗時不得記成新增");
  assert.equal(rep.items.length, 0);
});

test("工作階段紀錄裡沒有原文", async () => {
  const sess = memoryStorage();
  await submitAnalysis(analysed({ passage: SECRET }), {
    fetcher: async () => okResponse(ACCEPTED_BODY), storage: memoryStorage(), session: sess,
  });
  assert.ok(!sess.getItem("pcs.knowledge.session-report.v1").includes(SECRET));
});
