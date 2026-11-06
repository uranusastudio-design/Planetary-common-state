/**
 * Paper Analysis · the workbench, and the one thing it must never let slide.
 *
 * Eight modules sat tested and unreachable. The risk in finally giving them
 * a page is that a pasted line starts reading like something PCS found in a
 * paper. Most of these tests are about that.
 */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { deployedGraph } from "./stamp-scene-imports.mjs";

import {
  PAPER_WORKBENCH_SPEC, SPAN_ORIGIN, CAPABILITIES,
  analysePassage, readVoiceAndModality,
} from "./pcs-paper-workbench.js";
import { paint, mountPaperAnalysis } from "./pcs-paper-analysis-view.js";
import { POLARITY, MODALITY } from "./pcs-paper-claims.js";
import { VOICE } from "./pcs-paper-structure.js";
import { INTEGRITY } from "./pcs-paper-evidence.js";
import { bilingual, hasWords, capabilityWords } from "./pcs-human-words.js";

function stubPage() {
  const nodes = {};
  const make = () => {
    const n = {
      children: [], attributes: {}, _text: "", _html: "", value: "", _on: {},
      append(...k) { k.forEach((x) => n.children.push(x)); },
      appendChild(x) { n.children.push(x); return x; },
      addEventListener(t, fn) { n._on[t] = fn; },
      click() { n._on.click?.({ type: "click" }); },
      setAttribute(k, v) { n.attributes[k] = v; },
      getAttribute(k) { return n.attributes[k] ?? null; },
      set textContent(v) { n._text = String(v); n.children = []; },
      get textContent() { return n._text; },
      set innerHTML(v) { n._html = String(v); n.children = []; },
      get innerHTML() { return n._html; },
    };
    return n;
  };
  for (const id of ["pa-doc", "pa-page", "pa-passage", "pa-formula", "pa-number",
    "pa-analyse", "pa-reset", "pa-line", "pa-rows", "pa-axes", "pa-caps"]) {
    nodes[id] = make();
  }
  return { nodes, doc: { createElement: make, getElementById: (id) => nodes[id] ?? null, readyState: "complete", addEventListener() {} } };
}

const statesOf = (el) => {
  const out = [];
  const walk = (n) => {
    if (!n) return;
    const c = n.attributes?.["data-state"];
    if (c) out.push(c);
    (n.children || []).forEach(walk);
  };
  walk(el);
  return out;
};

const textOf = (n) => (n?._text ? `${n._text}\n` : "") + (n?.children || []).map(textOf).join("");

/* ---------------- the thing that must not slide ---------------- */

test("a pasted line is USER_ASSERTED and never counts as extracted", () => {
  const r = analysePassage({ documentId: "v3.0", passage: "The flow is smooth.", page: "24" });
  assert.equal(r.spanOrigin, SPAN_ORIGIN.USER_ASSERTED);
  assert.equal(r.spanIsExtracted, false);
  assert.match(r.spanId, /^user_asserted:/);
  assert.equal(PAPER_WORKBENCH_SPEC.extractsPdf, false);
  assert.match(r.line, /貼進來的一段不是從論文抽出來的一段/);
  assert.ok(!/\b[A-Z][A-Z0-9]*_[A-Z0-9_]+\b/.test(r.line),
    `the summary line still names an identifier: ${r.line}`);
});

test("the span origin is the first thing the page prints, in both languages", () => {
  const { doc, nodes } = stubPage();
  const written = paint(doc, analysePassage({ documentId: "v3.0", passage: "x" }));
  assert.match(written.rows[0], /這段從哪來/);
  const text = textOf(nodes["pa-rows"]);
  assert.match(text, /這段文字是你貼的/);
  assert.match(text, /You pasted this text/);
  assert.match(text, /PCS 沒有打開過這篇論文/);
  assert.ok(!text.includes("USER_ASSERTED"), "the identifier belongs in data-state, not on screen");
  assert.equal(statesOf(nodes["pa-rows"])[0], "USER_ASSERTED", "and it is in the data");
});

test("no state reaches this page without a sentence in both languages", () => {
  const { doc, nodes } = stubPage();
  paint(doc, analysePassage({
    documentId: "v3.0", passage: "We conjecture that it does not blow up.", formula: "a = b",
  }));
  const codes = statesOf(nodes["pa-rows"]);
  assert.ok(codes.length >= 6, `expected several states, got ${codes.join(", ")}`);
  const text = textOf(nodes["pa-rows"]);
  for (const c of codes) {
    assert.ok(hasWords(c), `${c} has no entry in pcs-human-words.js`);
    const w = bilingual(c);
    assert.ok(text.includes(w.zh), `${c}: missing its Chinese sentence`);
    assert.ok(text.includes(w.en), `${c}: missing its English sentence`);
  }
});

