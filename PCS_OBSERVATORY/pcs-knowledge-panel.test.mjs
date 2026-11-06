/**
 * 知識庫面板:兩種報告的範圍必須分開,而且共享的那一份不得含任何人的內容。
 *
 * 原本的做法是一個提交進版本庫、服務給每位訪客的 latest-report.json,裡面有
 * documentId 與 expression。這組測試釘住的就是那個機制不會回來。
 */
import test from "node:test";
import assert from "node:assert/strict";

import {
  REPORT_SCOPE, SESSION_KEY, sessionReport, saveSessionReport, loadSessionReport,
  clearSessionReport, loadSharedReport, sharedReportIsContentFree,
} from "./pcs-knowledge-session.js";
import {
  PANEL_WORDS, panelWords, renderSharedSummary, renderSessionReport, renderKnowledgePanel,
} from "./pcs-knowledge-panel-view.js";
import { apiBase, mountKnowledgePanel } from "./pcs-knowledge-panel-mount.js";

function makeDom() {
  const make = (tag) => ({
    tagName: tag.toUpperCase(), children: [], attributes: {}, className: "", _text: "",
    append(...kids) { kids.forEach((k) => this.children.push(typeof k === "string" ? { _text: k, children: [], attributes: {} } : k)); },
    replaceChildren(...kids) { this.children = []; this.append(...kids); },
    setAttribute(k, v) { this.attributes[k] = v; },
    getAttribute(k) { return this.attributes[k] ?? null; },
    // 真實 DOM 一定有這兩個。產品不該為了假 DOM 去防它們不存在 ——
    // 那種防衛會把「元素壞了」變成一次安靜的無事發生。
    addEventListener(type, fn) { (this._on ??= {})[type] = fn; },
    click() { this._on?.click?.(); },
    scrollIntoView() {},
    set textContent(v) { this._text = String(v); },
    get textContent() { return this._text; },
  });
  const host = make("div");
  return {
    createElement: make,
    body: make("body"),
    getElementById: (id) => (id === "pa-knowledge" ? host : null),
    _host: host,
  };
}

const text = (node) => [node._text || "", ...(node.children || []).map(text)].join(" ");
const walk = (node, out = []) => { out.push(node); for (const k of node.children || []) walk(k, out); return out; };
const attr = (node, name) => walk(node).filter((n) => n.attributes?.[name] !== undefined);
const rowValue = (node, flag) => {
  const row = attr(node, "data-count").find((n) => n.attributes["data-count"] === flag);
  return row ? row.children[1]._text : undefined;
};

function memoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    _map: map,
  };
}

const SHARED_OK = {
  status: "OK",
  summary: { candidates: 24, sources: 26, pendingReview: 24, verifiedByHuman: 0, figureAuthorized: 0 },
  eligibility: { EXPLORATORY_PREVIEW: 24, SCIENTIFIC_FIGURE: 0 },
  submissionsLast24h: { ACCEPTED: 5 },
};

const RAW_RUN = {
  documentId: "doi:private/paper",
  generatedAt: "2026-10-26T00:00:00Z",
  counts: { examined: 3, newCandidates: 2, alreadyInRegistry: 1, sourceLinksAdded: 1, pendingHumanReview: 0 },
  items: [
    { expression: "F = m a", outcome: "NEW_CANDIDATE", candidateId: "PCS-CAND-000001", evidenceLevel: "SOURCE_STATED", searchResult: "FOUND", passage: "THE WHOLE PARAGRAPH" },
    { expression: "E = m c^2", outcome: "SEARCH_FAILED", searchResult: "TIMEOUT", evidenceLevel: "NOT_DECLARED" },
  ],
  passage: "THE WHOLE PAPER TEXT",
  fileName: "private.pdf",
  userEmail: "someone@example.com",
};

// ---------------------------------------------------------------------------
// 範圍分離
// ---------------------------------------------------------------------------

test("工作階段報告丟掉原文、檔名與個人欄位,並說出丟了什麼", () => {
  const report = sessionReport(RAW_RUN);
  assert.equal(report.scope, REPORT_SCOPE.SESSION);
  for (const field of ["passage", "fileName", "userEmail"]) {
    assert.ok(report.droppedFields.includes(field), `${field} 應被丟棄`);
  }
  const serialised = JSON.stringify(report);
  assert.ok(!serialised.includes("THE WHOLE PAPER TEXT"));
  assert.ok(!serialised.includes("THE WHOLE PARAGRAPH"), "逐條項目裡的原文也要丟掉");
  assert.ok(!serialised.includes("someone@example.com"));
});

