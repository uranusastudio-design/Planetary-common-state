/**
 * 探索性預覽視圖。
 *
 * 這組測試的問題不是「有沒有畫出來」,而是「畫出來的東西會不會被誤讀成科學
 * 結論」。所以斷言幾乎都在查四件事:標籤在不在最前面、來源與定位有沒有一起
 * 出現、兩個資格有沒有分開、以及自相矛盾的紀錄有沒有被拒畫。
 */
import test from "node:test";
import assert from "node:assert/strict";

import {
  PREVIEW_WORDS, hasPreviewWords, previewWords, refusalFor,
  renderCandidate, renderEligibilityRows, renderExploratoryPreview, loadCandidates,
} from "./pcs-exploratory-preview-view.js";
import { eligibilityOf, USE } from "./pcs-formula-eligibility.js";

// 最小 DOM:這個視圖只需要建立元素、設屬性、附加子節點。
function makeDom() {
  const make = (tag) => ({
    tagName: tag.toUpperCase(), children: [], attributes: {}, className: "",
    _text: "",
    append(...kids) { kids.forEach((k) => this.children.push(typeof k === "string" ? { _text: k, children: [], attributes: {} } : k)); },
    setAttribute(k, v) { this.attributes[k] = v; },
    getAttribute(k) { return this.attributes[k]; },
    set textContent(v) { this._text = String(v); },
    get textContent() { return this._text; },
  });
  return { createElement: make };
}
const doc = makeDom();

const text = (node) => [node._text || "", ...(node.children || []).map(text)].join(" ");
const walk = (node, out = []) => {
  out.push(node);
  for (const kid of node.children || []) walk(kid, out);
  return out;
};
const findAll = (node, attribute) => walk(node).filter((n) => n.attributes?.[attribute] !== undefined);
const attrOf = (node, attribute) => findAll(node, attribute)[0]?.attributes?.[attribute];

const candidate = (overrides = {}) => ({
  id: "PCS-CAND-000044",
  formKey: "fba77d65113c4427",
  expression: "F = m a",
  normalisedForm: "f=ma",
  reviewState: "PENDING_HUMAN_REVIEW",
  sources: [{ documentId: "doi:10.1103/PhysRev.47.777", documentTitle: "A paper", page: 3, spanId: "p3-eq2", locatorPrecision: "EQUATION_NUMBER" }],
  conditions: null,
  heldSeparateBecause: null,
  verifiedByHuman: false,
  grantsFigureAuthorization: false,
  isCanonical: false,
  eligibility: {
    [USE.EXPLORATORY_PREVIEW]: { allowed: true, mustLabel: true, label: "未驗證候選 · 僅供探索 · 不是 PCS 的科學結論", requiresSourceAndAssumptions: true, isolated: true },
    [USE.SCIENTIFIC_FIGURE]: { allowed: false, blockers: ["這條還在待審候選區,沒有經過人工核對"], why: "這條還在待審候選區,沒有經過人工核對" },
  },
  ...overrides,
});

// ---------------------------------------------------------------------------
// 規則 1:標籤是第一個元素
// ---------------------------------------------------------------------------

test("探索性標籤是卡片的第一個子元素,不是角落的小字", () => {
  const card = renderCandidate(doc, candidate());
  assert.equal(card.children[0].attributes["data-banner"], "EXPLORATORY_PREVIEW");
  assert.match(card.children[0].textContent, /未經人工核對/);
  assert.match(card.children[0].textContent, /not human-checked/);
  // 標籤出現在式子之前。
  const order = card.children.map((c) => c.className);
  assert.ok(order.indexOf("xp-banner") < order.indexOf("xp-expression"));
});

test("卡片在屬性上宣告自己是隔離的探索性預覽", () => {
  const card = renderCandidate(doc, candidate());
  assert.equal(card.attributes["data-isolated"], "true");
  assert.equal(card.attributes["data-exploratory"], "true");
  assert.equal(card.attributes["data-review-state"], "PENDING_HUMAN_REVIEW");
});

// ---------------------------------------------------------------------------
// 規則 2:來源與定位
// ---------------------------------------------------------------------------

test("每一張卡片都帶來源與定位", () => {
  const card = renderCandidate(doc, candidate());
  const sources = findAll(card, "data-document-id");
  assert.equal(sources.length, 1);
  assert.equal(sources[0].attributes["data-locator-precision"], "EQUATION_NUMBER");
  assert.match(text(card), /p\.3/);
  assert.match(text(card), /p3-eq2/);
});

test("章節級定位要說出它指不到哪一式", () => {
  const card = renderCandidate(doc, candidate({
    sources: [{ documentId: "doi:x", page: 3, locatorPrecision: "SECTION" }],
  }));
  assert.match(text(card), /章節級定位/);
  assert.match(text(card), /not enough to name the equation/);
});

