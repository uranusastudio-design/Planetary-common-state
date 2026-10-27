/**
 * pcs-knowledge-panel-states.test.mjs — 七種狀態,七種畫面
 *
 * 這一支測的不是「有沒有畫出來」,而是**幾件不同的事有沒有被畫成不同的東西**。
 * 面板這一路上修掉的每一個 bug 都是同一個形狀:兩件不同的事長得一樣。
 *
 *   讀不到    被畫成「沒有候選」
 *   還沒開放  被畫成「讀不到」
 *   讀取中    被畫成空白,而空白被讀成「沒有」
 *   形式相同  被讀成「整個條目等價」
 *
 * 所以每一條測試都有一個配對的否定斷言:不只確認 A 出現,還確認 B 沒有被
 * 當成 A。只斷言正面的那一半,正是上面每一個 bug 當初都通過測試的原因。
 */
import test from "node:test";
import assert from "node:assert/strict";
import {
  renderKnowledgePanel, renderSharedSummary, renderSessionReport,
  renderSubmission, renderLoading, renderVerdict,
} from "./pcs-knowledge-panel-view.js";

/*
 * 這個套件用手寫的假 DOM,不裝 jsdom。保持一致 —— 多一個瀏覽器實作在測試
 * 相依裡,等於多一組只有測試會走到的行為。
 */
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
  return { createElement: make };
}

const doc = makeDom;
const text = (node) => [node._text || "", ...(node.children || []).map(text)].join(" ");
const walk = (node, out = []) => { out.push(node); for (const k of node.children || []) walk(k, out); return out; };
/** 找出帶某個 class 的節點。className 可能有多個字,所以比對的是詞,不是整串。 */
const byClass = (node, cls) => walk(node).filter(
  (n) => String(n.className || "").split(/\s+/).includes(cls));
const one = (node, cls) => byClass(node, cls)[0] ?? null;
const byAttr = (node, name, value) => walk(node).filter(
  (n) => n.attributes?.[name] !== undefined && (value === undefined || n.attributes[name] === value));

// ---------------------------------------------------------------------------
// C · 七種狀態
// ---------------------------------------------------------------------------

test("Loading:讀取中不得長得像空狀態", () => {
  const panel = renderLoading(doc());
  assert.equal(panel.getAttribute("data-state"), "LOADING");
  assert.ok(one(panel, "kp-loading"), "要有讀取中的區塊");
  assert.equal(one(panel, "kp-empty"), null, "讀取中不得出現空狀態的樣式");
  // 螢幕閱讀器要聽得到它變了,否則對它來說畫面就是一直空著。
  assert.equal(one(panel, "kp-loading").getAttribute("aria-live"), "polite");
});

test("Empty:待審區真的沒有候選時,說的是「沒有人提交過」", () => {
  const panel = renderKnowledgePanel(doc(), {
    shared: { ok: true, report: { status: "OK", summary: { candidates: 0 } } },
    session: null, candidates: [], candidatesUnavailable: null,
  });
  assert.equal(panel.getAttribute("data-state"), "READY");
  assert.match(text(panel), /沒有人提交過/);
  assert.doesNotMatch(text(panel), /讀不到待審候選/);
});

test("Backend unavailable:讀不到不得顯示成 0 筆或沒有候選", () => {
  const panel = renderKnowledgePanel(doc(), {
    shared: { ok: false, reason: "TypeError: Failed to fetch" },
    session: null, candidates: [], candidatesUnavailable: "FETCH_FAILED",
  });
  const shared = one(panel, "kp-unavailable");
  assert.ok(shared, "共享彙總要顯示讀不到");
  assert.equal(shared.getAttribute("data-unavailable"), "TypeError: Failed to fetch");
  // 關鍵的否定斷言:讀不到的時候,一個候選數字都不准出現。
  assert.equal((byAttr(panel, "data-count", "SHARED_CANDIDATES")[0] ?? null), null,
    "讀不到時不得畫出候選數,連 0 都不行");
  assert.match(text(panel), /讀不到/);
  assert.doesNotMatch(text(panel), /沒有人提交過/);
});

test("Schema not ready:跟讀不到是兩種畫面", () => {
  const notReady = renderSharedSummary(doc(), { ok: false, reason: "SCHEMA_NOT_READY" });
  const unreadable = renderSharedSummary(doc(), { ok: false, reason: "TypeError: Failed to fetch" });
  assert.ok(one(notReady, "kp-not-ready"), "還沒開放有自己的樣式");
  assert.equal(one(notReady, "kp-unavailable"), null, "還沒開放不是讀不到");
  assert.ok(one(unreadable, "kp-unavailable"));
  assert.equal(one(unreadable, "kp-not-ready"), null);
  assert.match(text(notReady), /還沒有開放/);
  // 重試沒有用的事,不能寫成重試可能有用的樣子。
  assert.match(text(notReady), /沒有東西被寫入/);
});

