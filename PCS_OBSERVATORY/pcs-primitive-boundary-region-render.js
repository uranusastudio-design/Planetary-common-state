/**
 * pcs-primitive-boundary-region-render.js — how a region reaches the screen.
 *
 * The fourth identity layer of the last entry. Render mode, fill, opacity,
 * stroke width, cutaway and slice live here; the region relation, the
 * membership classifier, the provenance and the units do not, and nothing here
 * writes to them.
 *
 * Entry 16 is the one where a correct object is easiest to draw dishonestly,
 * so the spec's §21 list is the shape of this module. Each of these is a
 * picture that would be wrong about a region that is right:
 *
 *   an opaque fill that hides the inner boundary it is supposed to have
 *   a cavity filled in, so enclosed exterior reads as interior
 *   a viewport edge that looks like a wall
 *   a thick stroke read as physical thickness
 *   a valid off-origin region framed until it looks negligible
 *
 * They are marked, every one that fires, and each has a fixed specimen that
 * makes it fire and another that makes it stop.
 *
 * Framing is not a free choice here either. 16.16 says the camera follows the
 * represented geometry rather than the world origin — which is the defect
 * entry 15 failed on, written into 16's spec before 16 had any code.
 */

import { project } from "./pcs-math-renderer-3d.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import {
  REGION_STATUS, REGION_REASON, MEMBERSHIP, BOUNDARY_MEMBERSHIP,
  classify, boundaryOf, dimensionalContract,
} from "./pcs-primitive-boundary-region.js?v=closure-walks-offgraph-v45-ff5c8e6c";

/** Spec §18. All of these are T4, and none of them reaches the relation. */
export const RENDER_MODE = Object.freeze({
  BOUNDARY_ONLY: "BOUNDARY_ONLY",
  REGION_FILL: "REGION_FILL",
  BOUNDARY_AND_REGION: "BOUNDARY_AND_REGION",
  CUTAWAY: "CUTAWAY",
  SLICE: "SLICE",
  MEMBERSHIP_PROBE: "MEMBERSHIP_PROBE",
  COMPONENT_VIEW: "COMPONENT_VIEW",
});

/** Spec §21, as things that can be observed on a given picture. */
export const REGION_BOUNDARY_MARK = Object.freeze({
  INNER_BOUNDARY_HIDDEN_BY_FILL: "INNER_BOUNDARY_HIDDEN_BY_FILL",
  CAVITY_READS_AS_INTERIOR: "CAVITY_READS_AS_INTERIOR",
  VIEWPORT_EDGE_RESEMBLES_BOUNDARY: "VIEWPORT_EDGE_RESEMBLES_BOUNDARY",
  STROKE_READ_AS_THICKNESS: "STROKE_READ_AS_THICKNESS",
  OFF_ORIGIN_FRAMING_SHRINKS_REGION: "OFF_ORIGIN_FRAMING_SHRINKS_REGION",
  COMPONENTS_VISUALLY_MERGED: "COMPONENTS_VISUALLY_MERGED",
  CLIPPED_BY_VIEWPORT: "CLIPPED_BY_VIEWPORT",
  UNBOUNDED_REGION_TRUNCATED: "UNBOUNDED_REGION_TRUNCATED",
  MEMBERSHIP_PROBE_UNRESOLVED: "MEMBERSHIP_PROBE_UNRESOLVED",
  SLICE_PRESENTED_AS_GEOMETRY: "SLICE_PRESENTED_AS_GEOMETRY",
});

export const REGION_STYLE = Object.freeze({
  fill: "rgba(34, 211, 238, 0.22)",
  fillDeep: "rgba(34, 211, 238, 0.38)",
  boundary: "#22d3ee",
  innerBoundary: "#f472b6",
  cavity: "rgba(3, 7, 18, 0.9)",
  interior: "#22c55e",
  exterior: "#94a3b8",
  onBoundary: "#f59e0b",
  unknown: "#a78bfa",
  window: "#ef4444",
  label: "#e2e8f0",
});

/** Colour of a membership state. The fourth one has its own colour, not a gap. */
export const MEMBERSHIP_COLOUR = Object.freeze({
  [MEMBERSHIP.INTERIOR]: REGION_STYLE.interior,
  [MEMBERSHIP.BOUNDARY]: REGION_STYLE.onBoundary,
  [MEMBERSHIP.EXTERIOR]: REGION_STYLE.exterior,
  [MEMBERSHIP.UNKNOWN]: REGION_STYLE.unknown,
});