test("工作階段報告存在 sessionStorage,鍵名標明範圍", () => {
  const storage = memoryStorage();
  assert.equal(saveSessionReport(RAW_RUN, storage), true);
  assert.ok(SESSION_KEY.includes("session"));
  assert.deepEqual([...storage._map.keys()], [SESSION_KEY], "只該寫這一個鍵");

  const loaded = loadSessionReport(storage);
  assert.equal(loaded.documentId, "doi:private/paper");
  assert.equal(loaded.items.length, 2);

  clearSessionReport(storage);
  assert.equal(loadSessionReport(storage), null);
});

test("sessionStorage 不可用時不讓頁面壞掉,而且讀不到回 null 不回空報告", () => {
  const throwing = { getItem() { throw new Error("blocked"); }, setItem() { throw new Error("blocked"); }, removeItem() { throw new Error("blocked"); } };
  assert.equal(saveSessionReport(RAW_RUN, throwing), false);
  assert.equal(loadSessionReport(throwing), null);
  assert.equal(clearSessionReport(throwing), false);
  // null 會被畫成「還沒跑過」而不是「跑過但沒找到」。
  const box = renderSessionReport({ createElement: makeDom().createElement }, null);
  assert.match(text(box), /還沒有跑過分析/);
});

test("別的範圍寫進同一個鍵時不被當成工作階段報告", () => {
  const storage = memoryStorage();
  storage.setItem(SESSION_KEY, JSON.stringify({ scope: "SHARED", counts: {} }));
  assert.equal(loadSessionReport(storage), null);
});

// ---------------------------------------------------------------------------
// 共享彙總不得含內容
// ---------------------------------------------------------------------------

test("共享彙總的內容欄位檢查會抓到巢狀的違規", () => {
  assert.equal(sharedReportIsContentFree(SHARED_OK).ok, true);

  const leaky = { status: "OK", summary: { candidates: 1 }, recent: [{ documentId: "doi:someone/private" }] };
  const audit = sharedReportIsContentFree(leaky);
  assert.equal(audit.ok, false);
  assert.deepEqual(audit.offenders, ["documentId"]);

  const deeper = { a: { b: { c: [{ expression: "F = m a" }] } } };
  assert.deepEqual(sharedReportIsContentFree(deeper).offenders, ["expression"]);
});

test("共享彙總帶了個別內容時整塊不畫,而不是小心地畫", () => {
  const doc = makeDom();
  const box = renderSharedSummary(doc, { ok: true, report: { status: "OK", summary: { candidates: 3 }, leaked: [{ expression: "F = m a" }] } });
  const refused = attr(box, "data-refused")[0];
  assert.equal(refused.attributes["data-refused"], "SHARED_CONTAINED_CONTENT");
  assert.equal(refused.attributes["data-offending-fields"], "expression");
  assert.ok(!text(box).includes("F = m a"), "違規內容連帶不得顯示");
  assert.equal(rowValue(box, "SHARED_CANDIDATES"), undefined, "數字也不畫");
});

/*
 * 這一條原本拿 SCHEMA_NOT_READY 當「讀不到」的例子。那兩件事後來分開了 ——
 * 「還沒開放」重試沒有用,「讀不到」重試可能就好了 —— 所以這裡換成一個真正
 * 的讀取失敗。還沒開放那一種在 pcs-knowledge-panel-states.test.mjs 裡測。
 */
test("讀不到共享彙總時說讀不到,不顯示 0", () => {
  const doc = makeDom();
  const box = renderSharedSummary(doc, { ok: false, reason: "TypeError: Failed to fetch" });
  assert.match(text(box), /讀不到/);
  assert.match(text(box), /not the same as it being empty/);
  assert.equal(attr(box, "data-unavailable")[0].attributes["data-unavailable"],
    "TypeError: Failed to fetch");
  assert.equal(rowValue(box, "SHARED_CANDIDATES"), undefined);
});

// ---------------------------------------------------------------------------
// 逐條七項
// ---------------------------------------------------------------------------

test("共享彙總把兩個資格數字分開,並說它們不得相加", () => {
  const doc = makeDom();
  const box = renderSharedSummary(doc, { ok: true, report: SHARED_OK });
  assert.equal(rowValue(box, "SHARED_CANDIDATES"), "24");
  assert.equal(rowValue(box, "SHARED_PENDING"), "24");
  assert.equal(rowValue(box, "SHARED_ANALYSABLE"), "24");
  assert.equal(rowValue(box, "SHARED_FIGURE"), "0");
  assert.match(text(box), /不得相加/);
});

test("產圖數字是從回傳值讀的,不是寫死的 0", () => {
  const doc = makeDom();
  // 如果哪天真的不是 0,畫面必須跟著變 —— 否則它會一直說 0。
  const box = renderSharedSummary(doc, {
    ok: true,
    report: { ...SHARED_OK, eligibility: { EXPLORATORY_PREVIEW: 24, SCIENTIFIC_FIGURE: 2 } },
  });
  assert.equal(rowValue(box, "SHARED_FIGURE"), "2");
});

