/**
 * pcs-primitive-scene.js — the primitives a source states, drawn in the workspace.
 *
 * Takes the output of bindSourcePrimitives and shows it in two parts:
 *
 *   SOURCE SCENE  every BOUND figure at the position the source gives it, in
 *                 one shared frame, fitted to the view
 *   CARDS         one per figure: BOUND and BOUND_LOCAL_FRAME drawn in their
 *                 own frame; UNBOUND ones listed with the reason, never drawn
 *
 * Fitting to the view is a similarity transform — one scale, one offset —
 * and the HUD states both, so nothing on screen claims a size the source did
 * not give. A figure without a stated centre never enters the shared scene:
 * placing it there would invent a position.
 */

import { makeCamera, orbitCamera, project, generateGrid, generateAxes } from "./pcs-math-renderer-3d.js";
import { sphere, boundingBox as sphereBox } from "./pcs-primitive-sphere.js";
import { projectSphere, drawSphere } from "./pcs-primitive-sphere-render.js";
import { ellipsoid, boundingBox as ellipsoidBox } from "./pcs-primitive-ellipsoid.js";
import { projectEllipsoid, drawEllipsoid } from "./pcs-primitive-ellipsoid-render.js";
import { cuboid, boundingBox as cuboidBox } from "./pcs-primitive-cuboid.js";
import { projectCuboid, drawCuboid } from "./pcs-primitive-cuboid-render.js";
import { cylinder, boundingBox as cylinderBox } from "./pcs-primitive-cylinder.js";
import { projectCylinder, drawCylinder } from "./pcs-primitive-cylinder-render.js";

const BOX = { SPHERE: sphereBox, ELLIPSOID: ellipsoidBox, CUBOID: cuboidBox, CYLINDER: cylinderBox };

/** The primitive moved by −offset and scaled by k about the origin. */
export function fitted(object, offset, k) {
  const center = object.center.map((x, i) => (x - offset[i]) * k);
  switch (object.kind) {
    case "SPHERE": return sphere({ center, radius: object.radius * k });
    case "ELLIPSOID": return ellipsoid({ center, semiAxes: object.semiAxes.map((a) => a * k) });
    case "CUBOID": return cuboid({ center, size: object.size.map((s) => s * k) });
    case "CYLINDER": return cylinder({ center, radius: object.radius * k, height: object.height * k });
    default: throw new TypeError(`no renderer for ${object.kind}`);
  }
}

/** One scale and one offset that put every object inside a half-extent of `target`. */
export function fitTransform(objects, target = 1.3) {
  if (objects.length === 0) return { offset: [0, 0, 0], k: 1 };
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const o of objects) {
    const bb = BOX[o.kind](o);
    for (let i = 0; i < 3; i += 1) { lo[i] = Math.min(lo[i], bb.min[i]); hi[i] = Math.max(hi[i], bb.max[i]); }
  }
  const offset = lo.map((x, i) => (x + hi[i]) / 2);
  const half = Math.max(...hi.map((x, i) => (x - lo[i]) / 2), 1e-12);
  return { offset, k: target / half };
}

/** Draw one fitted primitive with its own renderer. */
export function drawPrimitive(ctx, object, cam, view, options = {}) {
  switch (object.kind) {
    case "SPHERE": {
      const p = projectSphere(object, cam, { ...view, rings: { latitudes: 4, longitudes: 8, segments: 48 } });
      drawSphere(ctx, p); return p.center;
    }
    case "ELLIPSOID": {
      const p = projectEllipsoid(object, cam, { ...view, rings: { latitudes: 4, longitudes: 8, segments: 48 }, outlineSamples: 600 });
      drawEllipsoid(ctx, p); return p.center;
    }
    case "CUBOID": {
      const p = projectCuboid(object, cam, view);
      drawCuboid(ctx, p, undefined, { labels: options.labels ? { x: "a", y: "b", z: "c" } : null }); return p.center;
    }
    case "CYLINDER": {
      const p = projectCylinder(object, cam, { ...view, rings: { rings: 1, rulings: 10, segments: 48 }, outlineSegments: 96 });
      drawCylinder(ctx, p, undefined, { labels: options.labels }); return p.center;
    }
    default: return null;
  }
}