const refuse = (reason, detail) => Object.freeze({
  kind: "REGION_PROJECTION", status: REGION_STATUS.REGION_REFUSED, reason, detail,
});

const len3 = (a) => Math.hypot(a[0], a[1], a[2]);
const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

/** Print a number without letting binary floating point onto the page. */
export function display(value, { precision = 6, unit = null } = {}) {
  if (!Number.isFinite(value)) return "—";
  const r = Number(value.toPrecision(precision));
  const m = Math.abs(r);
  const text = (m !== 0 && (m >= 1e6 || m < 1e-4))
    ? r.toExponential(Math.max(0, precision - 1)).replace(/e([+-])(\d)$/, "e$10$2")
    : String(r);
  return unit ? `${text} ${unit}` : text;
}

// ---------------------------------------------------------------------------
// Sampling the relation into something drawable
// ---------------------------------------------------------------------------

/**
 * Classify a lattice of points inside a declared window.
 *
 * This is a *representation* of the region and says so: it is the membership
 * classifier asked a finite number of questions, not the region itself, and
 * the answers include UNKNOWN wherever the classifier gave one.
 */
export function sampleRegion(region, { window: win, resolution = 24, bandFactor = 0.5 } = {}) {
  if (!region || region.status !== REGION_STATUS.REGION_VALID) {
    return refuse(region?.reason ?? REGION_REASON.MISSING_REGION_DEFINITION, region?.detail ?? "no valid region");
  }
  if (!win || !Array.isArray(win.min) || !Array.isArray(win.max)) {
    return refuse(REGION_REASON.INVALID_PARAMETER, "sampling needs a declared window {min, max}");
  }
  if (!Number.isInteger(resolution) || resolution < 2) {
    return refuse(REGION_REASON.INVALID_PARAMETER, `resolution must be an integer of at least 2, got ${resolution}`);
  }
  if (!Number.isFinite(bandFactor) || bandFactor <= 0) {
    return refuse(REGION_REASON.INVALID_PARAMETER, `the display band factor must be positive, got ${bandFactor}`);
  }

  const step = [0, 1, 2].map((k) => (win.max[k] - win.min[k]) / (resolution - 1));
  // A lattice essentially never lands within the mathematical band of ∂Ω — at
  // 1e-9 it would take luck no grid has. So the picture uses a *display* band,
  // half a cell wide, and the samples it catches are samples NEAR ∂Ω standing
  // in for it. They are labelled that way, and the strict side of each one is
  // recorded beside it, so nothing here claims to have found the boundary.
  const displayBand = bandFactor * Math.max(...step.map(Math.abs));
  const displayTolerance = displayBand / region.ambient.characteristicLength;

  const points = [], counts = { INTERIOR: 0, NEAR_BOUNDARY: 0, EXTERIOR: 0, UNKNOWN: 0 };
  for (let i = 0; i < resolution; i += 1) {
    for (let j = 0; j < resolution; j += 1) {
      for (let k = 0; k < resolution; k += 1) {
        const P = [win.min[0] + i * step[0], win.min[1] + j * step[1], win.min[2] + k * step[2]];
        const shown = classify(region, P, { tolerance: displayTolerance });
        const near = shown.membership === MEMBERSHIP.BOUNDARY;
        const strict = near ? classify(region, P) : shown;
        const bucket = near ? "NEAR_BOUNDARY" : shown.membership;
        counts[bucket] += 1;
        if (bucket !== MEMBERSHIP.EXTERIOR) {
          points.push(Object.freeze({
            P: Object.freeze(P),
            membership: near ? MEMBERSHIP.BOUNDARY : shown.membership,
            nearBoundary: near,
            strictMembership: strict.membership,
            bandEvaluated: shown.bandEvaluated ?? null,
          }));
        }
      }
    }
  }
  return Object.freeze({
    kind: "REGION_SAMPLING",
    status: REGION_STATUS.REGION_VALID, reason: null, detail: null,
    ofRegion: region.name,
    window: Object.freeze({ min: Object.freeze([...win.min]), max: Object.freeze([...win.max]) }),
    resolution,
    spacing: Object.freeze(step),
    displayBand, bandFactor,
    points: Object.freeze(points),
    counts: Object.freeze({ ...counts }),
    isTheRegion: false,
    boundaryIsExact: false,
    note: `a finite set of answers from the membership classifier; the region is the relation, not this lattice, and the points drawn as boundary are samples within ${display(displayBand, { precision: 3 })} of ∂Ω rather than ∂Ω itself`,
  });
}

