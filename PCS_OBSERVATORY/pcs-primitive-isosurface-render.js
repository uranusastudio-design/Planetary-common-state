/**
 * pcs-primitive-isosurface-render.js — how a level set reaches the screen.
 *
 * The fourth identity layer, and the only one that lives here. Opacity,
 * colour, lighting, wireframe, clipping and which normals are used for
 * shading are this module's business; the field, the level, the extraction
 * and its mesh are not, and nothing here writes to them.
 *
 * The one thing this module must never help with is the promotion the entry
 * exists to refuse. A shaded, smooth-looking surface is the most persuasive
 * picture in the whole dictionary, and it is evidence of nothing: the
 * shading normals that make it smooth are `MESH_VERTEX_SHADING_NORMAL`, an
 * average of face normals, and they are not ∇f/‖∇f‖ however close they look.
 * So the readout carries which normals were drawn, and smooth shading is
 * reported as a rendering choice rather than a property of the level set.
 *
 * Visibility boundaries are marked, never a refusal, and **all of them are
 * reported** — a boundary hidden by another boundary is a boundary that was
 * not reported, which entry 12 learned the hard way.
 */

import { project } from "./pcs-math-renderer-3d.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import {
  ISO_STATUS, ISO_REASON, NORMAL_KIND, LEVEL_SET_RESULT,
  faceNormal, vertexShadingNormals, meshEstimates,
} from "./pcs-primitive-isosurface.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { MESH_STATUS, watertightness } from "./pcs-primitive-mesh.js?v=closure-walks-offgraph-v45-ff5c8e6c";

export const ISO_BOUNDARY = Object.freeze({
  BACKFACE_HIDDEN: "ISOSURFACE_BACKFACE_HIDDEN",
  SELF_OCCLUSION: "ISOSURFACE_SELF_OCCLUSION",
  OUTSIDE_VIEWPORT: "ISOSURFACE_OUTSIDE_VIEWPORT",
  SUBPIXEL_FACE: "ISOSURFACE_SUBPIXEL_FACE",
  TRANSPARENCY_STACKED: "ISOSURFACE_TRANSPARENCY_STACKED",
  CLIPPED_BY_VIEW: "ISOSURFACE_CLIPPED_BY_VIEW",
  LEGEND_OCCLUDED: "ISOSURFACE_LEGEND_OCCLUDED",
});

/** Which normals a page chose to shade with. Reported, never assumed. */
export const SHADING = Object.freeze({
  FLAT_FACE_NORMALS: "FLAT_FACE_NORMALS",
  SMOOTH_VERTEX_NORMALS: "SMOOTH_VERTEX_NORMALS",
});

export const ISO_STYLE = Object.freeze({
  surface: "#38bdf8",
  surfaceFar: "rgba(56,189,248,0.35)",
  wireframe: "rgba(226,232,240,0.35)",
  backface: "rgba(148,163,184,0.45)",
  critical: "#f59e0b",
  empty: "#9fb7d5",
  label: "#e2e8f0",
});

const refuse = (reason, detail) => Object.freeze({
  kind: "ISOSURFACE_PROJECTION", status: ISO_STATUS.ISO_REFUSED, reason, detail,
  faces: Object.freeze([]), boundaries: Object.freeze([]),
});

const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const len3 = (a) => Math.hypot(a[0], a[1], a[2]);
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/**
 * Fit the extraction into the stage. Rule 5. One scale on the projection,
 * touching nothing — and the readout says the view was fitted, so the scale
 * is never mistaken for the level set's size.
 */
export function isoViewScale(extraction, { width, height, fill = 0.42 }) {
  if (!extraction || !extraction.mesh) return 1;
  const reach = extraction.mesh.vertices.reduce((m, v) => Math.max(m, len3(v)), 0);
  return (Math.min(width, height) * fill) / Math.max(1e-12, reach);
}

