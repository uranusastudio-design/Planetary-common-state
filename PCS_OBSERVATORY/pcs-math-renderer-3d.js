/**
 * pcs-math-renderer-3d.js — True 3D Mathematical Renderer
 *
 * Renders mathematical objects — spheres, coordinate spaces, trajectories,
 * state spaces — using Canvas 2D with a proper perspective projection.
 *
 * Scientific integrity:
 *  - Canonical geometry is labeled CANONICAL MATHEMATICAL REPRESENTATION.
 *  - Source-derived coordinates are labeled with their evidence reference.
 *  - No manufactured coordinates: if source has no data, renderer says so.
 *  - "Sphere" means N sample points on S², perspective-projected — not an ellipse.
 *
 * The math (projection, orbit camera, point generation) is pure and testable
 * in Node.js. DOM/Canvas rendering only runs in browser context.
 */

import {
  OBJECT_TYPE, RENDERER_CAPABILITY, canRender3D, insufficientDataSummary, sourceSpaceLabel,
} from "./pcs-math-profile.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { sphere, surfacePoints } from "./pcs-primitive-sphere.js?v=closure-walks-offgraph-v45-ff5c8e6c";

// ── Camera state ─────────────────────────────────────────────────────────────

export function makeCamera({ theta = 0.5, phi = 0.4, radius = 4.0 } = {}) {
  return { theta, phi, radius };
}

// ── Pure math: perspective projection ────────────────────────────────────────

/**
 * Project a 3D point [x,y,z] to canvas [px,py].
 *
 * z is up. The viewer labels its third axis "z — Spatial z (vertical)" and the
 * 3D ladder declares z vertical, but this projection used to treat y as up and
 * z as depth: its default view looked down from above, tilted 23°, with +z
 * pointing slightly down the screen, and a trajectory falling along z was
 * drawn nearly as a point.
 *
 * The camera orbits the origin: theta is the azimuth about z, phi the
 * elevation above the horizontal plane. At phi = 0 the camera looks
 * horizontally along +y (after the azimuth), +x is to the right and +z is up.
 * The frame is right-handed and unmirrored: right × up points back at the
 * camera.
 *
 * @param {[number,number,number]} p3  — world point
 * @param {object} cam  — { theta, phi, radius }
 * @param {number} cx   — canvas center x (CSS pixels)
 * @param {number} cy   — canvas center y (CSS pixels)
 * @param {number} scale — pixels per unit
 * @param {number} fov  — perspective field parameter
 * @returns {{ x: number, y: number, depth: number }} depth grows away from the camera
 */
export function project(p3, cam, cx, cy, scale, fov = 800) {
  const sinTheta = Math.sin(cam.theta);
  const cosTheta = Math.cos(cam.theta);
  const sinPhi   = Math.sin(cam.phi);
  const cosPhi   = Math.cos(cam.phi);

  const [wx, wy, wz] = p3;
  // Azimuth about z.
  const rx = wx * cosTheta + wy * sinTheta;
  const ry = -wx * sinTheta + wy * cosTheta;
  // Elevation: screen-up and view direction in the vertical plane through ry.
  const up = ry * sinPhi + wz * cosPhi;
  const forward = ry * cosPhi - wz * sinPhi;

  const dz = cam.radius + forward;
  const perspective = fov / (fov + dz);
  const px = cx + rx * scale * perspective;
  const py = cy - up * scale * perspective;

  return { x: px, y: py, depth: dz };
}

// ── Pure math: orbit camera ──────────────────────────────────────────────────

export function orbitCamera(cam, dTheta, dPhi) {
  const PHI_MIN = -Math.PI / 2 + 0.05;
  const PHI_MAX = Math.PI / 2 - 0.05;
  return {
    ...cam,
    theta: cam.theta + dTheta,
    phi: Math.max(PHI_MIN, Math.min(PHI_MAX, cam.phi + dPhi)),
  };
}

export function zoomCamera(cam, factor) {
  const R_MIN = 0.5, R_MAX = 40;
  return { ...cam, radius: Math.max(R_MIN, Math.min(R_MAX, cam.radius * factor)) };
}

export function resetCamera() {
  return makeCamera();
}

// ── Pure math: 3D geometry generators ────────────────────────────────────────

/**
 * Generate N approximately uniformly distributed points on S².
 * Uses Fibonacci sphere algorithm. Returns array of [x,y,z] unit vectors.
 * This is the canonical mathematical sphere — not an ellipse.
 */