test("式號級定位不加那句話,否則每一條都在道歉", () => {
  const card = renderCandidate(doc, candidate());
  assert.ok(!/章節級定位/.test(text(card)));
});

test("沒有來源的候選拒畫,而不是畫成「來源未知」", () => {
  for (const sources of [[], [{ documentTitle: "no id" }], null]) {
    const card = renderCandidate(doc, candidate({ sources }));
    assert.equal(card.attributes["data-refused"], "REFUSED_NO_SOURCE");
    assert.ok(!/F = m a/.test(text(card)), "式子本身也不該出現");
  }
});

// ---------------------------------------------------------------------------
// 規則 3:兩個資格分開
// ---------------------------------------------------------------------------

test("兩個資格各一行,各自帶 data-use,中間沒有總結", () => {
  const rows = renderEligibilityRows(doc, candidate().eligibility);
  const uses = findAll(rows, "data-use").map((n) => n.attributes["data-use"]);
  assert.deepEqual(uses, [USE.EXPLORATORY_PREVIEW, USE.SCIENTIFIC_FIGURE]);

  const allowed = findAll(rows, "data-allowed").map((n) => n.attributes["data-allowed"]);
  assert.deepEqual(allowed, ["true", "false"]);
  assert.match(text(rows), /兩個答案,不能互相推定/);
});

test("視圖不自己重算資格,而是用上游給的那一份", () => {
  // 上游說不可以探索,畫面就說不可以 —— 即使這條看起來跟上一條一樣。
  const rows = renderEligibilityRows(doc, {
    [USE.EXPLORATORY_PREVIEW]: { allowed: false },
    [USE.SCIENTIFIC_FIGURE]: { allowed: false },
  });
  const allowed = findAll(rows, "data-allowed").map((n) => n.attributes["data-allowed"]);
  assert.deepEqual(allowed, ["false", "false"]);
});

test("缺少 eligibility 時兩行都是不可以,而不是預設可以", () => {
  const rows = renderEligibilityRows(doc, undefined);
  const allowed = findAll(rows, "data-allowed").map((n) => n.attributes["data-allowed"]);
  assert.deepEqual(allowed, ["false", "false"]);
});

test("逐條資格與 pcs-formula-eligibility.js 的判斷一致", () => {
  const record = { id: "PCS-CAND-000044", isCanonical: false, reviewState: "PENDING_HUMAN_REVIEW", verification_status: null };
  const computed = eligibilityOf(record);
  const rows = renderEligibilityRows(doc, computed);
  const allowed = findAll(rows, "data-allowed").map((n) => n.attributes["data-allowed"]);
  assert.deepEqual(allowed, ["true", "false"], "待審候選:可探索、不可產圖");
});

// ---------------------------------------------------------------------------
// 規則 4:自相矛盾拒畫
// ---------------------------------------------------------------------------

test("待審候選宣稱已獲產圖授權時,整張卡片拒畫", () => {
  for (const contradiction of [{ grantsFigureAuthorization: true }, { isCanonical: true }]) {
    const broken = candidate(contradiction);
    assert.equal(refusalFor(broken), "REFUSED_CONTRADICTORY");
    const card = renderCandidate(doc, broken);
    assert.equal(card.attributes["data-refused"], "REFUSED_CONTRADICTORY");
    assert.match(text(card), /自相矛盾/);
    assert.ok(!/F = m a/.test(text(card)), "矛盾的紀錄連式子都不顯示");
  }
});

test("一張矛盾的卡片不會讓同一批的其他卡片消失", () => {
  const view = renderExploratoryPreview(doc, {
    candidates: [candidate(), candidate({ id: "PCS-CAND-000045", grantsFigureAuthorization: true })],
  });
  const cards = findAll(view, "data-candidate-id");
  assert.equal(cards.length, 2);
  assert.equal(cards.filter((c) => c.attributes["data-refused"]).length, 1);
});

// ---------------------------------------------------------------------------
// 條件與假設
// ---------------------------------------------------------------------------

test("未宣告條件要說「未宣告不等於沒有條件」", () => {
  const card = renderCandidate(doc, candidate({ conditions: null }));
  const box = findAll(card, "data-conditions")[0];
  assert.equal(box.attributes["data-conditions"], "NOT_DECLARED");
  assert.match(text(card), /未宣告不等於沒有條件/);
  assert.match(text(card), /undeclared is not the same as none/);
});