test("本次分析逐條顯示新發現、已存在、來源關聯、待審查", () => {
  const doc = makeDom();
  const box = renderSessionReport(doc, sessionReport(RAW_RUN));
  assert.equal(rowValue(box, "SESSION_NEW"), "2");
  assert.equal(rowValue(box, "SESSION_KNOWN"), "1");
  assert.equal(rowValue(box, "SESSION_LINKED"), "1");
  assert.equal(rowValue(box, "SESSION_PENDING"), "0");
});

test("學術搜尋結果與證據等級逐條出現,搜尋失敗也是一個結果", () => {
  const doc = makeDom();
  const box = renderSessionReport(doc, sessionReport(RAW_RUN));
  const levels = attr(box, "data-evidence-level").map((n) => n.attributes["data-evidence-level"]);
  assert.deepEqual(levels, ["SOURCE_STATED", "NOT_DECLARED"]);
  const results = attr(box, "data-search-result").map((n) => n.attributes["data-search-result"]);
  assert.deepEqual(results, ["FOUND", "TIMEOUT"]);
  assert.match(text(box), /TIMEOUT/, "搜尋失敗要看得見,不是留白");
});

test("寫入失敗的警告排在數字之前", () => {
  const doc = makeDom();
  const box = renderSessionReport(doc, sessionReport({ ...RAW_RUN, persistError: "D1_ERROR" }));
  const classes = box.children.map((c) => c.className);
  assert.ok(classes.indexOf("kp-persist-failed") < classes.indexOf("kp-row"),
    "先讀到「新增 2」再讀到「寫入失敗」的人已經相信了錯的那件事");
  assert.match(text(box), /沒有被保存/);
});

// ---------------------------------------------------------------------------
// 掛載
// ---------------------------------------------------------------------------

test("面板三塊都在,並標明各自的範圍", () => {
  const doc = makeDom();
  const panel = renderKnowledgePanel(doc, {
    shared: { ok: true, report: SHARED_OK },
    session: sessionReport(RAW_RUN),
    candidates: [],
  });
  const scopes = attr(panel, "data-scope").map((n) => n.attributes["data-scope"]);
  assert.deepEqual(scopes, ["SHARED", "SESSION"]);
  assert.ok(attr(panel, "data-region").some((n) => n.attributes["data-region"] === "EXPLORATORY_PREVIEW"));
});

test("API 位址由頁面指定,不由模組自己決定", () => {
  const doc = makeDom();
  assert.equal(apiBase(doc), "");
  doc.body.setAttribute("data-knowledge-api", "http://127.0.0.1:8787");
  assert.equal(apiBase(doc), "http://127.0.0.1:8787");
});

test("掛載時共享彙總失敗,不應害使用者看不到自己這一次的分析", async () => {
  const doc = makeDom();
  const storage = memoryStorage();
  saveSessionReport(RAW_RUN, storage);

  const fetcher = async (url) => {
    if (url.includes("/report")) return { ok: false, status: 503 };
    return { ok: true, json: async () => ({ status: "OK", candidates: [] }) };
  };
  const panel = await mountKnowledgePanel(doc, fetcher, storage);
  assert.match(text(panel), /讀不到/);
  assert.equal(rowValue(panel, "SESSION_NEW"), "2", "自己的分析仍然看得到");
});

test("候選讀不到時,掛載傳的是原因而不是空清單", async () => {
  const doc = makeDom();
  const fetcher = async (url) => {
    if (url.includes("/candidates")) return { ok: false, status: 503 };
    return { ok: true, json: async () => ({ status: "OK", summary: {}, eligibility: {} }) };
  };
  const panel = await mountKnowledgePanel(doc, fetcher, memoryStorage());
  assert.match(text(panel), /讀不到待審候選/);
  assert.ok(!/沒有人提交過/.test(text(panel)));
});

test("掛載不讀任何全域報告檔案", async () => {
  const doc = makeDom();
  const requested = [];
  const fetcher = async (url) => {
    requested.push(url);
    return { ok: true, json: async () => ({ status: "OK", summary: {}, eligibility: {}, candidates: [] }) };
  };
  await mountKnowledgePanel(doc, fetcher, memoryStorage());
  for (const url of requested) {
    assert.ok(!url.includes("latest-report"),
      `掛載請求了 ${url} —— 單一全域報告檔正是要被移除的機制`);
  }
  assert.deepEqual(requested.map((u) => u.replace(/\?.*/, "")), ["/api/knowledge/report", "/api/knowledge/candidates"]);
});

test("每一個詞彙都有中英兩句,未知詞彙丟錯", () => {
  for (const [code, pair] of Object.entries(PANEL_WORDS)) {
    assert.equal(pair.length, 2, `${code} 需要中英兩句`);
    for (const sentence of pair) assert.ok(sentence.trim().length > 0 && !/^[A-Z_]+$/.test(sentence), `${code} 不是一句話`);
  }
  assert.throws(() => panelWords("NOPE"), RangeError);
});