export function generateSpherePoints(N = 256) {
  // The unit sphere from the primitive dictionary. The sampler that was here
  // divided by N − 1 and returned NaN for a single point.
  return surfacePoints(UNIT_SPHERE, N).map((p) => [...p]);
}

const UNIT_SPHERE = sphere({ center: [0, 0, 0], radius: 1 });

/**
 * Generate coordinate axis lines [start, end] pairs.
 * Returns { xAxis, yAxis, zAxis } each as [[x0,y0,z0],[x1,y1,z1]].
 */
export function generateAxes(length = 1.5) {
  return {
    xAxis: [[0, 0, 0], [length, 0, 0]],
    yAxis: [[0, 0, 0], [0, length, 0]],
    zAxis: [[0, 0, 0], [0, 0, length]],
    xNeg: [[0, 0, 0], [-length * 0.25, 0, 0]],
    yNeg: [[0, 0, 0], [0, -length * 0.25, 0]],
    zNeg: [[0, 0, 0], [0, 0, -length * 0.25]],
  };
}

/**
 * Generate a trajectory from a list of [x,y,z] waypoints (already source-defined).
 * Does NOT interpolate or manufacture extra points.
 */
export function generateTrajectory(waypoints) {
  return waypoints.map((p) => [Number(p[0]), Number(p[1]), Number(p[2])]);
}

/**
 * Generate grid lines in XY plane at z = zVal.
 */
export function generateGrid(size = 1.5, steps = 4, zVal = 0) {
  const lines = [];
  const step = size / steps;
  for (let i = -steps; i <= steps; i++) {
    const v = i * step;
    lines.push([[v, -size, zVal], [v, size, zVal]]);
    lines.push([[-size, v, zVal], [size, v, zVal]]);
  }
  return lines;
}

// ── Object compositions ───────────────────────────────────────────────────────

/**
 * The projection's own geometry: axes and a reference grid.
 *
 * This is visualisation infrastructure and takes no artifact. It used to be
 * produced only when an artifact declared a coordinate-space object, so an
 * artifact without one was shown with no frame at all — the projection
 * depended on the thing being projected.
 */
export function projectionScaffold() {
  return Object.freeze([
    Object.freeze({ kind: "GRID", layer: "PROJECTION", data: generateGrid(1.5, 3, 0), label: null, evidenceRef: null }),
    Object.freeze({ kind: "AXES", layer: "PROJECTION", data: generateAxes(1.5), label: null, evidenceRef: null }),
  ]);
}

/** Object types that name a coordinate frame; the scaffold already draws one. */
const FRAME_OBJECT_TYPES = new Set([
  OBJECT_TYPE.COORDINATE_SPACE_3D, OBJECT_TYPE.STATE_SPACE_3D, OBJECT_TYPE.PARAMETER_SPACE_3D,
]);

/**
 * The artifact's objects, with the geometry the artifact supplied.
 *
 * Returns what can be drawn and, separately, what was declared and could not
 * be, with the reason. An object whose geometry the artifact did not supply is
 * withheld rather than drawn from defaults.
 */
export function resolveArtifactObjects(profile) {
  const drawn = [];
  const withheld = [];
  for (const obj of profile.objects) {
    const cap = profile.rendererCapability[obj.type];
    if (cap === RENDERER_CAPABILITY.NOT_RENDERABLE_FROM_SOURCE ||
        cap === RENDERER_CAPABILITY.NOT_IMPLEMENTED) {
      withheld.push(Object.freeze({ label: obj.label, type: obj.type, reason: cap }));
      continue;
    }
    if (FRAME_OBJECT_TYPES.has(obj.type)) {
      // The frame is the scaffold's. The artifact's frame object is recorded
      // so its label and evidence stay reachable, and is not drawn twice.
      drawn.push(Object.freeze({
        kind: "FRAME_REFERENCE", layer: "ARTIFACT", data: null,
        label: obj.label, evidenceRef: obj.evidenceRef, representationType: obj.representationType,
      }));
      continue;
    }
    if (obj.type === OBJECT_TYPE.SPHERE) {
      drawn.push(Object.freeze({
        kind: "SPHERE_POINTS", layer: "ARTIFACT",
        data: generateSpherePoints(320),
        label: obj.label, evidenceRef: obj.evidenceRef, representationType: obj.representationType,
        color: "rgba(34,211,238,0.5)", pointRadius: 1.5,
      }));
      continue;
    }
    if (obj.type === OBJECT_TYPE.TRAJECTORY_3D) {
      const waypoints = obj.geometry?.waypoints;
      if (!Array.isArray(waypoints) || waypoints.length < 2) {
        withheld.push(Object.freeze({ label: obj.label, type: obj.type, reason: "NO_SOURCE_GEOMETRY" }));
        continue;
      }
      drawn.push(Object.freeze({
        kind: "TRAJECTORY", layer: "ARTIFACT",
        data: generateTrajectory(waypoints),
        label: obj.label, evidenceRef: obj.evidenceRef, representationType: obj.representationType,
        color: "rgba(249,115,22,0.9)",
      }));
      continue;
    }
    withheld.push(Object.freeze({ label: obj.label, type: obj.type, reason: "NO_RENDERER_FOR_TYPE" }));
  }
  return Object.freeze({ drawn: Object.freeze(drawn), withheld: Object.freeze(withheld) });
}