test("已宣告的條件逐欄列出", () => {
  const card = renderCandidate(doc, candidate({
    conditions: { applicableConditions: "質量固定", quantitiesAndUnits: "N, kg, m/s²" },
  }));
  const box = findAll(card, "data-conditions")[0];
  assert.equal(box.attributes["data-conditions"], "DECLARED");
  assert.match(text(card), /質量固定/);
  const fields = findAll(card, "data-condition-field").map((n) => n.attributes["data-condition-field"]);
  assert.deepEqual(fields.sort(), ["applicableConditions", "quantitiesAndUnits"]);
});

test("被單獨留下來給人判的理由會顯示出來", () => {
  const card = renderCandidate(doc, candidate({ heldSeparateBecause: "只有形狀相符,沒有任何一式構成身分證據" }));
  const held = findAll(card, "data-held")[0];
  assert.equal(held.attributes["data-held"], "HELD_SEPARATE_FOR_REVIEW");
  assert.match(text(card), /沒有任何一式構成身分證據/);
});

// ---------------------------------------------------------------------------
// 空的與讀不到
// ---------------------------------------------------------------------------

test("沒有候選時說「沒有人提交過」,不顯示 0", () => {
  const view = renderExploratoryPreview(doc, { candidates: [] });
  assert.match(text(view), /沒有人提交過/);
  assert.match(text(view), /not the same as having searched and found nothing/);
  assert.equal(view.attributes["data-candidate-count"], "0");
});

test("讀不到候選與沒有候選必須畫成兩件事", () => {
  // 在真瀏覽器裡把 Worker 停掉時抓到的:掛載層把失敗壓成 [],結果後端掛掉
  // 的畫面寫著「沒有人提交過」。
  const unreadable = renderExploratoryPreview(doc, { candidates: [], unavailableReason: "Failed to fetch" });
  assert.match(text(unreadable), /讀不到待審候選/);
  assert.ok(!/沒有人提交過/.test(text(unreadable)), "讀不到時不得說沒有人提交過");
  assert.equal(attrOf(unreadable, "data-unavailable"), "Failed to fetch");
  assert.equal(unreadable.attributes["data-candidate-count"], undefined,
    "讀不到時不得宣告一個候選數,連 0 都不行");

  const empty = renderExploratoryPreview(doc, { candidates: [] });
  assert.equal(empty.attributes["data-unavailable"], undefined);
  assert.equal(empty.attributes["data-candidate-count"], "0");
});

test("讀不到候選時回報讀不到,不回空清單", async () => {
  const http500 = await loadCandidates(async () => ({ ok: false, status: 500 }));
  assert.equal(http500.ok, false);
  assert.equal(http500.reason, "HTTP 500");
  assert.equal(http500.candidates, undefined, "沒有候選清單可以被誤用");

  const notReady = await loadCandidates(async () => ({ ok: true, json: async () => ({ status: "SCHEMA_NOT_READY" }) }));
  assert.equal(notReady.ok, false);
  assert.equal(notReady.reason, "SCHEMA_NOT_READY");

  const threw = await loadCandidates(async () => { throw new Error("offline"); });
  assert.equal(threw.ok, false);
  assert.match(threw.reason, /offline/);

  const fine = await loadCandidates(async () => ({ ok: true, json: async () => ({ status: "OK", candidates: [candidate()] }) }));
  assert.equal(fine.ok, true);
  assert.equal(fine.candidates.length, 1);
});

// ---------------------------------------------------------------------------
// 詞彙層
// ---------------------------------------------------------------------------

test("每一個詞彙都有中英兩句,沒有半空的", () => {
  for (const [code, pair] of Object.entries(PREVIEW_WORDS)) {
    assert.equal(pair.length, 2, `${code} 需要中英兩句`);
    for (const sentence of pair) {
      assert.ok(sentence.trim().length > 0, `${code} 有一邊是空的`);
      assert.ok(!/^[A-Z_]+$/.test(sentence), `${code} 的內容是識別碼,不是一句話`);
    }
  }
});

test("未知詞彙丟錯,而不是把識別碼端到使用者面前", () => {
  assert.equal(hasPreviewWords("EXPLORATORY_BANNER"), true);
  assert.equal(hasPreviewWords("NO_SUCH_CODE"), false);
  assert.throws(() => previewWords("NO_SUCH_CODE"), RangeError);
});

test("畫面上沒有裸的識別碼", () => {
  const card = renderCandidate(doc, candidate());
  const shown = text(card);
  for (const identifier of ["EXPLORATORY_PREVIEW", "SCIENTIFIC_FIGURE", "PENDING_HUMAN_REVIEW", "EQUATION_NUMBER"]) {
    assert.ok(!shown.includes(identifier), `${identifier} 出現在畫面文字裡,它只該在 data-* 上`);
  }
  // 但它們確實在屬性上。
  assert.equal(card.attributes["data-review-state"], "PENDING_HUMAN_REVIEW");
});