test("Rate limited:全站與個人是兩句話,而且帶得出可再試的時間", () => {
  const site = renderSubmission(doc(), {
    outcome: "RATE_LIMITED", scope: "SITE", retryAfterSeconds: 1105,
  });
  const you = renderSubmission(doc(), {
    outcome: "RATE_LIMITED", scope: "SUBMITTER", retryAfterSeconds: 42,
  });
  assert.match(text(site), /全站提交量已滿/);
  assert.match(text(you), /你這個時段/);
  assert.doesNotMatch(text(you), /全站/);
  const retryRow = byAttr(site, "data-count", "RETRY_AFTER")[0];
  assert.ok(retryRow, "全站限流要帶出可再試的時間");
  assert.equal(one(retryRow, "kp-value").textContent, "1105s");
});

test("Submission rejected:不得出現任何「已新增」的數字", () => {
  const box = renderSubmission(doc(), {
    outcome: "REFUSED", status: "VALIDATION_FAILED", rejected: [{ reason: "NO_EXPRESSION" }],
  });
  assert.equal(box.getAttribute("data-outcome"), "REFUSED");
  assert.match(text(box), /沒有東西被寫入/);
  assert.equal(one(box, "kp-search-item"), null, "被拒絕時不列任何入庫項目");
  assert.equal(one(box, "kp-submit-ok"), null);
});

test("Submission successful:列出候選 ID 與入庫種類,而且說清楚它不是驗證", () => {
  const box = renderSubmission(doc(), {
    outcome: "ACCEPTED",
    accepted: [
      { expression: "S = k_B ln W", candidateId: "cand_17", admission: "NEW" },
      { expression: "F = -kx", candidateId: "cand_18", admission: "EXISTING_SOURCE_LINKED" },
    ],
    withheld: ["passage", "claim text"],
  });
  assert.equal(byClass(box, "kp-search-item").length, 2);
  assert.equal((byAttr(box, "data-candidate-id", "cand_17")[0] ?? null).getAttribute("data-admission"), "NEW");
  // 成功的那一句必須自己把兩個資格否掉,否則「成功」會被讀成「通過了」。
  assert.match(text(box), /不是驗證/);
  assert.match(text(box), /不是產圖授權/);
  // 被扣住的欄位在成功時也要說 —— 那是承諾,不是只在失敗時才兌現的話。
  assert.match(text(box), /passage/);
});

test("Submission unreachable:連不上與被拒絕是兩句話", () => {
  const box = renderSubmission(doc(), { outcome: "UNAVAILABLE", reason: "Failed to fetch" });
  assert.match(text(box), /連不上/);
  assert.doesNotMatch(text(box), /沒有被接受/);
});

// ---------------------------------------------------------------------------
// B · 科學判定
// ---------------------------------------------------------------------------

test("形式相同絕不被畫成整個條目等價", () => {
  const box = renderVerdict(doc(), {
    formVerdict: "STRING_IDENTICAL",
    entryIdentity: "REQUIRES_REVIEW",
    matchedForm: "R_{\\mu\\nu} - 1/2 R g_{\\mu\\nu} = 8\\pi G T_{\\mu\\nu}",
    entryIdentityBecause: "本條目另外收錄 2 種形式,PCS 沒有裁決過",
    undecidedSiblings: ["R_{\\mu\\nu} - 1/2 R g_{\\mu\\nu} + \\Lambda g_{\\mu\\nu} = 8\\pi G T_{\\mu\\nu}"],
  });
  assert.equal(box.getAttribute("data-form-verdict"), "STRING_IDENTICAL");
  assert.equal(box.getAttribute("data-entry-identity"), "REQUIRES_REVIEW");
  // 形式層級的事實照常說出來 —— 降級不等於把真話藏起來。
  assert.match(text(box), /逐字相同/);
  // 而緊接著的那一句是這整件事的重點。
  assert.match(text(box), /形式相同不等於這個條目收錄的所有形式彼此等價/);
  assert.match(text(box), /尚未裁決/);
  assert.equal(one(box, "kp-siblings").getAttribute("data-undecided-count"), "1");
  assert.ok(one(box, "kp-matched-value"), "要說得出對上的是哪一式");
});

test("四種判定各自有自己的句子,不互相代替", () => {
  const seen = new Map();
  for (const [identity, form] of [
    ["UNCONDITIONAL", "STRING_IDENTICAL"],
    ["CONDITIONAL", "STRING_IDENTICAL"],
    ["REQUIRES_REVIEW", "STRING_IDENTICAL"],
    [null, "UNDECIDABLE"],
  ]) {
    const box = renderVerdict(doc(), { entryIdentity: identity, formVerdict: form });
    seen.set(`${identity}/${form}`, text(box));
  }
  const sentences = [...seen.values()];
  assert.equal(new Set(sentences).size, sentences.length, "四種情況不得畫出相同的句子");
  assert.match(seen.get("CONDITIONAL/STRING_IDENTICAL"), /明確寫出的條件/);
  assert.match(seen.get("null/UNDECIDABLE"), /能力邊界/);
  // 無條件的那一個不該出現那句否定 —— 它那裡沒有要否定的東西。
  assert.doesNotMatch(seen.get("UNCONDITIONAL/STRING_IDENTICAL"), /形式相同不等於/);
});

