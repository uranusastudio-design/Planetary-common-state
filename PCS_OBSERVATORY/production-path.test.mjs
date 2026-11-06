/**
 * D13 · PRODUCTION PATH EQUIVALENCE.
 *
 * The suite draws through `drawPrimitive`. The page draws through
 * `createPrimitiveScene`. For the seven nD entries after 17 those were not the
 * same path, and nobody found out for a week:
 *
 *     SELF_FITTING did not list VECTOR_4D, TRAJECTORY_4D, FIELD_4D,
 *     ND_COORDINATES, ND_PROJECTION, SLICE or ANIMATION, so the scene called
 *     fitted() on them, fitted() reached BOX[o.kind], and there is no box for
 *     a projection. createPrimitiveScene threw.
 *
 * Any source that bound one of those figures took the whole primitives
 * section down. Three thousand tests were green, because every one of them
 * entered a door the page does not use.
 *
 * The rule GPT wrote the day before, for a different mistake of mine, says
 * exactly this: an acceptance that supports production correctness must run
 * the production path, and a test that substitutes a stage must say so.
 *
 * So this file enters where the page enters. The DOM is a stub — that is a
 * substitution, and it is named: it isolates the browser, not the scene's own
 * fitting, binding or layout, which is where the defect was.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { bindSourcePrimitives, BINDING_STATUS } from "./pcs-primitive-source-binding.js";
import { createPrimitiveScene } from "./pcs-primitive-scene.js";
import { specimenLink } from "./pcs-specimen-link.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const paper = readFileSync(path.join(here, "primitive-binding-test-paper-v3.md"), "utf8");
const binding = bindSourcePrimitives(paper);
const drawn = binding.figures.filter((f) => f.status !== BINDING_STATUS.UNBOUND);

/**
 * Enough DOM to reach the scene's own work, and no more.
 *
 * The canvas context is a no-op recorder: this test is about whether the page
 * can build its scene at all, not about what lands on the pixels — the layout
 * contract covers that.
 */
function stubDom() {
  const ctx2d = new Proxy({ canvas: { width: 420, height: 300 }, measureText: () => ({ width: 10 }) }, {
    get: (t, k) => (k in t ? t[k] : () => {}),
    set: () => true,
  });
  const make = (tag) => {
    const node = {
      tagName: String(tag).toUpperCase(), children: [], attributes: {}, dataset: {}, style: {},
      _text: "", width: 420, height: 300,
      classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
      append(...k) { k.forEach((x) => node.children.push(typeof x === "string" ? { _text: x, children: [] } : x)); },
      appendChild(x) { node.children.push(x); return x; },
      replaceChildren(...k) { node.children = []; node.append(...k); },
      insertBefore(x) { node.children.unshift(x); return x; },
      setAttribute(k, v) { node.attributes[k] = v; }, getAttribute(k) { return node.attributes[k] ?? null; },
      removeAttribute(k) { delete node.attributes[k]; },
      addEventListener() {}, removeEventListener() {}, remove() {},
      getContext: () => ctx2d,
      getBoundingClientRect: () => ({ x: 0, y: 0, width: 420, height: 300, top: 0, left: 0 }),
      querySelector: () => null,
      querySelectorAll: () => [],
      focus() {}, click() {},
      set textContent(v) { node._text = String(v); }, get textContent() { return node._text; },
      set innerHTML(v) { node._text = String(v); }, get innerHTML() { return node._text; },
      get ownerDocument() { return doc; },
    };
    return node;
  };
  const doc = {
    createElement: make,
    createElementNS: (_ns, tag) => make(tag),
    createTextNode: (t) => ({ _text: String(t), children: [] }),
    head: make("head"),
    body: make("body"),
    getElementById: () => null,
    querySelector: () => null,
    querySelectorAll: () => [],
  };
  globalThis.document = doc;
  globalThis.requestAnimationFrame = () => 0;
  globalThis.cancelAnimationFrame = () => {};
  return { doc, make };
}

const { make } = stubDom();
const host = () => make("div");

// ---------------------------------------------------------------------------

