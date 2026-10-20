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

import {
  PAPER_WORKBENCH_SPEC, SPAN_ORIGIN, CAPABILITIES,
  analysePassage, readVoiceAndModality,
} from "./pcs-paper-workbench.js";
import { paint, mountPaperAnalysis } from "./pcs-paper-analysis-view.js";
import { POLARITY, MODALITY } from "./pcs-paper-claims.js";
import { VOICE } from "./pcs-paper-structure.js";
import { INTEGRITY } from "./pcs-paper-evidence.js";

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

const textOf = (n) => (n?._text ? `${n._text}\n` : "") + (n?.children || []).map(textOf).join("");

/* ---------------- the thing that must not slide ---------------- */

test("a pasted line is USER_ASSERTED and never counts as extracted", () => {
  const r = analysePassage({ documentId: "v3.0", passage: "The flow is smooth.", page: "24" });
  assert.equal(r.spanOrigin, SPAN_ORIGIN.USER_ASSERTED);
  assert.equal(r.spanIsExtracted, false);
  assert.match(r.spanId, /^user_asserted:/);
  assert.equal(PAPER_WORKBENCH_SPEC.extractsPdf, false);
  assert.match(r.line, /貼進來的一段不是從論文抽出來的一段/);
});

test("the span origin is the first thing the page prints", () => {
  const { doc, nodes } = stubPage();
  const written = paint(doc, analysePassage({ documentId: "v3.0", passage: "x" }));
  assert.equal(written.rows[0], "SPAN ORIGIN");
  assert.match(textOf(nodes["pa-rows"]), /PCS 沒有去看過/);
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
  assert.match(byId.PDF_EXTRACTION.detail, /never an extracted span/);
  assert.equal(byId.BINDING.state, "PENDING");
  assert.match(byId.BINDING.detail, /manual-input identity ruling/);
  assert.equal(CAPABILITIES.filter((c) => c.state === "AVAILABLE").length, 5);
});

/* ---------------- the page ---------------- */

test("the page loads one script, under the manifest's token", () => {
  const html = fs.readFileSync("paper-analysis.html", "utf8");
  const scripts = [...html.matchAll(/<script[^>]*src="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(scripts.length, 1);
  const m = /^\.\/pcs-paper-analysis-view\.js\?v=([A-Za-z0-9._-]+)$/.exec(scripts[0]);
  assert.ok(m, scripts[0]);
  const manifest = JSON.parse(fs.readFileSync("deploy-cache-tokens.json", "utf8"));
  assert.equal(m[1], manifest["pcs-primitive-scene.js"].token);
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
  assert.match(text, /USER_ASSERTED/);
  assert.match(text, /NEGATED/);
  assert.match(text, /CONJECTURED/);
  assert.equal(nodes["pa-axes"].children.length, 4);
  assert.equal(nodes["pa-caps"].children.length, CAPABILITIES.length);
  assert.match(textOf(nodes["pa-caps"]), /UNSUPPORTED/);
});

test("reset clears the fields and goes back to the not-ready state", () => {
  const { doc, nodes } = stubPage();
  const ctl = mountPaperAnalysis(doc);
  nodes["pa-doc"].value = "v3.0";
  nodes["pa-passage"].value = "x";
  nodes["pa-analyse"].click();
  nodes["pa-reset"].click();
  assert.equal(nodes["pa-doc"].value, "");
  assert.match(textOf(nodes["pa-rows"]), /NO_DOCUMENT_ID/);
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
