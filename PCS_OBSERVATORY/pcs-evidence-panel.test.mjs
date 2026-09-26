// @pcs-interface admitted-representation — this test exercises the admission-token contract between
// semantic-core (which admits) and the figures lane (which draws). See scripts/lane-guard.mjs INTERFACES.
/**
 * Phase L §21: SOURCE EVIDENCE RECORD UNAVAILABLE may appear only when both
 * evidence sources are empty. It used to appear for every structure figure,
 * because their provenance lives in the payload and the panel read only the
 * graph's evidence list.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { createStructuralScientificFiguresView } from "./pcs-structural-scientific-figures-view.js";

// Minimal DOM: the view only needs element creation and appending.
function installDom() {
  const make = (tag) => {
    const node = {
      tagName: tag.toUpperCase(), children: [], attributes: {}, dataset: {}, style: {},
      _text: "", classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
      append(...kids) { kids.forEach((k) => this.children.push(typeof k === "string" ? { _text: k, children: [] } : k)); },
      appendChild(k) { this.children.push(k); return k; },
      replaceChildren(...kids) { this.children = []; this.append(...kids); },
      setAttribute(k, v) { this.attributes[k] = v; }, getAttribute(k) { return this.attributes[k]; },
      addEventListener() {}, querySelectorAll: () => [], querySelector: () => null, remove() {},
      set textContent(v) { this._text = String(v); }, get textContent() { return this._text; },
      set innerHTML(v) { this._text = String(v); }, get innerHTML() { return this._text; },
      get innerText() { return collect(this); },
    };
    return node;
  };
  const collect = (node) => [node._text || "", ...(node.children || []).map(collect)].join(" ");
  globalThis.document = {
    createElement: make,
    createElementNS: (_ns, tag) => make(tag),
    createTextNode: (t) => ({ _text: String(t), children: [], get innerText() { return this._text; } }),
  };
  return { make, collect };
}
const { make, collect } = installDom();

const render = (figure) => {
  const host = make("div");
  createStructuralScientificFiguresView(host, [figure], {});
  return collect(host);
};

// Phase 3B input-contract migration: the view draws only admitted figures, so the fixture carries the token
// the admission boundary attaches. The expectations below are unchanged.
const base = (overrides = {}) => ({
  admission: { status: "ADMITTED", entry_id: "P04-S5-STRUCTURAL#f1", source_class: "SOURCE_TEXT", binding: "REPRESENTATION", rule: "ADM.S5.SOURCE_STRUCTURE" },
  figure_id: "f1", figure_type: "SYMBOLIC_MATRIX", title: "a — SYMBOLIC MATRIX",
  render_status: "STRUCTURAL_RENDER", data_render_status: "UNAVAILABLE",
  numerical_solution_status: "COMPUTE_REQUIRED",
  evidence_ids: [], provenance: [],
  payload: { symbol: "a", dimensions: "n × n", entries: "a_ij ∈ A", transformations: [] },
  ...overrides,
});

const UNAVAILABLE = /SOURCE EVIDENCE RECORD UNAVAILABLE/;

test("payload evidence only — the panel must not claim evidence is unavailable", () => {
  const text = render(base({
    payload: {
      symbol: "a", dimensions: "n × n", entries: "a_ij ∈ A", transformations: [],
      source_document: "paper.pdf", page: 3, section: "3. The Observables",
      detection_method: "MEMBERSHIP_BINDING", reconstruction_method: "TEXT_RULE",
      support_status: "EXPLICIT",
      source_claims: [{ claim: "a ∈ Mat_n(A)", support: "EXPLICIT", page: 3 }],
      confidence: { structure: "HIGH", dimension: "HIGH", entry: "HIGH", relation: "HIGH", provenance: "HIGH" },
    },
  }));
  assert.doesNotMatch(text, UNAVAILABLE);
  assert.match(text, /PAGE/);
  assert.match(text, /SOURCE CLAIMS/);
});

test("graph evidence only — the panel must not claim evidence is unavailable", () => {
  const text = render(base({ provenance: [{ id: "e1", page: 2, excerpt: "source excerpt" }] }));
  assert.doesNotMatch(text, UNAVAILABLE);
});

test("both present — the panel merges them without complaining", () => {
  const text = render(base({
    provenance: [{ id: "e1", page: 2, excerpt: "excerpt" }],
    payload: {
      symbol: "a", dimensions: "n × n", entries: "a_ij ∈ A", transformations: [],
      page: 3, section: "3. The Observables", detection_method: "TEXT_RULE",
      reconstruction_method: "TEXT_RULE", support_status: "EXPLICIT",
      source_claims: [{ claim: "a ∈ Mat_n(A)", support: "EXPLICIT", page: 3 }],
    },
  }));
  assert.doesNotMatch(text, UNAVAILABLE);
  assert.match(text, /excerpt/);
  assert.match(text, /PAGE/);
});

test("neither present — only then is evidence genuinely unavailable", () => {
  assert.match(render(base()), UNAVAILABLE);
});

test("a stated limitation is surfaced to the viewer, not left in the payload", () => {
  const text = render(base({
    payload: {
      symbol: "Q", dimensions: "2 × 2", entries: "SOURCE-LAID-OUT CELLS", transformations: [],
      page: 2, section: "2. The Supercharge", detection_method: "LAYOUT_RECONSTRUCTION",
      reconstruction_method: "LAYOUT_RECONSTRUCTION", support_status: "EXPLICIT",
      source_claims: [{ claim: "Q = [0 Q+ ; Q+ 0]", support: "EXPLICIT", page: 2 }],
      confidence: { structure: "HIGH", dimension: "HIGH", entry: "PARTIAL", relation: "HIGH", provenance: "HIGH" },
      limitation: "An adjoint superscript is present in the source region but was not recovered into any cell.",
    },
  }));
  assert.match(text, /LIMITATION/);
  assert.match(text, /adjoint superscript/);
  assert.match(text, /ENTRY CONFIDENCE/);
  assert.match(text, /PARTIAL/);
});
