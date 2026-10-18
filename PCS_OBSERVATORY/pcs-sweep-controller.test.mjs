/**
 * Level 1 · the parameter sweep, and the three things it refuses to be.
 *
 * EP-06, EP-08, EP-09, EP-11 and PV-12. The witness that matters most is the
 * one proving a point cloud never gets a transport bar: it has three sliders
 * and a controller that counted them would animate it by growing its dots.
 */
import test from "node:test";
import assert from "node:assert/strict";

import { SWEEP_RATES, sweepPlan, mountSweepController, primitiveOfPage } from "./pcs-sweep-controller.js";
import { capability, PARAM_ROLE } from "./pcs-viewer-capability.js";

/** A page with the range inputs a given viewer really has. */
function stubPage(primitive, ranges) {
  const nodes = {};
  const make = (tag) => {
    const n = {
      tagName: String(tag).toUpperCase(), children: [], attributes: {}, dataset: {},
      _text: "", value: "", type: "", id: "", className: "", _on: {},
      min: "", max: "", step: "",
      append(...k) { k.forEach((x) => n.children.push(x)); },
      addEventListener(t, fn) { n._on[t] = fn; },
      dispatchEvent(e) { (n._on[e.type])?.(e); return true; },
      setAttribute(k, v) { n.attributes[k] = v; },
      closest() { return null; },
      set textContent(v) { n._text = String(v); }, get textContent() { return n._text; },
    };
    return n;
  };
  for (const [id, r] of Object.entries(ranges)) {
    const el = make("input");
    el.type = "range"; el.id = id;
    el.min = String(r.min); el.max = String(r.max); el.step = String(r.step); el.value = String(r.value);
    el.drawCount = 0;
    el.addEventListener("input", () => { el.drawCount += 1; });
    nodes[id] = el;
  }
  const body = make("body");
  const doc = {
    createElement: make, head: make("head"), body,
    getElementById: (id) => nodes[id] ?? null,
    querySelector: () => body,
    location: { pathname: `/PCS_OBSERVATORY/${primitive}.html` },
  };
  globalThis.Event = globalThis.Event ?? class { constructor(type) { this.type = type; } };
  return { doc, nodes, body };
}

const ISO = () => stubPage("primitive-isosurface", {
  iso: { min: 0, max: 4, step: 0.05, value: 1 },
  res: { min: 6, max: 40, step: 1, value: 20 },
  alpha: { min: 0.15, max: 1, step: 0.05, value: 0.6 },
});

const textOf = (n) => (n?._text ? `${n._text}\n` : "") + (n?.children || []).map(textOf).join("");

// ---------------------------------------------------------------------------
// EP-11 · the controller asks the manifest, never the page
// ---------------------------------------------------------------------------

test("EP-11 · a point cloud's three sliders do not produce a transport", () => {
  const { doc } = stubPage("primitive-point-cloud", {
    n: { min: 1, max: 2000, step: 1, value: 1772 },
    size: { min: 1, max: 12, step: 1, value: 3 },
    alpha: { min: 0.1, max: 1, step: 0.05, value: 0.9 },
  });
  const plan = sweepPlan("POINT_CLOUD", doc);
  // Fires: three range inputs on the page, no sweep offered.
  assert.equal(plan.available, false);
  assert.equal(mountSweepController("POINT_CLOUD", doc), null);
  // And the camera is still named, so "nothing to play" does not read as
  // "nothing you can do".
  assert.equal(plan.camera.available, true);
  assert.equal(plan.camera.changesObject, false);
});

test("a declared parameter that is not on the page is reported, not improvised", () => {
  // The manifest says ISOSURFACE sweeps `iso`; this page does not have it.
  const { doc } = stubPage("primitive-isosurface", { alpha: { min: 0, max: 1, step: 0.1, value: 0.5 } });
  const plan = sweepPlan("ISOSURFACE", doc);
  assert.equal(plan.available, false);
  assert.equal(plan.reason, "DECLARED_PARAMETER_NOT_ON_PAGE");
});

// ---------------------------------------------------------------------------
// EP-09 · only a specimen parameter, never a display setting
// ---------------------------------------------------------------------------

test("EP-09 · the sweep drives the isovalue and never the opacity or the grid", () => {
  const { doc } = ISO();
  const plan = sweepPlan("ISOSURFACE", doc);
  assert.equal(plan.available, true);
  assert.deepEqual(plan.parameters.map((p) => p.id), ["iso"]);

  // res and alpha are declared display settings, and are not reachable.
  const byId = Object.fromEntries(capability("ISOSURFACE").params.map((p) => [p.id, p.role]));
  assert.equal(byId.iso, PARAM_ROLE.SPECIMEN_PARAMETER);
  assert.equal(byId.alpha, PARAM_ROLE.DISPLAY_SETTING);
  assert.equal(byId.res, PARAM_ROLE.DISPLAY_SETTING);
  assert.equal(plan.parameters.some((p) => p.id === "alpha" || p.id === "res"), false);
});