test("no documentId means no analysis, and PCS does not invent one", () => {
  const r = analysePassage({ passage: "The flow is smooth." });
  assert.equal(r.ready, false);
  assert.equal(r.reason, "NO_DOCUMENT_ID");
  assert.match(r.line, /PCS 不會替它捏一個/);
  assert.equal(r.documentId, undefined);
});

test("nothing pasted is its own state, not an error about the paper", () => {
  const r = analysePassage({ documentId: "v3.0" });
  assert.equal(r.ready, false);
  assert.equal(r.reason, "NOTHING_PASTED");
});

/* ---------------- the two axes ---------------- */

test("a user-asserted span never reports PCS as having extracted anything", () => {
  /*
   * This fired on the real page: the span said USER_ASSERTED and the
   * pipeline axis said EXTRACTED, because formulaInspection reports
   * EXTRACTED whenever an expression exists — including one a human pasted.
   * The page was contradicting itself about the one thing it is for.
   */
  const r = analysePassage({ documentId: "v3.0", formula: "a = b", passage: "x" });
  assert.equal(r.spanOrigin, SPAN_ORIGIN.USER_ASSERTED);
  assert.equal(r.axes.pcsPipeline, "NOT_EXTRACTED");
  assert.equal(r.axes.pcsExtractedNothing, true);
  // the inspection's own field is untouched and still says what it means
  assert.equal(r.inspection.extractionStatus, "EXTRACTED",
    "the module's own field answers a different question and is not rewritten");
});

test("the two axes are reported separately and marked unmerged", () => {
  const r = analysePassage({ documentId: "v3.0", passage: "The flow is smooth.", formula: "a = b" });
  assert.equal(r.axes.merged, false);
  assert.equal(r.axes.sourceAttributionSettled, false);
  assert.ok(r.axes.sourceAttribution);
  assert.ok(r.axes.pcsPipeline);
  assert.notEqual(r.axes.sourceAttribution, r.axes.pcsPipeline);
});

test("without extraction there is no source attribution to give", () => {
  const r = analysePassage({ documentId: "v3.0", passage: "The flow is smooth." });
  assert.equal(r.evidence.source.attribution, "NOT_SETTLED");
  assert.equal(r.evidence.source.refusedBecause, "PA_INCOMPLETE");
  assert.equal(r.evidence.source.sourceBlamed, false, "PCS not finishing is not the paper's fault");
  // and PCS claims no integrity pass for something it never drew
  assert.equal(r.evidence.representation.verdict, INTEGRITY.NOT_APPLICABLE);
  assert.equal(r.evidence.representation.assumedPass, false);
  assert.equal(r.evidence.axesIndependent, true);
});

/* ---------------- shallow reading, reported as shallow ---------------- */

test("polarity reads negation in both languages and says the method is shallow", () => {
  const neg = readVoiceAndModality("The solution does not blow up.");
  assert.equal(neg.polarity, POLARITY.NEGATED);
  assert.equal(readVoiceAndModality("解不會爆破").polarity, POLARITY.NEGATED);
  assert.equal(readVoiceAndModality("The solution is smooth.").polarity, POLARITY.AFFIRMED);
  assert.equal(neg.isUnderstanding, false);
  assert.match(neg.method, /surface patterns/);
});

test("modality separates conjecture, condition, hedge and plain assertion", () => {
  assert.equal(readVoiceAndModality("We conjecture that X.").modality, MODALITY.CONJECTURED);
  assert.equal(readVoiceAndModality("If X then Y.").modality, MODALITY.CONDITIONAL);
  assert.equal(readVoiceAndModality("This may hold.").modality, MODALITY.HEDGED);
  assert.equal(readVoiceAndModality("This holds.").modality, MODALITY.ASSERTED);
});

test("an empty passage is UNDETERMINED on both, not a default", () => {
  const r = readVoiceAndModality("");
  assert.equal(r.polarity, POLARITY.UNDETERMINED);
  assert.equal(r.modality, MODALITY.UNDETERMINED);
  assert.equal(r.voice, VOICE.UNDETERMINED);
});

test("a quoted passage is not recorded as the author's own voice", () => {
  assert.equal(readVoiceAndModality('"the result is sharp"').voice, VOICE.QUOTED);
  assert.equal(readVoiceAndModality("根據 Smith 的說法").voice, VOICE.QUOTED);
});