/**
 * Project an extraction. `shading` says which normals were used, and that
 * choice travels to the readout rather than being implied by how smooth the
 * result looks.
 */
export function projectIsosurface(extraction, cam, {
  cx, cy, scale, fov = 800, shading = SHADING.FLAT_FACE_NORMALS,
  light = [0.4, 0.5, 0.75], opacity = 1, subpixel = 1,
  viewport = null, legendBox = null, padBox = null,
}) {
  if (!extraction || extraction.status !== ISO_STATUS.ISO_VALID) {
    return refuse(extraction?.reason ?? ISO_REASON.FIELD_MISSING, extraction?.detail ?? "no valid extraction");
  }
  if (!extraction.mesh) {
    // An empty extraction is a result, drawn as nothing and said out loud.
    return Object.freeze({
      kind: "ISOSURFACE_PROJECTION", status: ISO_STATUS.ISO_VALID, reason: null, detail: null,
      empty: true, faces: Object.freeze([]), boundaries: Object.freeze([]),
      shading, levelSetIdentity: extraction.levelSetIdentity, extractionId: extraction.extractionId,
      note: extraction.note,
    });
  }

  const m = extraction.mesh;
  const at = (p) => { const r = project(p, cam, cx, cy, scale, fov); return Object.freeze({ x: r.x, y: r.y, depth: r.depth }); };
  const screen = m.vertices.map(at);
  const smooth = shading === SHADING.SMOOTH_VERTEX_NORMALS ? vertexShadingNormals(m) : null;
  const lightLen = len3(light) || 1;
  const L = light.map((x) => x / lightLen);

  const view = viewDirectionOf(cam);
  let backfacing = 0, tiny = 0, outside = 0;

  const faces = m.faces.map((f, i) => {
    const [a, b, c] = f;
    const fn = faceNormal(m.vertices[a], m.vertices[b], m.vertices[c]);
    const n = fn.normal ?? [0, 0, 1];
    // Which way it faces is a fact about the view, reported rather than used
    // to drop the face: culling would hide something the data contains.
    const facingAway = dot3(n, view) > 0;
    if (facingAway) backfacing += 1;

    const pa = screen[a], pb = screen[b], pc = screen[c];
    const areaPx = Math.abs((pb.x - pa.x) * (pc.y - pa.y) - (pc.x - pa.x) * (pb.y - pa.y)) / 2;
    if (areaPx < subpixel) tiny += 1;
    if (viewport) {
      for (const p of [pa, pb, pc]) {
        if (p.x < 0 || p.x > viewport.width || p.y < 0 || p.y > viewport.height) { outside += 1; break; }
      }
    }

    // Lambert, from whichever normals the caller chose.
    //
    // Flat shading gives the triangle one value from its own normal. Smooth
    // shading gives each *vertex* its own value from the averaged normal
    // there, and the three are carried separately so the painter can
    // interpolate across the face. Averaging them into a single number would
    // still draw a facet, and then the mode would claim a smoothness the
    // picture never shows — which is the one illusion this entry exists to
    // let a person see and distrust.
    const shade = (nn) => Math.max(0.12, Math.abs(dot3(nn, L)));
    const lit = shade(n);
    const vertexLight = smooth
      ? [a, b, c].map((v) => (smooth.normals[v] ? shade(smooth.normals[v]) : lit))
      : null;

    return Object.freeze({
      index: i, a: pa, b: pb, c: pc,
      depth: (pa.depth + pb.depth + pc.depth) / 3,
      areaPx, facingAway,
      light: vertexLight ? (vertexLight[0] + vertexLight[1] + vertexLight[2]) / 3 : lit,
      vertexLight: vertexLight ? Object.freeze(vertexLight) : null,
      normalKind: smooth ? NORMAL_KIND.MESH_VERTEX_SHADING : NORMAL_KIND.MESH_FACE,
    });
  }).sort((p, q) => q.depth - p.depth);

  const boundaries = [];
  if (backfacing) {
    boundaries.push(Object.freeze({
      cause: ISO_BOUNDARY.BACKFACE_HIDDEN, count: backfacing,
      note: `${backfacing} of ${m.faceCount} faces point away from the view; they are in the mesh and behind what is drawn`,
    }));
  }
  if (backfacing && backfacing < m.faceCount) {
    boundaries.push(Object.freeze({
      cause: ISO_BOUNDARY.SELF_OCCLUSION, count: m.faceCount - backfacing,
      note: "the near side of the surface hides the far side; nothing was removed from the mesh",
    }));
  }
  if (tiny) {
    boundaries.push(Object.freeze({
      cause: ISO_BOUNDARY.SUBPIXEL_FACE, count: tiny,
      note: `${tiny} face(s) project smaller than ${subpixel}px²; they are in the mesh and not on the screen`,
    }));
  }
  if (outside) {
    boundaries.push(Object.freeze({
      cause: ISO_BOUNDARY.OUTSIDE_VIEWPORT, count: outside,
      note: `${outside} face(s) fall partly outside the stage`,
    }));
  }
  if (opacity < 1) {
    boundaries.push(Object.freeze({
      cause: ISO_BOUNDARY.TRANSPARENCY_STACKED, count: faces.length,
      note: `at opacity ${Number(opacity.toPrecision(3))} the near and far sides overlay each other; what is read is a sum of layers, not one surface`,
    }));
  }
  if (legendBox && padBox) {
    const hidden = legendBox.x < padBox.x + padBox.width && legendBox.x + legendBox.width > padBox.x
      && legendBox.y < padBox.y + padBox.height && legendBox.y + legendBox.height > padBox.y;
    if (hidden) {
      boundaries.push(Object.freeze({
        cause: ISO_BOUNDARY.LEGEND_OCCLUDED, count: 1,
        note: "a reading that points at a covered legend is not a presentation",
      }));
    }
  }

  return Object.freeze({
    kind: "ISOSURFACE_PROJECTION", status: ISO_STATUS.ISO_VALID, reason: null, detail: null,
    empty: false,
    faces: Object.freeze(faces),
    boundaries: Object.freeze(boundaries),
    shading, opacity,
    // Both travel untouched, so a page cannot present the extraction as the
    // level set or one resolution as a different surface.
    levelSetIdentity: extraction.levelSetIdentity,
    extractionId: extraction.extractionId,
    viewDirection: view,
  });
}