// ---------------------------------------------------------------------------
// It drives the page's own control, so the page's own drawing runs
// ---------------------------------------------------------------------------

test("stepping moves the viewer's own slider and fires the viewer's own handler", () => {
  const { doc, nodes } = ISO();
  const c = mountSweepController("ISOSURFACE", doc);
  assert.ok(c);
  const before = nodes.iso.drawCount;

  c.step(1);
  assert.equal(Number(nodes.iso.value).toFixed(2), "1.05");
  // Fires: the page redrew, because the sweep used the page's own event.
  assert.equal(nodes.iso.drawCount, before + 1);

  c.step(-1);
  assert.equal(Number(nodes.iso.value).toFixed(2), "1.00");

  // Bounds hold at both ends.
  c.setValue(99);
  assert.equal(Number(nodes.iso.value), 4);
  c.setValue(-99);
  assert.equal(Number(nodes.iso.value), 0);
});

test("play and pause are reversible and deterministic from the same start", () => {
  const { doc, nodes } = ISO();
  const c = mountSweepController("ISOSURFACE", doc);
  assert.equal(c.playing, false);
  c.play();
  assert.equal(c.playing, true);
  c.pause();
  assert.equal(c.playing, false);

  // Deterministic replay: same start, same number of steps, same value.
  c.reset();
  for (let i = 0; i < 10; i += 1) c.step(1);
  const first = Number(nodes.iso.value);
  c.reset();
  for (let i = 0; i < 10; i += 1) c.step(1);
  assert.equal(Number(nodes.iso.value), first);
});

// ---------------------------------------------------------------------------
// PV-12 · a specimen reset is not a source reset
// ---------------------------------------------------------------------------

test("PV-12 · RESET returns the dial to where this visit found it, and keeps the visit", () => {
  const { doc, nodes } = ISO();
  const c = mountSweepController("ISOSURFACE", doc);
  assert.equal(c.specimenBaseline, 1);
  assert.equal(c.touched, false);

  c.setValue(3);
  assert.equal(c.touched, true);
  assert.match(textOf(c.element), /MOVED FROM BASELINE/);
  assert.match(textOf(c.element), /MODIFIED SESSION/);

  c.reset();
  assert.equal(Number(nodes.iso.value), 1);
  assert.match(textOf(c.element), /AT SPECIMEN BASELINE/);
  // Fires: the visit survives the reset.
  assert.equal(c.touched, true, "reset erased the fact that the reader moved it");
  assert.match(textOf(c.element), /MODIFIED SESSION/);

  // And it says which kind of reset it is. Phase B's source reset is a
  // different operation on different values.
  assert.equal(c.resetKind, "SPECIMEN_BASELINE_RESET");
  assert.equal(c.isSourceReset, false);
});

// ---------------------------------------------------------------------------
// EP-06, EP-08 · the words on the transport
// ---------------------------------------------------------------------------

test("EP-08 · the transport says it is a specimen sweep, and a rate is not a speed", () => {
  const { doc } = ISO();
  const c = mountSweepController("ISOSURFACE", doc);
  const text = textOf(c.element);

  assert.match(text, /SPECIMEN PARAMETER SWEEP/);
  assert.equal(c.element.dataset.mode, "SPECIMEN PARAMETER SWEEP");
  assert.match(text, /不是時間軸,也不是來源演化/);
  assert.match(text, /是畫面更新速率,不是物理速度/);
  // Does not fire: nothing here claims source evolution or physical time.
  for (const word of ["SOURCE EVOLUTION", "SOURCE STATE PLAYBACK", "PCS-COMPUTED"]) {
    assert.equal(text.includes(word), false, `the transport said ${word}`);
  }
  assert.equal(c.plan.isSourceEvolution, false);
  assert.equal(c.plan.isPhysicalSpeed, false);
  assert.deepEqual([...SWEEP_RATES], [0.25, 0.5, 1, 2, 4]);
});

test("the page names its own entry, and an unknown page gets nothing", () => {
  assert.equal(primitiveOfPage({ location: { pathname: "/PCS_OBSERVATORY/primitive-volume.html" } }), "SOLID");
  assert.equal(primitiveOfPage({ location: { pathname: "/PCS_OBSERVATORY/primitive-streamline.html" } }), "STREAMLINE");
  assert.equal(primitiveOfPage({ location: { pathname: "/PCS_OBSERVATORY/index.html" } }), null);
});