test("逐條結果會把判定畫進去", () => {
  const box = renderSessionReport(doc(), {
    counts: { newCandidates: 0, alreadyInRegistry: 1 },
    items: [{
      expression: "F = ma", outcome: "ALREADY_IN_REGISTRY",
      formVerdict: "STRING_IDENTICAL", entryIdentity: "CONDITIONAL",
      entryIdentityBecause: "F = dp/dt 是一般式;F = ma 是它在質量固定時的形式",
    }],
  });
  const verdict = one(box, "kp-verdict");
  assert.ok(verdict, "逐條結果要帶判定");
  assert.equal(verdict.getAttribute("data-entry-identity"), "CONDITIONAL");
  assert.match(text(verdict), /質量固定/);
});

// ---------------------------------------------------------------------------
// D · 隱私
// ---------------------------------------------------------------------------

test("提交結果區塊不洩漏原文,只顯示式子", () => {
  const box = renderSubmission(doc(), {
    outcome: "ACCEPTED",
    accepted: [{ expression: "E = mc^2", candidateId: "c1", admission: "NEW" }],
    withheld: ["passage", "claim text", "voice/modality reading"],
  });
  const rendered = text(box);
  assert.match(rendered, /E = mc\^2/);
  // withheld 是**名稱**的清單,不是內容 —— 畫面說「段落沒有被送出」,
  // 不是把段落印出來說它沒有被送出。
  assert.match(rendered, /不會被送出的東西/);
  assert.equal(box.getAttribute("data-outcome"), "ACCEPTED");
});

test("共享彙總帶個別內容時整塊拒畫,這一點沒有被新狀態繞過", () => {
  const box = renderSharedSummary(doc(), {
    ok: true,
    report: { status: "OK", summary: { candidates: 3 }, items: [{ expression: "F = ma" }] },
  });
  assert.ok(one(box, "kp-refused"), "要拒畫");
  assert.doesNotMatch(text(box), /F = ma/, "拒畫就不得把那條式子畫出來");
  assert.equal((byAttr(box, "data-count", "SHARED_CANDIDATES")[0] ?? null), null,
    "拒畫時連數字都不畫 —— 那份回應整個不可信");
});

/*
 * 拒絕理由。
 *
 * 後端每一筆 rejected 都帶 reason,超長的那種還帶 length 與 limit,而畫面
 * 原本只說「沒有任何一條被接受」。這幾條釘住的是:理由要出現、數字要出現、
 * 部分拒絕不得被成功的那一半蓋掉。
 */

test("全部被拒時,畫面要說出是哪一條規則擋的,連同後端給的數字", () => {
  const box = renderSubmission(doc(), {
    outcome: "NOTHING_ACCEPTED",
    accepted: [],
    rejected: [{ expression: "E = " + "x".repeat(2400), reason: "EXPRESSION_TOO_LONG", length: 2404, limit: 2000 }],
    withheld: ["passage"],
  });
  assert.match(text(box), /表示式太長/, "沒有說出擋它的規則");
  assert.match(text(box), /2404 \/ 2000/, "沒有說出後端給的數字");
  assert.equal(byAttr(box, "data-rejection", "EXPRESSION_TOO_LONG").length, 1);
});

test("部分接受時,被擋的那些不得被成功的那一半蓋掉", () => {
  const box = renderSubmission(doc(), {
    outcome: "ACCEPTED",
    accepted: [{ expression: "F = ma", candidateId: "PCS-CAND-000001", admission: "NEW" }],
    rejected: [{ expression: "", reason: "EMPTY_EXPRESSION" }],
    withheld: [],
  });
  assert.match(text(box), /PCS-CAND-000001|F = ma/, "接受的那一條不見了");
  assert.match(text(box), /表示式是空的/, "被擋的那一條安靜消失了");
});

test("後端給了這個版本不認得的理由,照原樣說出來,不假裝看得懂", () => {
  const box = renderSubmission(doc(), {
    outcome: "NOTHING_ACCEPTED", accepted: [],
    rejected: [{ expression: "x = y", reason: "SOME_FUTURE_RULE" }], withheld: [],
  });
  assert.match(text(box), /還不認得的理由/);
  assert.match(text(box), /SOME_FUTURE_RULE/, "原始代碼沒有被保留下來");
});