/* ---------------- the formula, and what was not checked ---------------- */

test("a formula inspection lists every check PCS did not make", () => {
  const r = analysePassage({ documentId: "v3.0", formula: "∂u/∂t = ν∇²u", formulaNumber: "5.8" });
  const open = r.inspection.open ?? r.inspection.openQuestions ?? [];
  assert.equal(open.length, 3);
  const subjects = open.map((q) => q.subject).sort();
  assert.deepEqual(subjects, ["ASSUMPTION_STATED", "DIMENSIONS", "SYMBOL_DEFINED"]);
  for (const q of open) assert.ok(q.why && q.why.length > 5, q.subject);
});

test("the formula number is kept, and its absence is said rather than filled", () => {
  const withNum = analysePassage({ documentId: "v3.0", formula: "a = b", formulaNumber: "5.8" });
  // the number is itself a block, so the text is where the digits are
  assert.equal(withNum.formula.number.text, "5.8");
  assert.equal(withNum.formula.number.blockKind, "FORMULA_NUMBER");
  assert.equal(withNum.formula.numberStated, true);
  assert.equal(withNum.formula.formula.text, "a = b");
  const without = analysePassage({ documentId: "v3.0", formula: "a = b" });
  assert.equal(without.formula.number, null);
  assert.equal(without.formula.numberStated, false);
});

/* ---------------- capabilities shown as they are ---------------- */

test("PDF extraction is shown as UNSUPPORTED and binding as PENDING, neither hidden", () => {
  const byId = Object.fromEntries(CAPABILITIES.map((c) => [c.id, c]));
  assert.equal(byId.PDF_EXTRACTION.state, "UNSUPPORTED");
  assert.match(byId.PDF_EXTRACTION.detail, /永遠算你貼的/);
  assert.match(byId.PDF_EXTRACTION.detail, /never read out of the paper/);
  assert.equal(byId.BINDING.state, "PENDING");
  assert.match(byId.BINDING.detail, /手動輸入身分那條裁定/);
  assert.match(byId.BINDING.detail, /manual-input identity ruling/);
  assert.equal(CAPABILITIES.filter((c) => c.state === "AVAILABLE").length, 5);
});

/* ---------------- the page ---------------- */

