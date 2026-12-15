/**
 * MPLI · the standalone workspace, and the four things it refuses to be.
 *
 * The witness that matters most is the one proving a rejected rule leaves
 * the screen exactly as it was: a tool that redraws on a refusal has told
 * the reader something happened.
 */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

import {
  MPLI_WORKSPACE_SPEC, ENTRY_POINTS, INPUT_VOCABULARY, PARSE_RESULT,
  parseExpression, diagramFromWord, offeredRules,
  openSession, applyRuleToSession, sessionView, exportSession, exportSessionText,
} from "./pcs-mpli-workspace.js";
import { paint, mountWorkspace } from "./pcs-mpli-workspace-view.js";
import { renderDiagramSvg, layoutDiagram, renderTransformationPair, comparePictures, MPLI_RENDERER_SPEC } from "./pcs-mpli-renderer.js";
import { provenance, ORIGIN } from "./pcs-mpli-diagram.js";
import { DERIVATION_STATUS, SOURCE_SUPPORT_STATUS, SCHEMA, SCHEMA_VERSION } from "./pcs-mpli-contract.js";

/* ------------------------------------------------------------------ *
 * a page with the elements mpli.html really has
 * ------------------------------------------------------------------ */
function stubPage() {
  const nodes = {};
  const make = (tag) => {
    const n = {
      tagName: String(tag).toUpperCase(), children: [], attributes: {}, dataset: {},
      _text: "", _html: "", value: "", id: "", className: "", hidden: false, _on: {},
      append(...k) { k.forEach((x) => n.children.push(x)); },
      appendChild(x) { n.children.push(x); return x; },
      addEventListener(t, fn) { n._on[t] = fn; },
      click() { n._on.click?.({ type: "click" }); },
      dispatchEvent(e) { n._on[e.type]?.(e); return true; },
      setAttribute(k, v) { n.attributes[k] = v; },
      getAttribute(k) { return n.attributes[k] ?? null; },
      querySelectorAll(sel) {
        const want = /\[data-apply\]/.test(sel) ? "data-apply" : null;
        const out = [];
        const walk = (x) => {
          if (!x) return;
          if (want && x.attributes && x.attributes[want] !== undefined) out.push(x);
          (x.children || []).forEach(walk);
        };
        n.children.forEach(walk);
        return out;
      },
      set textContent(v) { n._text = String(v); n.children = []; },
      get textContent() { return n._text; },
      set innerHTML(v) { n._html = String(v); n.children = []; },
      get innerHTML() { return n._html; },
    };
    return n;
  };
  for (const id of ["mpli-input", "mpli-parse", "mpli-reset", "mpli-parse-line", "mpli-diagram",
    "mpli-reject", "mpli-pair", "mpli-relation", "mpli-history", "mpli-export",
    "mpli-export-out", "mpli-doc-scope", "mpli-rules", "mpli-registry", "mpli-entry",
    "schema-line"]) {
    const el = make("div"); el.id = id; nodes[id] = el;
  }
  const body = make("body");
  return {
    nodes,
    doc: {
      createElement: make, head: make("head"), body,
      getElementById: (id) => nodes[id] ?? null,
      querySelector: () => body,
      readyState: "complete",
      addEventListener() {},
    },
  };
}

/* ------------------------------------------------------------------ *
 * standalone
 * ------------------------------------------------------------------ */

test("the workspace declares itself standalone and the source agrees", () => {
  assert.equal(MPLI_WORKSPACE_SPEC.standalone, true);
  assert.equal(MPLI_WORKSPACE_SPEC.requiresPaperAnalysis, false);
  assert.equal(MPLI_WORKSPACE_SPEC.requiresPdf, false);
  // not a claim in a comment: no MPLI module may import the paper or explorer modules
  for (const f of ["pcs-mpli-workspace.js", "pcs-mpli-workspace-view.js", "pcs-mpli-renderer.js",
    "pcs-mpli-algebra.js", "pcs-mpli-diagram.js", "pcs-mpli-rules.js", "pcs-mpli-contract.js"]) {
    const src = fs.readFileSync(f, "utf8");
    const imports = [...src.matchAll(/^import[^;]*from\s+"([^"]+)"/gm)].map((m) => m[1]);
    for (const spec of imports) {
      assert.ok(!/pcs-paper-|pcs-formula-|primitive-/.test(spec),
        `${f} imports ${spec} · MPLI must run without Paper Analysis or the Explorer`);
    }
  }
});