/** The whole scene: the projection's scaffold, then the artifact's objects. */
export function resolveScene(profile) {
  const artifact = resolveArtifactObjects(profile);
  return Object.freeze({
    scaffold: projectionScaffold(),
    artifact: artifact.drawn,
    withheld: artifact.withheld,
    sourceSpace: sourceSpaceLabel(profile),
  });
}

/**
 * Kept for existing callers: the drawable artifact objects, in order.
 * The frame is no longer part of it; it comes from `projectionScaffold`.
 */
export function resolveComposition(profile) {
  return resolveArtifactObjects(profile).drawn;
}


// ── Browser-only rendering ────────────────────────────────────────────────────

if (typeof window !== "undefined") {
  window.PCSMathRenderer3D = Object.freeze({
    createRenderer,
  });
}

/**
 * Create a renderer instance bound to a canvas element.
 * Returns a controller object with render, update, destroy.
 *
 * All cleanup is deterministic — call destroy() on mode/artifact changes.
 */
export function createRenderer(canvas, profile, options = {}) {
  if (!canvas || typeof canvas.getContext !== "function")
    throw new TypeError("canvas must be a <canvas> element");

  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2D context unavailable");

  const state = {
    camera: makeCamera(),
    palette: { ...(options.palette || {}) },
    animFrame: null,
    resizeObserver: null,
    pointerStart: null,
    pointerMode: null, // "orbit" | "zoom"
    destroyed: false,
    labelClickHandlers: [],
    cssWidth: 0,
    cssHeight: 0,
  };

  const profile3D = profile;
  const insufficient = insufficientDataSummary(profile);

  // ── Render loop ─────────────────────────────────────────────────────────────

  function draw() {
    if (state.destroyed) return;
    // CSS pixels. The context is scaled by devicePixelRatio in syncSize, so
    // measuring with canvas.width put the origin at the bottom-right corner on
    // a 2x display and drew three quarters of the scene off the canvas.
    const W = state.cssWidth;
    const H = state.cssHeight;
    ctx.clearRect(0, 0, W, H);

    if (insufficient) {
      drawInsufficientData(ctx, W, H, insufficient);
      return;
    }

    const cx = W / 2, cy = H / 2;
    const scale = Math.min(W, H) * 0.32;
    const cam = state.camera;

    const scene = resolveScene(profile3D);
    const composition = [...scene.scaffold, ...scene.artifact];

    // Projection first, then the artifact on top of it.
    composition.forEach((obj) => {
      if (obj.kind === "GRID") drawGrid(ctx, obj.data, cam, cx, cy, scale, state.palette);
      else if (obj.kind === "AXES") drawAxes(ctx, obj.data, cam, cx, cy, scale, profile3D, state.palette);
      else if (obj.kind === "SPHERE_POINTS") drawSpherePoints(ctx, obj, cam, cx, cy, scale, state.palette);
      else if (obj.kind === "TRAJECTORY") drawTrajectory(ctx, obj, cam, cx, cy, scale, state.palette);
    });

    drawHUD(ctx, W, H, profile3D, composition);
  }

  function tick() {
    if (state.destroyed) return;
    draw();
    state.animFrame = requestAnimationFrame(tick);
  }

  // ── Camera controls ──────────────────────────────────────────────────────────

  function onPointerDown(e) {
    state.pointerStart = { x: e.clientX, y: e.clientY };
    state.pointerMode = e.button === 2 ? "zoom" : "orbit";
    canvas.setPointerCapture(e.pointerId);
  }

  function onPointerMove(e) {
    if (!state.pointerStart) return;
    const dx = e.clientX - state.pointerStart.x;
    const dy = e.clientY - state.pointerStart.y;
    state.pointerStart = { x: e.clientX, y: e.clientY };
    if (state.pointerMode === "orbit") {
      state.camera = orbitCamera(state.camera, dx * 0.007, dy * 0.007);
    } else {
      state.camera = zoomCamera(state.camera, 1 + dy * 0.005);
    }
  }

  function onPointerUp() {
    state.pointerStart = null;
    state.pointerMode = null;
  }

  function onWheel(e) {
    e.preventDefault();
    state.camera = zoomCamera(state.camera, 1 + e.deltaY * 0.001);
  }

  function onContextMenu(e) { e.preventDefault(); }

  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerup", onPointerUp);
  canvas.addEventListener("wheel", onWheel, { passive: false });
  canvas.addEventListener("contextmenu", onContextMenu);

  // ── Resize ───────────────────────────────────────────────────────────────────

  function syncSize() {
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    state.cssWidth = rect.width;
    state.cssHeight = rect.height;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  if (window.ResizeObserver) {
    state.resizeObserver = new ResizeObserver(() => { syncSize(); draw(); });
    state.resizeObserver.observe(canvas);
  }
  syncSize();

  // Start render loop
  tick();

  // ── Public API ───────────────────────────────────────────────────────────────

  function resetView() {
    state.camera = resetCamera();
  }

  function fitView() {
    state.camera = makeCamera({ radius: 4.5 });
  }

  function orbitBy(deltaTheta, deltaPhi) {
    state.camera = orbitCamera(state.camera, deltaTheta, deltaPhi);
    draw();
  }

  function zoomBy(factor) {
    state.camera = zoomCamera(state.camera, factor);
    draw();
  }

  function setPalette(nextPalette) {
    state.palette = { ...(nextPalette || {}) };
    draw();
  }

  function destroy() {
    state.destroyed = true;
    if (state.animFrame) { cancelAnimationFrame(state.animFrame); state.animFrame = null; }
    if (state.resizeObserver) { state.resizeObserver.disconnect(); state.resizeObserver = null; }
    canvas.removeEventListener("pointerdown", onPointerDown);
    canvas.removeEventListener("pointermove", onPointerMove);
    canvas.removeEventListener("pointerup", onPointerUp);
    canvas.removeEventListener("wheel", onWheel);
    canvas.removeEventListener("contextmenu", onContextMenu);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }

  return Object.freeze({ resetView, fitView, orbitBy, zoomBy, setPalette, destroy });
}

// ── Canvas drawing helpers ────────────────────────────────────────────────────

function drawInsufficientData(ctx, W, H, message) {
  ctx.fillStyle = "rgba(15,31,51,0.9)";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "rgba(249,115,22,0.8)";
  ctx.font = "bold 11px monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const lines = String(message).split("\n");
  const lineH = 18;
  const startY = H / 2 - (lines.length * lineH) / 2;
  lines.forEach((line, i) => {
    ctx.fillText(line, W / 2, startY + i * lineH);
  });
}

function drawGrid(ctx, gridLines, cam, cx, cy, scale, palette = {}) {
  ctx.strokeStyle = colorWithAlpha(palette.grid || "#1f4d78", 0.3);
  ctx.lineWidth = 0.5;
  for (const [a, b] of gridLines) {
    const pa = project(a, cam, cx, cy, scale);
    const pb = project(b, cam, cx, cy, scale);
    ctx.beginPath();
    ctx.moveTo(pa.x, pa.y);
    ctx.lineTo(pb.x, pb.y);
    ctx.stroke();
  }
}

function drawAxes(ctx, axes, cam, cx, cy, scale, profile, palette = {}) {
  const dims = profile.dimensions;
  const axisData = [
    { line: [axes.xAxis[0], axes.xAxis[1]], neg: [axes.xAxis[0], axes.xNeg[1]], color: colorWithAlpha(palette.axisX || "#ef4444", 0.85), label: dims[0]?.symbol ?? "x" },
    { line: [axes.yAxis[0], axes.yAxis[1]], neg: [axes.yAxis[0], axes.yNeg[1]], color: colorWithAlpha(palette.axisY || "#22c55e", 0.85), label: dims[1]?.symbol ?? "y" },
    { line: [axes.zAxis[0], axes.zAxis[1]], neg: [axes.zAxis[0], axes.zNeg[1]], color: colorWithAlpha(palette.axisZ || "#3b82f6", 0.85), label: dims[2]?.symbol ?? "z" },
  ];
  axisData.forEach(({ line, neg, color, label }) => {
    const p0 = project(line[0], cam, cx, cy, scale);
    const p1 = project(line[1], cam, cx, cy, scale);
    const pn = project(neg[1], cam, cx, cy, scale);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
    ctx.strokeStyle = color.replace(/,[\d.]+\)$/, ",0.3)");
    ctx.lineWidth = 0.8;
    ctx.setLineDash([3, 4]);
    ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(pn.x, pn.y); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = color;
    ctx.font = "bold 10px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, p1.x + (p1.x - p0.x) * 0.08 + 8, p1.y + (p1.y - p0.y) * 0.08);
  });
}