// ---------------------------------------------------------------------------
// Framing
// ---------------------------------------------------------------------------

/**
 * Scale and screen centre that put the *represented geometry* in the middle of
 * the stage.
 *
 * For an unbounded region the bounds come from the declared visualization
 * window, because there is nothing else honest to frame on — and the picture
 * then says the window is a window.
 */
export function frameRegion(region, cam, { width, height, fill = 0.42, window: win = null, sampling = null } = {}) {
  let lo = null, hi = null;
  if (sampling && sampling.points.length) {
    lo = [Infinity, Infinity, Infinity]; hi = [-Infinity, -Infinity, -Infinity];
    for (const { P } of sampling.points) {
      for (let k = 0; k < 3; k += 1) { if (P[k] < lo[k]) lo[k] = P[k]; if (P[k] > hi[k]) hi[k] = P[k]; }
    }
  } else if (win) {
    lo = [...win.min]; hi = [...win.max];
  }
  if (!lo) {
    return Object.freeze({
      scale: Math.min(width, height) * 0.3, cx: width / 2, cy: height / 2,
      centre: Object.freeze([0, 0, 0]), basis: "DEFAULT",
    });
  }

  // The camera looks *at* the region: every point is projected relative to this
  // centre. Shifting the screen position alone is not enough — project()
  // divides by depth measured from the world origin, so a region a few hundred
  // units out would be crushed by the perspective term however it was placed on
  // the stage. The grid and the axes are drawn through the same offset, so the
  // scene stays coherent and the world origin simply sits where it really is,
  // possibly outside the view.
  const centre = [0, 1, 2].map((k) => (lo[k] + hi[k]) / 2);
  const reach = Math.max(1e-12, len3(sub3(hi, centre)));
  return Object.freeze({
    scale: (Math.min(width, height) * fill) / reach,
    cx: width / 2, cy: height / 2,
    centre: Object.freeze(centre),
    reach,
    basis: sampling ? "REPRESENTED_GEOMETRY" : "DECLARED_WINDOW",
    note: "the camera is centred on the represented geometry; the world origin keeps its true place and may fall outside the view",
  });
}

// ---------------------------------------------------------------------------
// Projection, and the marks the picture earns
// ---------------------------------------------------------------------------

/**
 * Project a sampled region and collect every mark the picture crosses.
 *
 * All ten are checked on every call and all that fire are returned. Entry 12's
 * 12.10 was a boundary hidden behind another boundary, which is a boundary that
 * was not reported.
 */