const fmt = (n) => { const v = Math.abs(n) < 5e-13 ? 0 : n; return Number.isInteger(v) ? String(v) : v.toFixed(3).replace(/0+$/, "").replace(/\.$/, ""); };

/** A one-line reading of a figure's parameters, as the source gave them. */
export function describeParameters(figure) {
  const p = figure.parameters || {};
  const val = (x) => `${fmt(x.value)}${x.unit ? ` ${x.unit}` : ""}${x.source === "DERIVED_FROM_DIAMETER" ? " (from diameter)" : x.source === "DEFINITION_UNIT" ? " (unit)" : ""}`;
  const parts = Object.entries(p).map(([k, x]) => `${k} = ${val(x)}`);
  const c = figure.center ? `centre (${figure.center.value.map(fmt).join(", ")})` : "centre not stated · local frame";
  return [...parts, c].join(" · ");
}

const STYLE_ID = "pcs-primitive-scene-style";
const CSS = `
.pcs-prim { display: grid; gap: 10px; margin: 0 0 12px; font: 12px/1.5 -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: #fff; }
.pcs-prim-head { display: flex; flex-wrap: wrap; gap: 8px 14px; align-items: baseline; font: 700 .66rem/1.4 ui-monospace, SFMono-Regular, Menlo, monospace; letter-spacing: .12em; color: #22d3ee; }
.pcs-prim-head span { color: #9fb7d5; font-weight: 600; }
.pcs-prim-stage { position: relative; height: 340px; border: 1px solid rgba(31,77,120,.78); border-radius: 8px; background: #030712; overflow: hidden; }
.pcs-prim-stage canvas { display: block; width: 100%; height: 100%; cursor: grab; touch-action: none; }
.pcs-prim-hud { position: absolute; left: 10px; top: 8px; font: .62rem/1.6 ui-monospace, SFMono-Regular, Menlo, monospace; letter-spacing: .06em; color: #9fb7d5; pointer-events: none; }
.pcs-prim-hud b { color: #9d7cff; font-weight: 600; }
.pcs-prim-reset { position: absolute; right: 8px; bottom: 8px; padding: 4px 10px; border: 1px solid rgba(34,211,238,.42); border-radius: 6px; background: rgba(8,24,39,.9); color: #fff; font: 600 .62rem ui-monospace, monospace; letter-spacing: .08em; cursor: pointer; }
.pcs-prim-cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 8px; list-style: none; margin: 0; padding: 0; }
.pcs-prim-card { display: grid; grid-template-columns: 92px 1fr; gap: 8px; padding: 8px; border: 1px solid rgba(31,77,120,.78); border-radius: 8px; background: rgba(5,25,38,.7); }
.pcs-prim-card[data-status=UNBOUND] { grid-template-columns: 1fr; border-color: rgba(245,158,11,.45); }
.pcs-prim-card canvas { width: 92px; height: 76px; border-radius: 6px; background: #030712; }
.pcs-prim-card h4 { margin: 0; font: 700 .64rem/1.4 ui-monospace, monospace; letter-spacing: .1em; color: #22d3ee; }
.pcs-prim-card[data-status=UNBOUND] h4 { color: #f59e0b; }
.pcs-prim-card p { margin: 2px 0 0; font-size: .7rem; color: #cfe8ff; overflow-wrap: anywhere; }
.pcs-prim-card q { display: block; margin-top: 4px; font-size: .66rem; color: #9fb7d5; quotes: "“" "”"; overflow-wrap: anywhere; }
.pcs-prim-card button { justify-self: start; margin-top: 4px; padding: 1px 8px; border: 1px solid rgba(34,211,238,.42); border-radius: 999px; background: none; color: #9fb7d5; font: .6rem ui-monospace, monospace; cursor: pointer; }
`;