function drawSpherePoints(ctx, obj, cam, cx, cy, scale, palette = {}) {
  const pts = obj.data;
  const projPts = pts.map((p) => project(p, cam, cx, cy, scale));
  // Sort back-to-front by depth
  projPts.sort((a, b) => b.depth - a.depth);
  projPts.forEach(({ x, y, depth }) => {
    const fade = Math.max(0, Math.min(1, (depth + 1) / (cam.radius * 2)));
    ctx.fillStyle = colorWithAlpha(palette.object || "#22d3ee", depth > 0 ? 0.15 + fade * 0.45 : 0.05 + fade * 0.15);
    ctx.beginPath();
    ctx.arc(x, y, obj.pointRadius ?? 1.5, 0, Math.PI * 2);
    ctx.fill();
  });
}

function drawTrajectory(ctx, obj, cam, cx, cy, scale, palette = {}) {
  if (!obj.data || obj.data.length < 2) return;
  const proj = obj.data.map((p) => project(p, cam, cx, cy, scale));
  ctx.strokeStyle = colorWithAlpha(palette.trajectory || "#f97316", 0.9);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(proj[0].x, proj[0].y);
  for (let i = 1; i < proj.length; i++) ctx.lineTo(proj[i].x, proj[i].y);
  ctx.stroke();
  // Draw endpoints
  proj.forEach(({ x, y }, i) => {
    ctx.fillStyle = colorWithAlpha(i === 0 ? (palette.object || "#22d3ee") : (palette.trajectory || "#f97316"), 0.9);
    ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill();
  });
}