test("every primitive the paper binds can be built through the page's own entry point", () => {
  // One figure at a time, so a failure names which entry is broken rather
  // than reporting that "the scene" does not work.
  const kinds = [...new Set(drawn.map((f) => f.primitive))].sort();
  const broken = [];
  for (const kind of kinds) {
    const figures = drawn.filter((f) => f.primitive === kind).slice(0, 1);
    try {
      createPrimitiveScene(host(), { ...binding, figures });
    } catch (e) {
      broken.push(`${kind}: ${e.message}`);
    }
  }
  assert.deepEqual(broken, [], `${broken.length} of ${kinds.length} entries cannot be built by the page`);
  assert.ok(kinds.length >= 24, `the paper reaches ${kinds.length} entries`);
});

test("the whole paper builds at once, which is what an upload actually does", () => {
  // One figure at a time passing does not mean a real document passes: the
  // scene shares a fit across everything placed, and that is only exercised
  // when they are present together.
  assert.doesNotThrow(() => createPrimitiveScene(host(), binding));
});

test("a refused-only binding builds too, and so does an empty one", () => {
  const refusedOnly = { ...binding, figures: binding.figures.filter((f) => f.status === BINDING_STATUS.UNBOUND) };
  assert.doesNotThrow(() => createPrimitiveScene(host(), refusedOnly));
  assert.doesNotThrow(() => createPrimitiveScene(host(), { ...binding, figures: [] }));
  assert.doesNotThrow(() => createPrimitiveScene(host(), {}));
});

test("the number formatter is given words as well as numbers, because the nD entries carry them", () => {
  // The second breakage behind the first: parameters whose values are names.
  // Math.abs("SOURCE_DECLARED") is NaN, NaN < 5e-13 is false, and the old
  // body reached "SOURCE_DECLARED".toFixed.
  const wordy = drawn.filter((f) => Object.values(f.parameters || {}).some((p) => typeof p.value === "string"));
  assert.ok(wordy.length > 0, "the paper does bind figures whose parameters are words");
  for (const f of wordy.slice(0, 6)) {
    assert.doesNotThrow(() => createPrimitiveScene(host(), { ...binding, figures: [f] }),
      `${f.primitive} carries a word-valued parameter and must still build`);
  }
});

// ---------------------------------------------------------------------------
// EV-12 · the two axes reach the card through the page's own entry point
//
// The harness drew these rows correctly for weeks and the page never showed
// them. So the witness enters where the page enters, and reads what the card
// would actually say.
// ---------------------------------------------------------------------------

/** Every text node under a stub element, in document order. */
function textOf(node) {
  if (!node) return "";
  const own = node._text ? `${node._text}\n` : "";
  return own + (node.children || []).map(textOf).join("");
}

test("EV-12 · SOURCE OBJECT and REPRESENTATION INTEGRITY appear on refused cards", () => {
  const h = host();
  createPrimitiveScene(h, binding);
  const text = textOf(h);

  // Fires: both rows the live page was missing are now produced by the
  // production entry point, not by a harness.
  assert.match(text, /SOURCE OBJECT/, "the source object row never reached the card");
  assert.match(text, /REPRESENTATION INTEGRITY/, "the integrity row never reached the card");

  // And the first axis is still in the words it already used. Replacing those
  // sentences with enum names would be a second visual language.
  assert.match(text, /THE SOURCE GIVES NO NUMBERS · NOT A DEFECT/);
  assert.match(text, /THIS DICTIONARY DOES NOT CARRY IT · OURS TO FIX/);

  // Does not fire: the attribution is not repeated as its own row, which
  // would read as two separate findings about one refusal.
  const attributionRows = (text.match(/^ATTRIBUTION$/gm) || []).length;
  assert.equal(attributionRows, 0, "the attribution was drawn twice");
});

