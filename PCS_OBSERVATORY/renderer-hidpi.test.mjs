/**
 * The 3D renderer on a high-density display.
 *
 * Measured in a browser at devicePixelRatio 2: the renderer took its centre
 * from canvas.width (device pixels) and then drew into a context already
 * scaled by 2, so the origin landed on the canvas's bottom-right corner and
 * the axis labels were drawn at x = 2241 on a canvas 1537 CSS pixels wide.
 *
 * This drives the real createRenderer against a recording canvas at dpr 2 and
 * checks where things are actually drawn.
 */

import test from "node:test";
import assert from "node:assert/strict";

import { createRenderer } from "./pcs-math-renderer-3d.js";
import { KAKEYA_RAIN_FIELD_PROFILE } from "./pcs-math-profile.js";

function recordingCanvas(cssWidth, cssHeight) {
  const calls = [];
  const ctx = new Proxy({}, {
    get(target, prop) {
      if (prop in target) return target[prop];
      return (...args) => { calls.push({ op: prop, args }); return { width: 0 }; };
    },
    set(target, prop, value) { target[prop] = value; return true; },
  });
  const canvas = {
    width: 0, height: 0,
    getContext: () => ctx,
    getBoundingClientRect: () => ({ width: cssWidth, height: cssHeight }),
    addEventListener() {}, removeEventListener() {}, setPointerCapture() {},
  };
  return { canvas, calls };
}

function withWindow(dpr, fn) {
  const saved = { window: globalThis.window, raf: globalThis.requestAnimationFrame, caf: globalThis.cancelAnimationFrame };
  globalThis.window = { devicePixelRatio: dpr };
  globalThis.requestAnimationFrame = () => 1;
  globalThis.cancelAnimationFrame = () => {};
  try { return fn(); } finally {
    globalThis.window = saved.window;
    globalThis.requestAnimationFrame = saved.raf;
    globalThis.cancelAnimationFrame = saved.caf;
  }
}

for (const dpr of [1, 2, 3]) {
  test(`at devicePixelRatio ${dpr} the scene is drawn inside the canvas, centred`, () => {
    const W = 800, H = 400;
    const { canvas, calls } = recordingCanvas(W, H);
    withWindow(dpr, () => {
      const renderer = createRenderer(canvas, KAKEYA_RAIN_FIELD_PROFILE);
      renderer.destroy();
    });

    assert.equal(canvas.width, W * dpr, "the backing store is not device-sized");
    const setTransform = calls.find((c) => c.op === "setTransform");
    assert.deepEqual(setTransform.args, [dpr, 0, 0, dpr, 0, 0]);

    const labels = calls.filter((c) => c.op === "fillText" && /^[xyz]$/.test(c.args[0]));
    assert.equal(labels.length, 3, "the axis labels were not drawn");
    for (const { args: [text, x, y] } of labels) {
      assert.ok(x >= 0 && x <= W && y >= 0 && y <= H,
        `label ${text} drawn at (${Math.round(x)}, ${Math.round(y)}), outside the ${W}×${H} canvas`);
    }

    // The first axis stroke starts at the projected origin.
    const origin = calls.find((c) => c.op === "moveTo");
    // Grid lines are drawn first; find the axis start instead: the origin is
    // where all three labelled axes begin, so it is the moveTo shared by them.
    const starts = calls.filter((c) => c.op === "moveTo").map((c) => c.args.map(Math.round).join(","));
    const counts = starts.reduce((m, k) => m.set(k, (m.get(k) ?? 0) + 1), new Map());
    const [shared] = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
    const [ox, oy] = shared.split(",").map(Number);
    assert.ok(Math.abs(ox - W / 2) <= 1 && Math.abs(oy - H / 2) <= 1,
      `the origin is drawn at (${ox}, ${oy}), not the centre (${W / 2}, ${H / 2})`);
    assert.ok(origin, "nothing was stroked");
  });
}

test("z is drawn above the origin in the default view", () => {
  const W = 600, H = 600;
  const { canvas, calls } = recordingCanvas(W, H);
  withWindow(2, () => createRenderer(canvas, KAKEYA_RAIN_FIELD_PROFILE).destroy());
  const z = calls.find((c) => c.op === "fillText" && c.args[0] === "z");
  assert.ok(z.args[2] < H / 2, `the z label is drawn at y ${Math.round(z.args[2])}, below the centre`);
});