test("頁面的 script:view 帶部署 token,面板掛載在閉包內", () => {
  /*
   * 這條測試原本釘的是另一個結構,而且它自己寫了債什麼時候清:
   *
   *   「this token is debt that clears the next time the closure is
   *     re-minted deliberately」
   *
   * 2026-10-29 清掉了。paper-analysis.html 改載 pcs-knowledge-panel-mount.js,
   * 而那一支成為 Paper Analysis 樹的第二個根(stamp-scene-imports.mjs 的
   * PAPER_PANEL_ROOT),所以它與它整條鏈都進了部署閉包 —— 不再需要手寫
   * token,也不再需要用凍結基準代管。舊的報告掛載與視圖以一筆退役紀錄
   * 留在 frozen-assets.json 裡繼續被雜湊檢查。
   *
   * 沒有重鑄全站 token:scene-import-tokens 的守衛只涵蓋 primitive scene
   * 的閉包,不涵蓋 Paper 樹,所以那條路沒有被動到,Deep Space 那一線也沒有
   * 被牽連。
   */
  const html = fs.readFileSync("paper-analysis.html", "utf8");
  const scripts = [...html.matchAll(/<script[^>]*src="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(scripts.length, 2, scripts.join(", "));

  const manifest = JSON.parse(fs.readFileSync("deploy-cache-tokens.json", "utf8"));
  const deployToken = manifest["pcs-primitive-scene.js"].token;

  const view = /^\.\/pcs-paper-analysis-view\.js\?v=([A-Za-z0-9._-]+)$/.exec(scripts[0]);
  assert.ok(view, scripts[0]);
  assert.equal(view[1], deployToken);

  // 面板掛載在閉包內,所以不帶手寫 token —— 帶了反而是退步。
  assert.equal(scripts[1], "./pcs-knowledge-panel-mount.js", scripts[1]);

  const closure = new Set(deployedGraph().map((f) => f.split("/").pop()));
  assert.ok(closure.has("pcs-knowledge-panel-mount.js"), "面板掛載不在部署閉包裡");
  for (const f of ["pcs-knowledge-panel-view.js", "pcs-knowledge-session.js",
                   "pcs-submit-controller.js", "pcs-exploratory-preview-view.js"]) {
    assert.ok(closure.has(f), `${f} 不在部署閉包裡`);
  }

  // 面板樣式也要被頁面載到,否則面板會以無樣式的形態上線。
  assert.match(html, /<link[^>]*href="\.\/pcs-knowledge-panel\.css"/, "面板樣式沒有被載入");

  // 舊的兩支以退役紀錄留在凍結清單裡,仍然每次被雜湊檢查。
  const frozen = JSON.parse(fs.readFileSync("frozen-assets.json", "utf8"));
  assert.ok(frozen.assets["pcs-knowledge-report-mount.js"], "退役的檔案離開了凍結清單");
  assert.ok(frozen.assets["pcs-knowledge-report-view.js"]);
  const retired = (frozen.retirements ?? []).flatMap((e) => e.files ?? []);
  assert.ok(retired.includes("pcs-knowledge-report-mount.js"), "舊掛載沒有退役紀錄");
});

test("every paper module the workbench reaches is imported under that same token", () => {
  const manifest = JSON.parse(fs.readFileSync("deploy-cache-tokens.json", "utf8"));
  const token = manifest["pcs-primitive-scene.js"].token;
  for (const f of ["pcs-paper-workbench.js", "pcs-paper-analysis-view.js"]) {
    const body = fs.readFileSync(f, "utf8");
    const imports = [...body.matchAll(/from\s+"\.\/([A-Za-z0-9._-]+\.js)(\?v=([A-Za-z0-9._-]+))?"/g)];
    assert.ok(imports.length > 0, f);
    for (const m of imports) assert.equal(m[3], token, `${f} imports ${m[1]} under ${m[3] ?? "no token"}`);
  }
});

test("index.html links the page and says a pasted line is not an extracted span", () => {
  const html = fs.readFileSync("index.html", "utf8");
  assert.match(html, /href="\.\/paper-analysis\.html"/);
  assert.match(html, /A pasted line is not an extracted span/);
});

test("mounting writes the rows, the two axes and the capability list", () => {
  const { doc, nodes } = stubPage();
  const ctl = mountPaperAnalysis(doc);
  assert.ok(ctl);
  nodes["pa-doc"].value = "v3.0";
  nodes["pa-passage"].value = "We conjecture the flow does not blow up.";
  nodes["pa-formula"].value = "∂u/∂t = ν∇²u";
  nodes["pa-analyse"].click();
  const text = textOf(nodes["pa-rows"]);
  assert.match(text, /這段文字是你貼的/);
  assert.match(text, /這句話是否定的/);
  assert.match(text, /作者說這是猜想/);
  assert.match(text, /The authors call this a conjecture/);
  assert.deepEqual(statesOf(nodes["pa-rows"]).slice(0, 2), ["USER_ASSERTED", "BODY"]);
  assert.equal(nodes["pa-axes"].children.length, 4);
  assert.equal(nodes["pa-caps"].children.length, CAPABILITIES.length);
  // The capability states say it in words too; the code stays off the screen.
  const caps = textOf(nodes["pa-caps"]);
  assert.match(caps, /不支援 \/ Not supported/);
  assert.match(caps, /可以用 \/ Available/);
  assert.match(caps, /還不能用 \/ Not available yet/);
  assert.ok(!/\bUNSUPPORTED\b/.test(caps), "the identifier is not the label");
  assert.match(caps, /不是還沒做 · 是目前做不到/);
});

test("reset clears the fields and goes back to the not-ready state", () => {
  const { doc, nodes } = stubPage();
  const ctl = mountPaperAnalysis(doc);
  nodes["pa-doc"].value = "v3.0";
  nodes["pa-passage"].value = "x";
  nodes["pa-analyse"].click();
  nodes["pa-reset"].click();
  assert.equal(nodes["pa-doc"].value, "");
  assert.match(textOf(nodes["pa-rows"]), /這段還不能分析/);
  assert.match(textOf(nodes["pa-rows"]), /PCS 不會替它捏一個/);
});

test("the workbench does not reuse MPLI's origins or invent a source attribution", () => {
  const r = analysePassage({ documentId: "v3.0", passage: "The flow is smooth." });
  const text = JSON.stringify(r);
  assert.ok(!text.includes("USER_PROVIDED_EXPRESSION"), "that is MPLI's vocabulary, not this one");
  // The attribution itself must not be one of the five; the word appears in
  // the capability list, which is a description of what the page refuses.
  assert.notEqual(r.evidence.source.attribution, "SOURCE_SILENT");
  assert.equal(r.evidence.source.attribution, "NOT_SETTLED");
});

test("the component injects its own style instead of borrowing the Explorer's", () => {
  /*
   * Found by walking the page: every annotation ran into the value before
   * it — "BODYvoice AUTHORS" — because .fx-whose lives in the Explorer's
   * injected stylesheet and this page does not load that module.
   */
  const src = fs.readFileSync("pcs-paper-analysis-view.js", "utf8");
  assert.match(src, /\.pa-row \.fx-whose \{ display: block/);
  // and the label stacks by default, becoming a column only where there is room
  assert.match(src, /@media \(min-width: 1100px\)/);
  const beforeMedia = src.slice(0, src.indexOf("@media"));
  assert.ok(!/\.pa-row \{[^}]*grid-template-columns/.test(beforeMedia),
    "a fixed label column by default wrapped the values eight characters at a time");
  const { doc, nodes } = stubPage();
  const head = { children: [], append(...k) { k.forEach((x) => head.children.push(x)); } };
  doc.head = head;
  doc.getElementById = (id) => (id === "pcs-paper-analysis-style" ? null : (nodes[id] ?? null));
  paint(doc, analysePassage({ documentId: "v3.0", passage: "x" }));
  assert.equal(head.children.length, 1, "the style must be injected once");
  assert.match(head.children[0].textContent, /fx-whose/);
});

test("every capability state has words, and UNSUPPORTED's two senses stay apart", () => {
  /*
   * UNSUPPORTED means two different things in this codebase: "outside what
   * Lean supports" and "this connection cannot be made". They are different
   * sentences, and capabilityWords is where the right one is chosen.
   */
  for (const c of CAPABILITIES) {
    const w = capabilityWords(c.state);
    assert.ok(w.zh && w.en, c.id);
    assert.notEqual(w.zh, c.state);
  }
  assert.equal(capabilityWords("UNSUPPORTED").code, "CAPABILITY_UNSUPPORTED");
  assert.notEqual(bilingual("UNSUPPORTED").zh, capabilityWords("UNSUPPORTED").zh);
});

test("no capability description names an identifier", () => {
  /*
   * One of them used to read "a pasted line is USER_ASSERTED, never an
   * extracted span". The rows had been converted to sentences and this
   * column had not, so the identifiers were still on screen one panel over.
   */
  for (const c of CAPABILITIES) {
    for (const field of ["label", "detail"]) {
      assert.ok(!/\b[A-Z][A-Z0-9]*_[A-Z0-9_]+\b/.test(c[field]),
        `${c.id}.${field} still names an identifier: ${c[field]}`);
    }
    assert.match(c.label, /[一-鿿]/, `${c.id} has no Chinese label`);
    assert.match(c.detail, /[一-鿿]/, `${c.id} has no Chinese detail`);
  }
});

test("the page itself does not name an identifier anywhere a reader can see", () => {
  /*
   * Walking the page turned up three leaks the row conversion had missed:
   * the header text I wrote by hand said USER_ASSERTED, and the list of
   * checks printed SYMBOL_DEFINED and ASSUMPTION_STATED. Row-by-row
   * conversion is not the same as the page being readable.
   */
  const html = fs.readFileSync("paper-analysis.html", "utf8");
  const visible = html.replace(/<script[\s\S]*?<\/script>/g, "")
    .replace(/<style[\s\S]*?<\/style>/g, "")
    .replace(/<[^>]+>/g, " ");
  const leaks = [...new Set(visible.match(/\b[A-Z][A-Z0-9]*_[A-Z0-9_]+\b/g) || [])];
  assert.deepEqual(leaks, [], `identifiers visible on the page: ${leaks.join(", ")}`);
});

test("nothing the page renders names an identifier, assembled text included", () => {
  /*
   * The static-HTML guard passed while the rendered page still showed
   * USER_ASSERTED, because the leak was in a line the workbench assembles.
   * This walks what paint actually wrote.
   */
  const { doc, nodes } = stubPage();
  paint(doc, analysePassage({
    documentId: "V3.0", page: "24", formula: "a = b",
    passage: "We conjecture that the solution does not blow up in finite time.",
  }));
  const rendered = [nodes["pa-line"], nodes["pa-rows"], nodes["pa-axes"], nodes["pa-caps"]]
    .map(textOf).join("\n");
  const leaks = [...new Set(rendered.match(/\b[A-Z][A-Z0-9]*_[A-Z0-9_]+\b/g) || [])];
  assert.deepEqual(leaks, [], `identifiers rendered on the page: ${leaks.join(", ")}`);
  // and they are still in the data, where a machine reads them
  assert.ok(statesOf(nodes["pa-rows"]).includes("USER_ASSERTED"));
});