/** The camera's forward direction, read off the projection, as entry 11 has it. */
export function viewDirectionOf(cam) {
  const st = Math.sin(cam.theta), ct = Math.cos(cam.theta);
  const sp = Math.sin(cam.phi), cp = Math.cos(cam.phi);
  return Object.freeze([-st * cp, ct * cp, -sp]);
}

/** Paint a projected extraction. Drawing never reaches back into the mesh. */
export function drawIsosurface(ctx, projected, style = ISO_STYLE, { wireframe = false, opacity = 1 } = {}) {
  if (!projected || projected.status !== ISO_STATUS.ISO_VALID || projected.empty) return;
  ctx.save();
  ctx.globalAlpha = Math.max(0.05, Math.min(1, opacity));
  for (const f of projected.faces) {
    // A back face is drawn, in its own colour. Culling it would hide part of
    // what the extraction contains.
    const base = f.facingAway ? style.backface : style.surface;
    ctx.beginPath();
    ctx.moveTo(f.a.x, f.a.y); ctx.lineTo(f.b.x, f.b.y); ctx.lineTo(f.c.x, f.c.y);
    ctx.closePath();
    if (!f.facingAway && f.vertexLight) {
      // Interpolate across the face between its lightest and darkest
      // vertices. It is an approximation of Gouraud shading with one
      // gradient, and it is enough to make the facets disappear — which is
      // the point: the viewer should see how convincing it is.
      ctx.fillStyle = gouraud(ctx, f, base);
    } else {
      ctx.fillStyle = f.facingAway ? base : shadeColour(base, f.light);
    }
    ctx.fill();
    if (wireframe) {
      ctx.strokeStyle = style.wireframe;
      ctx.lineWidth = 0.5;
      ctx.stroke();
    }
  }
  ctx.restore();
}