test("mpli.html loads one script, and it carries the deploy token", () => {
  /*
   * The token is not decoration here. While this tool was being walked, a
   * corrected renderer was fixed, tested and pushed, and the page still drew
   * the old one because the browser had cached the module — with the
   * sentence saying the picture is not a verified charged string still
   * clipped. So the page must name its script under the live token, and this
   * test fails if the token is missing or is a different one from the
   * manifest's.
   */
  const html = fs.readFileSync("mpli.html", "utf8");
  const scripts = [...html.matchAll(/<script[^>]*src="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(scripts.length, 1, "MPLI runs on one script and nothing else");
  const [src] = scripts;
  const m = /^\.\/pcs-mpli-workspace-view\.js\?v=([A-Za-z0-9._-]+)$/.exec(src);
  assert.ok(m, `mpli.html must load the workspace view under a token · got ${src}`);
  const manifest = JSON.parse(fs.readFileSync("deploy-cache-tokens.json", "utf8"));
  assert.equal(m[1], manifest["pcs-primitive-scene.js"].token,
    "the page must be served under this chain's token, not a stale one");
  assert.match(html, /一般的算符圖/);
  assert.match(html, /教科書的 Pauli 代數/);
  /* Alignment section added 2026-12-13 at Alvin's instruction: the page may
     name Jaffe-Liu to show where B0 sits, but must keep the BLOCKED status
     and the non-claim next to the name. */
  assert.match(html, /Jaffe–Liu/);
  assert.match(html, /BLOCKED/);
  assert.match(html, /不宣稱已實作完整 Jaffe–Liu 圖像語言/);
});

test("every MPLI module imports its siblings under that same token", () => {
  const manifest = JSON.parse(fs.readFileSync("deploy-cache-tokens.json", "utf8"));
  const token = manifest["pcs-primitive-scene.js"].token;
  const mpli = fs.readdirSync(".").filter((f) => /^pcs-mpli-[a-z-]+\.js$/.test(f));
  assert.ok(mpli.length >= 7, `expected the MPLI tree, found ${mpli.length}`);
  for (const f of mpli) {
    const body = fs.readFileSync(f, "utf8");
    for (const m of body.matchAll(/from\s+"\.\/(pcs-mpli-[A-Za-z0-9._-]+\.js)(\?v=([A-Za-z0-9._-]+))?"/g)) {
      assert.equal(m[3], token, `${f} imports ${m[1]} under ${m[3] ?? "no token"}`);
    }
  }
});

/* ------------------------------------------------------------------ *
 * parsing · the limit is PCS's, not the reader's
 * ------------------------------------------------------------------ */

test("B0's language is four letters and says so", () => {
  assert.deepEqual([...INPUT_VOCABULARY], ["I", "X", "Y", "Z"]);
  const p = parseExpression("ZX");
  assert.equal(p.result, PARSE_RESULT.PARSED);
  assert.deepEqual([...p.word], ["Z", "X"]);
  assert.match(p.line, /in this order/);
});

test("a symbol outside the language is PCS's limit, not a mistake in the input", () => {
  const p = parseExpression("A B");
  assert.equal(p.result, PARSE_RESULT.UNKNOWN_SYMBOL);
  assert.equal(p.inputIsWrong, false);
  assert.equal(p.aboutPcs, true);
  assert.match(p.line, /that is PCS's limit at B0, not a mistake in what you typed/);
});

test("an empty box is not an error", () => {
  const p = parseExpression("   ");
  assert.equal(p.result, PARSE_RESULT.EMPTY);
  assert.equal(p.line, "nothing to read");
});

test("parsing keeps the operator order, because the algebra is noncommutative", () => {
  assert.deepEqual([...parseExpression("ZX").word], ["Z", "X"]);
  assert.deepEqual([...parseExpression("XZ").word], ["X", "Z"]);
  assert.notDeepEqual([...parseExpression("ZX").word], [...parseExpression("XZ").word]);
});

/* ------------------------------------------------------------------ *
 * the renderer
 * ------------------------------------------------------------------ */

test("every rendered diagram states its language claim inside the image", () => {
  const prov = provenance({ origin: ORIGIN.USER_PROVIDED_EXPRESSION });
  const svg = renderDiagramSvg(diagramFromWord(["Z", "X"], prov));
  /*
   * Both languages, inside the image, because the image gets screenshotted.
   *
   * Alvin had the negative line removed: it used to say "not a verified
   * Jaffe–Liu charged-string diagram", which spent the reader's attention on
   * a paper nobody has opened. The picture now states what it is, and a
   * separate assertion below keeps the disclaimer from creeping back.
   */
  assert.match(svg, /一般的算符圖/);
  assert.match(svg, /教科書 Pauli 代數/);
  assert.match(svg, /GENERIC OPERATOR DIAGRAM/);
  assert.match(svg, /TEXTBOOK PAULI ALGEBRA/);
  assert.match(svg, /<desc[^>]*>一般的算符圖/);
  assert.ok(!/Jaffe/.test(svg), "the negative disclaimer does not belong in the picture");
  assert.equal(MPLI_RENDERER_SPEC.spec_status, "PROPOSED");
});

test("the layout keeps the operators in the expression's order", () => {
  const prov = provenance({ origin: ORIGIN.USER_PROVIDED_EXPRESSION });
  assert.deepEqual([...layoutDiagram(diagramFromWord(["Z", "X"], prov)).order], ["Z", "X"]);
  assert.deepEqual([...layoutDiagram(diagramFromWord(["X", "Z"], prov)).order], ["X", "Z"]);
});

test("a before/after pair prints the phase that relates them", () => {
  const prov = provenance({ origin: ORIGIN.USER_PROVIDED_EXPRESSION });
  const pair = renderTransformationPair(
    diagramFromWord(["Z", "X"], prov), diagramFromWord(["X", "Z"], prov),
    { phaseText: "-1", ruleId: "PAULI.ZX_TO_XZ" },
  );
  assert.equal(pair.phaseShown, true);
  assert.match(pair.relation, /= -1 · /);
  assert.equal(pair.isProof, false);
});

test("two renderings cannot be compared as mathematics", () => {
  assert.throws(() => comparePictures("<svg/>", "<svg/>"), /NO EQUIVALENCE FROM VISUAL GEOMETRY/);
});

/* ------------------------------------------------------------------ *
 * the eight steps, with nothing else open
 * ------------------------------------------------------------------ */

test("the whole flow runs from a typed expression to an exported document", () => {
  let s = openSession({ raw: "ZX" });
  assert.equal(s.ready, true);
  s = applyRuleToSession(s, "PAULI.ZX_TO_XZ");
  const v = sessionView(s);
  assert.equal(v.summary.relation, "ZX = -1 · XZ");
  assert.equal(v.pair.phaseShown, true);
  const doc = exportSession(s);
  assert.equal(doc.schema, SCHEMA);
  assert.equal(doc.schemaVersion, SCHEMA_VERSION);
  assert.equal(doc.provenance.derivation.status, DERIVATION_STATUS.PCS_DERIVED_FROM_USER_INPUT);
  assert.equal(doc.provenance.derivation.sourceSupportStatus, SOURCE_SUPPORT_STATUS.NOT_APPLICABLE);
  assert.match(exportSessionText(s), /"schemaVersion": "0\.2\.0"/);
});

test("a rejected rule leaves the drawing exactly as it was", () => {
  let s = openSession({ raw: "ZX" });
  s = applyRuleToSession(s, "PAULI.ZX_TO_XZ");
  const before = sessionView(s);
  const after = sessionView(applyRuleToSession(s, "JAFFE_LIU.BRAID_1STRING"));
  assert.equal(after.diagramSvg, before.diagramSvg, "the diagram must not be redrawn on a refusal");
  assert.equal(after.summary.relation, before.summary.relation);
  assert.equal(after.lastRejection.reasonCode, "RULE_BLOCKED");
  assert.equal(after.lastRejection.changedNothing, true);
});

test("the blocked rules say why in both languages", () => {
  for (const r of offeredRules().filter((x) => !x.selectable)) {
    assert.match(r.blockedBecause, /[\u4e00-\u9fff]/, `${r.id} has no Chinese reason`);
    assert.match(r.blockedBecause, /[A-Za-z]{4,}/, `${r.id} has no English reason`);
  }
});

test("a blocked rule is offered as visible and unselectable, not hidden", () => {
  const rules = offeredRules();
  const blocked = rules.filter((r) => !r.selectable);
  assert.equal(blocked.length, 1);
  for (const r of blocked) {
    assert.ok(r.blockedBecause && r.blockedBecause.length > 10, r.id);
    assert.ok(r.label.length > 0, "a blocked rule still shows what it would do");
  }
  assert.equal(rules.length, 8);
});

test("an expression outside the language produces no session state at all", () => {
  const s = openSession({ raw: "QQQ" });
  assert.equal(s.ready, false);
  assert.equal(s.diagram, null);
  assert.equal(s.history, null);
  assert.throws(() => exportSession(s), /only a parsed session can be exported/);
  // and applying a rule to it does nothing rather than throwing
  assert.equal(applyRuleToSession(s, "PAULI.XX_TO_I"), s);
});

test("a specimen session exports as a specimen and never gains a documentId", () => {
  let s = openSession({ raw: "ZX", origin: ORIGIN.DICTIONARY_SPECIMEN, entryId: "3D.PRIMITIVE.SPHERE" });
  s = applyRuleToSession(s, "PAULI.ZX_TO_XZ");
  const doc = exportSession(s);
  assert.equal(doc.origin.kind, ORIGIN.DICTIONARY_SPECIMEN);
  assert.equal(doc.provenance.identity.documentId, null);
  assert.equal(doc.provenance.identity.entryId, "3D.PRIMITIVE.SPHERE");
  assert.equal(doc.provenance.derivation.status, DERIVATION_STATUS.PCS_DERIVED_FROM_SPECIMEN);
});

/* ------------------------------------------------------------------ *
 * the five entry points, shown as they really are
 * ------------------------------------------------------------------ */

test("every entry point shows its real state and none is simulated", () => {
  assert.equal(ENTRY_POINTS.length, 5);
  const byId = Object.fromEntries(ENTRY_POINTS.map((e) => [e.id, e]));
  assert.equal(byId.A.state, "AVAILABLE");
  assert.equal(byId.B.state, "AVAILABLE");
  assert.equal(byId.C.state, "PENDING");
  assert.equal(byId.D.state, "PENDING");
  assert.equal(byId.E.state, "UNSUPPORTED");
  assert.match(byId.C.detail, /documentId is never fabricated/);
  assert.match(byId.E.detail, /a fake export is worse than none/);
  for (const e of ENTRY_POINTS) assert.ok(e.detail.length > 10, e.id);
});

/* ------------------------------------------------------------------ *
 * the page
 * ------------------------------------------------------------------ */

test("mounting writes the schema line, the rules and the entry points", () => {
  const { doc, nodes } = stubPage();
  const ctl = mountWorkspace(doc);
  assert.ok(ctl);
  assert.equal(nodes["schema-line"].textContent, `${SCHEMA}/${SCHEMA_VERSION}`);
  assert.equal(nodes["mpli-rules"].children.length, 8);
  assert.equal(nodes["mpli-entry"].children.length, 5);
});

test("the page runs the flow and a refusal writes only the notice", () => {
  const { doc, nodes } = stubPage();
  const ctl = mountWorkspace(doc);
  nodes["mpli-input"].value = "ZX";
  ctl.parse();
  assert.match(nodes["mpli-parse-line"].textContent, /2 operators/);
  const drawnBefore = nodes["mpli-diagram"].innerHTML;
  assert.match(drawnBefore, /GENERIC OPERATOR DIAGRAM/);

  ctl.apply("PAULI.ZX_TO_XZ");
  assert.equal(nodes["mpli-relation"].textContent, "ZX = -1 · XZ");
  const drawnAfterApply = nodes["mpli-diagram"].innerHTML;

  ctl.apply("JAFFE_LIU.BRAID_1STRING");
  assert.equal(nodes["mpli-diagram"].innerHTML, drawnAfterApply, "a refusal must not redraw");
  assert.equal(nodes["mpli-relation"].textContent, "ZX = -1 · XZ");
  const notice = nodes["mpli-reject"].children[0];
  assert.match(notice.textContent, /沒有套用 \/ Not applied/);
  assert.match(notice.textContent, /這條規則還不能用/);
  assert.match(notice.textContent, /This rule cannot be used yet/);
  // The drawing is unchanged — asserted above on innerHTML, which is the
  // fact. The notice's own second line belongs to the reason it reports.
  assert.match(notice.textContent, /原文的定義和圖還沒讀過|有引用不等於/);
  assert.ok(!notice.textContent.includes("RULE_BLOCKED"), "the enum belongs in data-reason");
  assert.equal(notice.attributes["data-reason"], "RULE_BLOCKED");
});

test("the page's blocked rules carry no apply button", () => {
  const { doc, nodes } = stubPage();
  mountWorkspace(doc);
  const items = nodes["mpli-rules"].children;
  const blocked = items.filter((li) => li.getAttribute("data-blocked") === "true");
  assert.equal(blocked.length, 1);
  for (const li of blocked) {
    assert.equal(li.children.some((c) => c.attributes && c.attributes["data-apply"]), false);
    assert.match(li.children[1].textContent, /^還不能用 \/ Cannot be used yet · /);
    assert.match(li.children[1].textContent, /圖已逐圖核驗/);
  }
});

test("export writes the document and the sentence that refuses the larger claim", () => {
  const { doc, nodes } = stubPage();
  const ctl = mountWorkspace(doc);
  nodes["mpli-input"].value = "XX";
  ctl.parse();
  ctl.apply("PAULI.XX_TO_I");
  nodes["mpli-export"].click();
  assert.equal(nodes["mpli-export-out"].hidden, false);
  assert.match(nodes["mpli-export-out"].textContent, /pcs\.mpli\.exchange/);
  assert.match(nodes["mpli-doc-scope"].textContent, /a document, not a verified mathematical result/);
});

test("paint on an unparsed view clears the drawing instead of keeping a stale one", () => {
  const { doc, nodes } = stubPage();
  const ctl = mountWorkspace(doc);
  nodes["mpli-input"].value = "ZX";
  ctl.parse();
  assert.ok(nodes["mpli-diagram"].innerHTML.length > 0);
  nodes["mpli-input"].value = "QQ";
  ctl.parse();
  assert.equal(nodes["mpli-diagram"].innerHTML, "");
  assert.match(nodes["mpli-parse-line"].textContent, /PCS's limit at B0/);
});

test("the claim always fits inside the image, whatever the diagram's width", () => {
  const prov = provenance({ origin: ORIGIN.USER_PROVIDED_EXPRESSION });
  for (const word of [["X"], ["Z", "X"], ["Z", "X", "Z", "X"], Array(10).fill("X")]) {
    const L = layoutDiagram(diagramFromWord(word, prov));
    assert.equal(L.claimFits, true, word.join(""));
    assert.ok(L.width >= L.claimWidth, `${word.join("")}: viewBox ${L.width} < claim ${L.claimWidth}`);
  }
});

test("a one-operator diagram is widened for the claim rather than clipping it", () => {
  const prov = provenance({ origin: ORIGIN.USER_PROVIDED_EXPRESSION });
  const L = layoutDiagram(diagramFromWord(["X"], prov));
  assert.ok(L.width > L.diagramWidth, "the picture must grow to hold its own claim");
  assert.equal(L.diagramWidth, 110);
});

test("the claim is pinned with textLength, so no font can clip it", () => {
  const prov = provenance({ origin: ORIGIN.USER_PROVIDED_EXPRESSION });
  for (const word of [["X"], ["Z", "X"], Array(8).fill("X")]) {
    const svg = renderDiagramSvg(diagramFromWord(word, prov));
    const m = /class="mpli-claim" textLength="(\d+)" lengthAdjust="spacingAndGlyphs"/.exec(svg);
    assert.ok(m, `${word.join("")}: the claim must carry an explicit textLength`);
    const span = Number(m[1]);
    const vb = Number(/viewBox="0 0 (\d+)/.exec(svg)[1]);
    assert.ok(span <= vb, `${word.join("")}: textLength ${span} must not exceed the viewBox ${vb}`);
  }
});