function colorWithAlpha(hex, alpha) {
  const value = /^#[0-9a-f]{6}$/i.test(hex) ? hex.slice(1) : "000000";
  const channels = [0, 2, 4].map((offset) => parseInt(value.slice(offset, offset + 2), 16));
  return `rgba(${channels[0]},${channels[1]},${channels[2]},${alpha})`;
}

function drawHUD(ctx, W, H, profile, composition) {
  const hasCanonical = composition.some((o) =>
    o.representationType?.includes("CANONICAL")
  );
  const hasHypothetical = composition.some((o) =>
    o.representationType?.includes("HYPOTHETICAL")
  );
  const sourceSpace = sourceSpaceLabel(profile);

  ctx.font = "9px monospace";
  ctx.textAlign = "left";
  let y = 10;
  const lineH = 13;

  if (sourceSpace) {
    ctx.fillStyle = /MISMATCH/.test(sourceSpace) ? "rgba(248,113,113,0.95)" : "rgba(157,124,255,0.85)";
    ctx.fillText(sourceSpace, 10, y); y += lineH;
  }
  if (hasCanonical) {
    ctx.fillStyle = "rgba(249,115,22,0.75)";
    ctx.fillText("CANONICAL MATHEMATICAL REPRESENTATION", 10, y); y += lineH;
  }
  if (hasHypothetical) {
    ctx.fillStyle = "rgba(249,115,22,0.55)";
    ctx.fillText("HYPOTHETICAL SOURCE EXAMPLE", 10, y); y += lineH;
  }

  // Axis key
  const dims = profile.dimensions;
  ctx.textAlign = "right";
  const kx = W - 10;
  let ky = H - 10 - (dims.length > 0 ? dims.length * 13 : 0);
  ctx.fillStyle = "rgba(255,255,255,0.4)";
  ctx.fillText("DIMENSION IDENTITY", kx, ky - 4);
  for (const dim of dims) {
    ctx.fillStyle = "rgba(255,255,255,0.65)";
    ctx.fillText(`${dim.symbol} — ${dim.label}`, kx, ky + lineH);
    ky += lineH;
  }

  // Profile label
  ctx.fillStyle = "rgba(255,255,255,0.25)";
  ctx.textAlign = "center";
  ctx.fillText(profile.label, W / 2, H - 8);
}