export function projectRegion(region, sampling, cam, {
  cx, cy, scale, fov = 800,
  centre = [0, 0, 0],
  mode = RENDER_MODE.BOUNDARY_AND_REGION,
  opacity = 1,
  strokeWidth = 2,
  viewport = null,
  cutawayPlane = null,
  slicePlane = null,
  probes = null,
  components = null,
  declaredWindow = null,
} = {}) {
  if (!region || region.status !== REGION_STATUS.REGION_VALID) {
    return refuse(region?.reason ?? REGION_REASON.MISSING_REGION_DEFINITION, region?.detail ?? "no valid region");
  }
  if (!sampling || sampling.status !== REGION_STATUS.REGION_VALID) {
    return refuse(REGION_REASON.INVALID_PARAMETER, "projection needs a valid sampling of the region");
  }
  if (!Object.hasOwn(RENDER_MODE, mode)) {
    return refuse(REGION_REASON.INVALID_PARAMETER, `unknown render mode ${mode}`);
  }
  if (!Number.isFinite(opacity) || opacity <= 0 || opacity > 1) {
    return refuse(REGION_REASON.INVALID_PARAMETER, `opacity must be in (0, 1], got ${opacity}`);
  }

  const at = (p) => {
    const r = project(sub3(p, centre), cam, cx, cy, scale, fov);
    return Object.freeze({ x: r.x, y: r.y, depth: r.depth });
  };
  const showsFill = mode === RENDER_MODE.REGION_FILL || mode === RENDER_MODE.BOUNDARY_AND_REGION || mode === RENDER_MODE.CUTAWAY;
  const showsBoundary = mode !== RENDER_MODE.REGION_FILL && mode !== RENDER_MODE.MEMBERSHIP_PROBE;

  // Which sampled points survive the cutaway, and which the cutaway revealed.
  const side = (P, plane) => (P[0] * plane.normal[0] + P[1] * plane.normal[1] + P[2] * plane.normal[2]) - plane.offset;
  const kept = [], removed = [];
  for (const s of sampling.points) {
    if (mode === RENDER_MODE.CUTAWAY && cutawayPlane && side(s.P, cutawayPlane) > 0) removed.push(s);
    else kept.push(s);
  }

  const drawn = kept.map((s) => Object.freeze({ ...s, at: at(s.P) }));
  const interior = drawn.filter((s) => s.membership === MEMBERSHIP.INTERIOR);
  const boundary = drawn.filter((s) => s.membership === MEMBERSHIP.BOUNDARY);
  const unknown = drawn.filter((s) => s.membership === MEMBERSHIP.UNKNOWN);

  const marks = [];
  const mark = (cause, note, extra = {}) => marks.push(Object.freeze({ cause, note, ...extra }));

  // 1 — a fill dense enough to hide boundary samples behind it.
  const innerHidden = showsFill && opacity >= 0.95 && boundary.length > 0
    && mode !== RENDER_MODE.CUTAWAY && mode !== RENDER_MODE.SLICE;
  if (innerHidden) {
    mark(REGION_BOUNDARY_MARK.INNER_BOUNDARY_HIDDEN_BY_FILL,
      `an opaque fill covers ${boundary.length} boundary sample(s); an inner boundary drawn under it cannot be inspected`,
      { opacity, hidden: boundary.length });
  }

  // 2 — a cavity that the fill turns into interior. The classifier says the
  //     cavity is exterior; the picture must not say otherwise.
  if (showsFill && region.definitionClass === "BOOLEAN_CONSTRUCTION" && region.operation === "DIFFERENCE" && opacity >= 0.95) {
    mark(REGION_BOUNDARY_MARK.CAVITY_READS_AS_INTERIOR,
      "this region has an enclosed exterior, and an opaque fill in front of it reads as though the cavity were filled",
      { opacity });
  }

  // 3 — an unbounded region shown inside a window, and 4 — the window's edge.
  if (region.bounded === false) {
    mark(REGION_BOUNDARY_MARK.UNBOUNDED_REGION_TRUNCATED,
      "the region is unbounded; what is shown is a declared visualization window, and the truncation is a rendering operation",
      { window: declaredWindow ?? sampling.window });
    mark(REGION_BOUNDARY_MARK.VIEWPORT_EDGE_RESEMBLES_BOUNDARY,
      "the window edge is not ∂Ω; it is drawn dashed so it cannot be read as a wall",
      { drawnAs: "DASHED" });
  }

  // 5 — a stroke wide enough to be read as thickness.
  if (showsBoundary && boundary.length > 1) {
    const spans = [];
    for (let i = 1; i < Math.min(boundary.length, 64); i += 1) {
      spans.push(Math.hypot(boundary[i].at.x - boundary[i - 1].at.x, boundary[i].at.y - boundary[i - 1].at.y));
    }
    const median = spans.length ? spans.sort((a, b) => a - b)[Math.floor(spans.length / 2)] : 0;
    if (median > 0 && strokeWidth > median) {
      mark(REGION_BOUNDARY_MARK.STROKE_READ_AS_THICKNESS,
        `the stroke is ${display(strokeWidth / median, { precision: 3 })}× the spacing of the boundary samples; at this width it reads as a shell rather than a locus`,
        { strokeWidth, sampleSpacing: median });
    }
  }

  // 6 — framing that leaves a valid region as a speck.
  if (viewport && drawn.length) {
    const xs = drawn.map((s) => s.at.x), ys = drawn.map((s) => s.at.y);
    const spanX = Math.max(...xs) - Math.min(...xs), spanY = Math.max(...ys) - Math.min(...ys);
    const span = Math.max(spanX, spanY);
    if (span < Math.min(viewport.width, viewport.height) * 0.1) {
      mark(REGION_BOUNDARY_MARK.OFF_ORIGIN_FRAMING_SHRINKS_REGION,
        `the region occupies ${display(span, { precision: 3 })}px of a ${viewport.width}×${viewport.height} stage; a valid region framed this small reads as negligible`,
        { span });
    }
    const outside = drawn.filter((s) => s.at.x < 0 || s.at.y < 0 || s.at.x > viewport.width || s.at.y > viewport.height).length;
    if (outside > 0) {
      mark(REGION_BOUNDARY_MARK.CLIPPED_BY_VIEWPORT,
        `${outside} of ${drawn.length} drawn samples fall outside the ${viewport.width}×${viewport.height} viewport`,
        { outside, total: drawn.length });
    }
  }

  // 7 — components that touch on screen while being apart in space.
  if (Array.isArray(components) && components.length > 1 && mode === RENDER_MODE.COMPONENT_VIEW) {
    mark(REGION_BOUNDARY_MARK.COMPONENTS_VISUALLY_MERGED,
      `${components.length} components are shown; they remain distinguishable only while the view keeps them apart`,
      { components: components.length, distinguishable: true });
  }

  // 8 — probes whose answer is UNKNOWN, which must be visible as such.
  const probed = Array.isArray(probes)
    ? probes.map((P) => {
      const c = classify(region, P);
      return Object.freeze({ P: Object.freeze([...P]), membership: c.membership, bandEvaluated: c.bandEvaluated ?? null, at: at(P) });
    })
    : null;
  if (probed && probed.some((p) => p.membership === MEMBERSHIP.UNKNOWN)) {
    mark(REGION_BOUNDARY_MARK.MEMBERSHIP_PROBE_UNRESOLVED,
      `${probed.filter((p) => p.membership === MEMBERSHIP.UNKNOWN).length} probe(s) returned UNKNOWN; that is an answer and is drawn in its own colour`,
      { unknown: probed.filter((p) => p.membership === MEMBERSHIP.UNKNOWN).length });
  }

  // 9 — a slice is a view, and the picture says so.
  if (mode === RENDER_MODE.SLICE) {
    if (!slicePlane) return refuse(REGION_REASON.INVALID_PARAMETER, "SLICE needs a declared plane");
    mark(REGION_BOUNDARY_MARK.SLICE_PRESENTED_AS_GEOMETRY,
      "what is shown is Ω ∩ P, a derived view; its in-plane outline is not asserted to be ∂Ω ∩ P",
      { derived: true });
  }

  return Object.freeze({
    kind: "REGION_PROJECTION",
    status: REGION_STATUS.REGION_VALID, reason: null, detail: null,
    mode, opacity, strokeWidth,
    interior: Object.freeze(interior),
    boundary: Object.freeze(boundary),
    unknown: Object.freeze(unknown),
    removedByCutaway: Object.freeze(removed.map((s) => Object.freeze({ ...s, at: at(s.P) }))),
    probes: probed ? Object.freeze(probed) : null,
    showsFill, showsBoundary,
    marks: Object.freeze(marks),
    // The relation rides along so a readout never reconstructs it from pixels.
    regionIdentity: Object.freeze({
      name: region.name, definitionClass: region.definitionClass,
      interiorSide: region.interiorSide, boundaryMembership: region.boundaryMembership,
      bounded: region.bounded, regularity: region.regularity,
    }),
    provenance: Object.freeze({ region: region.provenance, boundary: region.boundaryProvenance }),
  });
}

