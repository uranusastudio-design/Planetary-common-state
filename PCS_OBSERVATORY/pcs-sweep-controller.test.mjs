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

// ---------------------------------------------------------------------------
// A dial that cannot reach the picture says so, before PLAY runs
// ---------------------------------------------------------------------------

/*
 * Reported from the live page: 按 play 不會動. The transport was not broken
 * — the dial swept -2.5 → +2.5 and the canvas never changed, because a
 * cutting plane does nothing until the page is drawing a cutaway. Inert and
 * dead look identical on screen, so the reader concludes it is dead.
 */
function regionPage(activeMode) {
  const { doc, nodes, body } = stubPage("primitive-boundary-region", {
    opacity: { min: 0.15, max: 1, step: 0.05, value: 0.45 },
    stroke: { min: 1, max: 60, step: 1, value: 3 },
    res: { min: 7, max: 31, step: 2, value: 19 },
    cut: { min: -2.5, max: 2.5, step: 0.1, value: 0 },
  });
  const chips = {};
  for (const [m, label] of [["BOUNDARY_AND_REGION", "邊界＋區域"], ["CUTAWAY", "剖切"], ["SLICE", "切片"]]) {
    const b = doc.createElement("button");
    b.dataset.mode = m;
    b.textContent = label;
    b.attributes["aria-pressed"] = m === activeMode ? "true" : "false";
    b.clicked = 0;
    // The page's own chips are what the controller reads, so the stub's
    // chips behave like them: a click presses one and releases the rest.
    b.click = () => {
      b.clicked += 1;
      for (const other of Object.values(chips)) other.attributes["aria-pressed"] = "false";
      b.attributes["aria-pressed"] = "true";
    };
    chips[m] = b;
  }
  doc.querySelector = (sel) => {
    const pressed = /\[data-mode\]\[aria-pressed="true"\]/.test(sel);
    if (pressed) return Object.values(chips).find((c) => c.attributes["aria-pressed"] === "true") ?? null;
    const m = /\[data-mode="([A-Z_]+)"\]/.exec(sel);
    if (m) return chips[m[1]] ?? null;
    return body;
  };
  doc.querySelectorAll = () => Object.values(chips);
  return { doc, nodes, chips };
}

test("a swept dial that this mode does not reach says so, and does not move the mode itself", () => {
  const { doc, chips } = regionPage("BOUNDARY_AND_REGION");
  const c = mountSweepController("REGION", doc);
  assert.ok(c, "no controller on the region page");
  assert.equal(c.activeMode, "BOUNDARY_AND_REGION");
  assert.equal(c.dialReachesPicture, false);

  const text = textOf(c.element);
  assert.ok(text.includes("不會改變畫面"), "the card does not say the dial is inert here");
  assert.ok(text.includes("剖切"), "it does not name a mode where the dial works");

  // Mounting says it. Mounting does not switch.
  assert.equal(chips.CUTAWAY.clicked, 0);
});

test("PLAY puts the picture where the dial can reach it, and says that it did", () => {
  const { doc, chips, nodes } = regionPage("BOUNDARY_AND_REGION");
  const c = mountSweepController("REGION", doc);
  assert.equal(c.dialReachesPicture, false);

  c.play();
  // Telling the reader why nothing moves is better than silence and still
  // not what they pressed PLAY for.
  assert.equal(chips.CUTAWAY.clicked, 1);
  assert.deepEqual(c.switchedForPlayback, { from: "BOUNDARY_AND_REGION", to: "CUTAWAY" });
  assert.ok(textOf(c.element).includes("PLAY 把顯示模式"), "the switch is not stated on the card");
  assert.ok(textOf(c.element).includes("剖切"));
  // and once the mode is live the notice is gone
  assert.equal(c.dialReachesPicture, true);
  c.pause();
  c.step(1);
  assert.ok(nodes.cut.drawCount > 0, "the page's own draw was not called");
});

test("in a live mode PLAY switches nothing", () => {
  const { doc, chips } = regionPage("CUTAWAY");
  const c = mountSweepController("REGION", doc);
  c.play();
  c.pause();
  assert.equal(chips.CUTAWAY.clicked, 0);
  assert.equal(c.switchedForPlayback, null);
});

test("in a mode the dial does reach, nothing is said at all", () => {
  const { doc } = regionPage("CUTAWAY");
  const c = mountSweepController("REGION", doc);
  assert.equal(c.dialReachesPicture, true);
  assert.ok(!textOf(c.element).includes("不會改變畫面"));
});

test("the sweep still runs while inert, because the dial is still the dial", () => {
  const { doc, nodes } = regionPage("BOUNDARY_AND_REGION");
  const c = mountSweepController("REGION", doc);
  const before = Number(nodes.cut.value);
  c.step(1);
  // The reader is told the picture will not change; they are not prevented
  // from moving a parameter that is genuinely part of the specimen.
  assert.ok(Math.abs(Number(nodes.cut.value) - (before + 0.1)) < 1e-9);
  assert.ok(nodes.cut.drawCount > 0, "the page's own draw was not called");
});