/**
 * A linear gradient across a triangle, from its darkest vertex to its
 * lightest. Visual only, like everything else in this module.
 */
function gouraud(ctx, f, base) {
  const pts = [f.a, f.b, f.c], lv = f.vertexLight;
  let lo = 0, hi = 0;
  for (let i = 1; i < 3; i += 1) { if (lv[i] < lv[lo]) lo = i; if (lv[i] > lv[hi]) hi = i; }
  if (lo === hi) return shadeColour(base, lv[0]);
  const g = ctx.createLinearGradient(pts[lo].x, pts[lo].y, pts[hi].x, pts[hi].y);
  g.addColorStop(0, shadeColour(base, lv[lo]));
  g.addColorStop(1, shadeColour(base, lv[hi]));
  return g;
}

/** Lambert shading of a hex colour. Visual only. */
function shadeColour(hex, k) {
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
  if (!m) return hex;
  const [r, g, b] = [1, 2, 3].map((i) => Math.round(parseInt(m[i], 16) * k));
  return `rgb(${r}, ${g}, ${b})`;
}

/** A critical level draws as the point it is, never as a small sphere. */
export function drawCriticalPoint(ctx, cam, P, { cx, cy, scale, fov = 800 }, style = ISO_STYLE) {
  const r = project(P, cam, cx, cy, scale, fov);
  ctx.save();
  ctx.strokeStyle = style.critical;
  ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.arc(r.x, r.y, 4, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(r.x - 7, r.y); ctx.lineTo(r.x + 7, r.y); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(r.x, r.y - 7); ctx.lineTo(r.x, r.y + 7); ctx.stroke();
  ctx.restore();
}

/**
 * What the readout should say — the four layers in order, so a page cannot
 * present the extraction as the level set. `shading` is included because
 * smooth shading is the most persuasive lie available here.
 */
export function isoReadout(ls, extraction, projected, { referenceArea = null, referenceVolume = null } = {}) {
  if (!ls || ls.status !== ISO_STATUS.ISO_VALID) {
    return Object.freeze({ note: ls?.reason ?? "no level set", detail: ls?.detail ?? null });
  }
  const estimates = extraction && extraction.status === ISO_STATUS.ISO_VALID
    ? meshEstimates(extraction, { referenceArea, referenceVolume })
    : null;
  const w = extraction?.mesh ? watertightness(extraction.mesh) : null;
  return Object.freeze({
    field: Object.freeze({ id: ls.identity.fieldId, domain: ls.identity.domain, valueSource: ls.identity.valueSource }),
    levelSet: Object.freeze({ isovalue: ls.isovalue, identity: ls.identity }),
    extraction: extraction && extraction.status === ISO_STATUS.ISO_VALID
      ? Object.freeze({ id: extraction.extractionId, ...extraction.extraction, triangles: extraction.triangles, empty: extraction.empty })
      : null,
    render: Object.freeze({
      shading: projected?.shading ?? null,
      normalsDrawn: projected?.shading === SHADING.SMOOTH_VERTEX_NORMALS ? NORMAL_KIND.MESH_VERTEX_SHADING : NORMAL_KIND.MESH_FACE,
      opacity: projected?.opacity ?? null,
      note: projected?.shading === SHADING.SMOOTH_VERTEX_NORMALS
        ? "smooth shading uses averaged face normals; it is a rendering choice and says nothing about whether S_c is smooth"
        : null,
    }),
    estimates,
    watertight: w ? w.status : null,
    watertightReasons: w ? w.reasons : null,
    boundaries: projected?.boundaries ?? Object.freeze([]),
  });
}