function ensureStyle(doc) {
  if (doc.getElementById(STYLE_ID)) return;
  const el = doc.createElement("style");
  el.id = STYLE_ID;
  el.textContent = CSS;
  doc.head.append(el);
}

/**
 * Mount the source primitives into `host`. Returns { destroy }.
 * `onSelectEvidence(figure)` is called when a card's SOURCE button is pressed.
 */
export function createPrimitiveScene(host, binding, { onSelectEvidence = null } = {}) {
  const doc = host.ownerDocument;
  ensureStyle(doc);
  const figures = binding?.figures || [];
  const placed = figures.filter((f) => f.status === "BOUND");
  const drawable = figures.filter((f) => f.status !== "UNBOUND");
  const refused = figures.filter((f) => f.status === "UNBOUND");
  const fit = fitTransform(placed.map((f) => f.object));
  const sceneObjects = placed.map((f) => ({ figure: f, object: fitted(f.object, fit.offset, fit.k) }));

  const root = doc.createElement("section");
  root.className = "pcs-prim";
  root.setAttribute("aria-label", "Primitives stated in the source");
  root.innerHTML = `<div class="pcs-prim-head">SOURCE PRIMITIVES <span>${drawable.length} DRAWN · ${placed.length} PLACED · ${refused.length} NOT BUILDABLE</span></div>`;

  let cam = makeCamera({ theta: 0.6, phi: 0.35, radius: 4 });
  const canvases = [];
  let stage = null;

  if (sceneObjects.length) {
    stage = doc.createElement("div");
    stage.className = "pcs-prim-stage";
    const canvas = doc.createElement("canvas");
    canvas.setAttribute("aria-label", "Source scene: primitives at the positions the source states. Drag to orbit.");
    const hud = doc.createElement("div");
    hud.className = "pcs-prim-hud";
    hud.innerHTML = `<b>SOURCE SCENE · 3D</b><br>${sceneObjects.length} PLACED BY THE SOURCE<br>AXES AT THE SOURCE ORIGIN · FITTED ×${fmt(fit.k)}`;
    const reset = doc.createElement("button");
    reset.type = "button"; reset.className = "pcs-prim-reset"; reset.textContent = "RESET VIEW";
    stage.append(canvas, hud, reset);
    root.append(stage);
    canvases.push({ canvas, draw: (ctx, W, H) => drawScene(ctx, W, H) });
    reset.addEventListener("click", () => { cam = makeCamera({ theta: 0.6, phi: 0.35, radius: 4 }); redraw(); });

    let drag = null;
    canvas.addEventListener("pointerdown", (e) => { drag = { x: e.clientX, y: e.clientY }; canvas.setPointerCapture?.(e.pointerId); });
    canvas.addEventListener("pointermove", (e) => {
      if (!drag) return;
      cam = orbitCamera(cam, (e.clientX - drag.x) * 0.008, (e.clientY - drag.y) * 0.008);
      drag = { x: e.clientX, y: e.clientY }; redraw();
    });
    canvas.addEventListener("pointerup", () => { drag = null; });
  }

  const list = doc.createElement("ul");
  list.className = "pcs-prim-cards";
  figures.forEach((f, i) => {
    const li = doc.createElement("li");
    li.className = "pcs-prim-card";
    li.dataset.status = f.status;
    li.dataset.primitive = f.primitive;
    const body = doc.createElement("div");
    const title = f.status === "UNBOUND"
      ? `#${i + 1} ${f.primitive} · NOT BUILDABLE · ${f.reason}`
      : `#${i + 1} ${f.primitive} · ${f.status === "BOUND" ? "PLACED" : "LOCAL FRAME"}`;
    const h = doc.createElement("h4"); h.textContent = title;
    const p = doc.createElement("p");
    p.textContent = f.status === "UNBOUND"
      ? `${f.detail ? `${f.detail} · ` : ""}${f.mentions > 1 ? `${f.mentions} mentions` : "1 mention"}`
      : describeParameters(f);
    const q = doc.createElement("q"); q.textContent = f.evidence.excerpt;
    body.append(h, p, q);
    if (onSelectEvidence) {
      const b = doc.createElement("button"); b.type = "button"; b.textContent = "SOURCE";
      b.addEventListener("click", () => onSelectEvidence(f));
      body.append(b);
    }
    if (f.status !== "UNBOUND") {
      const c = doc.createElement("canvas");
      c.setAttribute("aria-label", `${f.primitive} in its own frame`);
      li.append(c);
      const own = fitted(f.object, f.object.center, fitTransform([f.object], 1).k);
      canvases.push({ canvas: c, draw: (ctx, W, H) => {
        drawPrimitive(ctx, own, cam, { cx: W / 2, cy: H / 2, scale: Math.min(W, H) * 0.36 });
      } });
    }
    li.append(body);
    list.append(li);
  });
  root.append(list);
  host.append(root);

  function line(ctx, a, b, color, width = 1, dash = []) {
    ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = width; ctx.setLineDash(dash);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); ctx.restore();
  }

  function drawScene(ctx, W, H) {
    const view = { cx: W / 2, cy: H / 2, scale: Math.min(W, H) * 0.26 };
    const at = (p) => project(p, cam, view.cx, view.cy, view.scale);
    // The grid and axes belong to the source's frame: they pass through its
    // origin, carried by the same fit as the figures.
    const o = fit.offset.map((x) => -x * fit.k);
    const shift = (p) => at([p[0] + o[0], p[1] + o[1], p[2] + o[2]]);
    for (const [a, b] of generateGrid(1.5, 3, 0)) line(ctx, shift(a), shift(b), "rgba(31,77,120,0.55)");
    const axes = generateAxes(1.5);
    for (const [name, color] of [["x", "#ef4444"], ["y", "#22c55e"], ["z", "#3b82f6"]]) {
      const [a, b] = axes[`${name}Axis`];
      const [, n] = axes[`${name}Neg`];
      line(ctx, shift(a), shift(n), color.replace(/^#(..)(..)(..)$/, (m, r, g, bl) => `rgba(${parseInt(r, 16)},${parseInt(g, 16)},${parseInt(bl, 16)},0.3)`), 1, [3, 4]);
      line(ctx, shift(a), shift(b), color, 1.4);
      const end = shift(b);
      ctx.fillStyle = color; ctx.font = "11px ui-monospace, monospace"; ctx.fillText(name, end.x + 4, end.y - 4);
    }
    for (const { figure, object } of sceneObjects) {
      const c = drawPrimitive(ctx, object, cam, view);
      if (c) {
        ctx.fillStyle = "#cfe8ff"; ctx.font = "600 11px ui-monospace, monospace";
        ctx.fillText(`#${figures.indexOf(figure) + 1}`, c.x + 6, c.y - 6);
      }
    }
  }

  function redraw() {
    const dpr = doc.defaultView?.devicePixelRatio || 1;
    for (const { canvas, draw } of canvases) {
      const W = canvas.clientWidth, H = canvas.clientHeight;
      if (!W || !H) continue;
      if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
        canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      }
      const ctx = canvas.getContext("2d");
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      draw(ctx, W, H);
    }
  }

  const RO = doc.defaultView?.ResizeObserver;
  const observer = RO ? new RO(() => redraw()) : null;
  observer?.observe(root);
  redraw();

  return Object.freeze({
    root,
    redraw,
    get camera() { return cam; },
    destroy() { observer?.disconnect(); root.remove(); },
  });
}