test("EV-09, EV-10 · the two axes stay apart on the page's own cards", () => {
  const h = host();
  createPrimitiveScene(h, binding);
  const text = textOf(h);

  // A refused figure has drawn nothing, so its integrity row says so rather
  // than failing. Fires if a refusal ever manufactures an integrity verdict.
  assert.match(text, /N\/A · nothing has been represented/);

  // EV-10: the source object survives refusal. The test paper's refusals are
  // mostly silence and missing parameters, and those leave objects standing.
  assert.match(text, /STANDS · the source's object is not in question here/);

  // And where PCS cannot show it read the whole statement, it says so instead
  // of granting standing to fill the row.
  const granted = (text.match(/STANDS · the source's object/g) || []).length;
  const refusedCount = binding.figures.filter((f) => f.status === BINDING_STATUS.UNBOUND).length;
  assert.ok(granted <= binding.figures.length, "standing was granted more often than there are figures");
  assert.ok(refusedCount > 0, "the test paper has refusals to check");
});

// ---------------------------------------------------------------------------
// EV-09 positive · the integrity FAIL card, through the page's own entry point
//
// This is the left card of the two Alvin was shown in the harness: a
// projection PCS drew, where PCS's own picture does not say what it discarded.
// The harness drew it. Until this witness, nothing proved the page could.
// ---------------------------------------------------------------------------

test("EV-09 · a projection whose picture is not honest says so, on the page's own card", () => {
  const failing = binding.figures.filter((f) => f.object?.integrity?.verdict === "FAIL");
  assert.ok(failing.length > 0, "the test paper no longer contains an integrity failure to show");

  const h = host();
  createPrimitiveScene(h, { ...binding, figures: failing });
  const text = textOf(h);

  // Fires: the second axis reaches a reader as a failure, not only as N/A.
  assert.match(text, /REPRESENTATION INTEGRITY/);
  assert.match(text, /FAIL/);
  assert.match(text, /PCS's own failing, not the source's/);
  // The reasons travel with it, so the failure is checkable rather than a word.
  assert.match(text, /LOSS_NOT_DISCLOSED/);

  // And the source is not blamed for it: no attribution row appears, because
  // a drawn figure has no refusal.
  assert.equal((text.match(/^ATTRIBUTION$/gm) || []).length, 0);
  assert.match(text, /STANDS · the source's object is not in question here/);
});

// ---------------------------------------------------------------------------
// PV-01, PV-02, PV-15 · the specimen link, through the page's own entry point
// ---------------------------------------------------------------------------

/** Every element of a tag under a stub node. */
function elementsOf(node, tag, acc = []) {
  if (!node) return acc;
  if (node.tagName === tag) acc.push(node);
  for (const c of node.children || []) elementsOf(c, tag, acc);
  return acc;
}

test("PV-15 · a reader can reach the dictionary's own inspector from the card", () => {
  const h = host();
  createPrimitiveScene(h, binding);
  const links = elementsOf(h, "A").filter((a) => a.attributes?.href?.startsWith?.("primitive-"));

  // Fires: before this, the number of links from the Observatory to the
  // twenty deployed viewers was zero.
  assert.ok(links.length > 0, "no card offers a way into any viewer");
  const hrefs = [...new Set(links.map((a) => a.attributes.href))];
  assert.ok(hrefs.length >= 10, `only ${hrefs.length} distinct viewers are reachable`);

  // PV-02: not one of them carries a value out of the paper.
  for (const a of links) {
    assert.equal(a.attributes.href.includes("?"), false, `${a.attributes.href} carries a query string`);
    assert.equal(a.attributes.href.includes("#"), false);
    assert.equal(a.dataset.mode, "DICTIONARY_SPECIMEN");
    assert.equal(a.textContent, "Open dictionary specimen");
  }

  // And the sentence that keeps the link honest travels with it.
  const text = textOf(h);
  assert.match(text, /標本數值不取自這篇論文/);
});

test("PV-01 · the card's link is the one the registry names for that entry", () => {
  // One figure at a time, so a wrong link names the primitive it belongs to.
  const kinds = [...new Set(drawn.map((f) => f.primitive))];
  const wrong = [];
  for (const kind of kinds) {
    const h = host();
    createPrimitiveScene(h, { ...binding, figures: drawn.filter((f) => f.primitive === kind).slice(0, 1) });
    const a = elementsOf(h, "A").find((x) => x.attributes?.href?.startsWith?.("primitive-"));
    const expected = specimenLink({ primitive: kind });
    if (expected.available && a?.attributes.href !== expected.href) {
      wrong.push(`${kind}: card → ${a?.attributes.href ?? "none"}, registry → ${expected.href}`);
    }
  }
  assert.deepEqual(wrong, [], "a card opens a viewer the registry does not name for it");
});