// ---------------------------------------------------------------------------
// Drawing
// ---------------------------------------------------------------------------

export function drawRegion(ctx, projected, style = REGION_STYLE, { pointRadius = 2.2 } = {}) {
  if (!projected || projected.status !== REGION_STATUS.REGION_VALID) return;

  // The colours are the membership colours, so the key and the picture say the
  // same thing. Painting interior and boundary alike would be a legend that
  // lies about its own drawing.
  if (projected.showsFill) {
    ctx.globalAlpha = projected.opacity * 0.6;
    ctx.fillStyle = MEMBERSHIP_COLOUR[MEMBERSHIP.INTERIOR];
    for (const s of projected.interior) {
      ctx.beginPath();
      ctx.arc(s.at.x, s.at.y, pointRadius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  if (projected.showsBoundary) {
    ctx.fillStyle = MEMBERSHIP_COLOUR[MEMBERSHIP.BOUNDARY];
    for (const s of projected.boundary) {
      ctx.beginPath();
      ctx.arc(s.at.x, s.at.y, Math.max(pointRadius, projected.strokeWidth / 2), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // UNKNOWN has its own colour so it cannot be read as one of the three.
  ctx.fillStyle = MEMBERSHIP_COLOUR[MEMBERSHIP.UNKNOWN];
  for (const s of projected.unknown) {
    ctx.beginPath();
    ctx.arc(s.at.x, s.at.y, pointRadius, 0, Math.PI * 2);
    ctx.fill();
  }

  if (projected.probes) {
    for (const p of projected.probes) {
      ctx.fillStyle = MEMBERSHIP_COLOUR[p.membership];
      ctx.beginPath();
      ctx.arc(p.at.x, p.at.y, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/**
 * The declared visualization window of an unbounded region, dashed, so that the
 * edge cannot be mistaken for ∂Ω. Returns false when there is nothing to draw,
 * which is the case for a bounded region.
 */
export function drawWindowEdge(ctx, projected, box, style = REGION_STYLE) {
  if (!projected || !projected.marks.some((m) => m.cause === REGION_BOUNDARY_MARK.UNBOUNDED_REGION_TRUNCATED)) return false;
  ctx.save();
  ctx.strokeStyle = style.window;
  ctx.setLineDash([6, 5]);
  ctx.lineWidth = 1.4;
  ctx.strokeRect(box.x, box.y, box.width, box.height);
  ctx.setLineDash([]);
  ctx.fillStyle = style.window;
  ctx.font = "10px ui-monospace, monospace";
  ctx.fillText("visualization window — not ∂Ω", box.x + 6, box.y + 14);
  ctx.restore();
  return true;
}

// ---------------------------------------------------------------------------
// Readout
// ---------------------------------------------------------------------------

/**
 * Everything the page prints, with the relation, its provenance, the sampling
 * and the picture kept apart — and the dimensional contract as three numbers
 * rather than one.
 */
export function regionReadout(region, sampling, projected) {
  if (!region || region.status !== REGION_STATUS.REGION_VALID) {
    return Object.freeze({ note: region?.reason ?? "no region", detail: region?.detail ?? null });
  }
  const d = dimensionalContract(region);
  const b = boundaryOf(region);
  return Object.freeze({
    relation: Object.freeze({
      name: region.name,
      definitionClass: region.definitionClass,
      interiorSide: region.interiorSide,
      boundaryMembership: region.boundaryMembership,
      bounded: region.bounded,
      regularity: region.regularity,
      frame: region.ambient.frame,
      unit: region.ambient.unit,
    }),
    dimensions: Object.freeze({
      ambient: d.ambient_dimension,
      region: d.region_intrinsic_dimension,
      boundary: d.boundary_intrinsic_dimension,
      text: `(${d.tuple.join(", ")})`,
    }),
    boundary: Object.freeze({
      provenance: b.provenance,
      membershipInRegion: b.membershipInRegion,
      intrinsicDimension: b.intrinsicDimension,
    }),
    provenance: Object.freeze({ region: region.provenance, boundary: region.boundaryProvenance }),
    sampling: sampling && sampling.status === REGION_STATUS.REGION_VALID
      ? Object.freeze({
        resolution: sampling.resolution,
        counts: sampling.counts,
        isTheRegion: false,
        note: sampling.note,
      })
      : null,
    render: projected && projected.status === REGION_STATUS.REGION_VALID
      ? Object.freeze({ mode: projected.mode, opacity: projected.opacity, strokeWidth: projected.strokeWidth })
      : null,
    marks: projected?.marks ?? Object.freeze([]),
  });
}

/**
 * Does changing the render mode leave the relation alone? The check the page
 * and the test both run, so they are asking the same question.
 */
export function identityUnchangedAcross(projections) {
  if (!Array.isArray(projections) || projections.length < 2) return false;
  const key = (p) => JSON.stringify(p.regionIdentity) + "|" + JSON.stringify(p.provenance);
  const first = key(projections[0]);
  return projections.every((p) => key(p) === first);
}

/** No raw binary floating point in a readout's printed strings. */
export function readoutIsTruthfullyFormatted(readout) {
  const bad = /\d\.\d*(0{6,}|9{6,})\d/;
  const walk = (v) => {
    if (typeof v === "string") return !bad.test(v);
    if (Array.isArray(v)) return v.every(walk);
    if (v && typeof v === "object") return Object.values(v).every(walk);
    return true;
  };
  return walk(readout);
}

export { BOUNDARY_MEMBERSHIP };
