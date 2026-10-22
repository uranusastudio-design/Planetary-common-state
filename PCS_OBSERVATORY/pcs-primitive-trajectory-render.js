/**
 * pcs-primitive-trajectory-render.js — how a trajectory reaches the screen.
 *
 * The fourth identity layer, and the only one that lives here. Render mode,
 * colour ramp, marker size, trail length, glyph scale and playback rate are
 * this module's business; the times, the positions, the provenance and the
 * solver are not, and nothing here writes to them.
 *
 * The one confusion this module exists to prevent:
 *
 *   PLAYBACK ×4   the animation is running four times faster
 *   SPEED 4 m/s   the object is moving at four metres a second
 *
 * They are different quantities with different units and they are never
 * printed in a way that lets one be read as the other. Dragging playback
 * changes the first and cannot change the second.
 *
 * The second is what entry 15 is for: drawing the whole trajectory at once as
 * a 3D curve **collapses the time**. Nothing about the picture says which end
 * is earlier. That is not a defect to be fixed — it is a property of the
 * representation, so it is marked, and a mode that does encode time exists so
 * that the mark can be seen to appear and to go away.
 *
 * Ten visibility boundaries, all of them reported. Entry 12's 12.10 was a
 * boundary hidden behind another boundary, which is a boundary that was not
 * reported.
 */

import { project } from "./pcs-math-renderer-3d.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import {
  TRAJECTORY_STATUS, TRAJECTORY_REASON, DERIVATIVE_SOURCE,
  spatialSelfIntersections, analyticVelocity, estimatedVelocity,
} from "./pcs-primitive-trajectory.js?v=closure-walks-offgraph-v45-ff5c8e6c";

/** The ten boundaries of spec section P. Marked, never a rejection. */
export const TRAJECTORY_BOUNDARY = Object.freeze({
  TIME_COLLAPSED_IN_SPATIAL_VIEW: "TRAJECTORY_TIME_COLLAPSED_IN_SPATIAL_VIEW",
  SPATIAL_SELF_INTERSECTION: "TRAJECTORY_SPATIAL_SELF_INTERSECTION",
  PROJECTION_OVERLAP: "TRAJECTORY_PROJECTION_OVERLAP",
  SPARSE_SAMPLING_LINEARIZATION: "TRAJECTORY_SPARSE_SAMPLING_LINEARIZATION",
  DENSE_SAMPLING_OCCLUSION: "TRAJECTORY_DENSE_SAMPLING_OCCLUSION",
  TIME_COLOR_UNRESOLVED: "TRAJECTORY_TIME_COLOR_UNRESOLVED",
  DIRECTION_GLYPH_OCCLUSION: "TRAJECTORY_DIRECTION_GLYPH_OCCLUSION",
  CLIPPED_BY_VIEWPORT: "TRAJECTORY_CLIPPED_BY_VIEWPORT",
  MARKER_OVERLAP: "TRAJECTORY_MARKER_OVERLAP",
  TEMPORAL_COMPRESSION: "TRAJECTORY_TEMPORAL_COMPRESSION",
});

/** Spec section Q. All of these are T4 and none of them reaches T1. */
export const RENDER_MODE = Object.freeze({
  SPATIAL_POLYLINE: "SPATIAL_POLYLINE",
  TIME_COLORED_PATH: "TIME_COLORED_PATH",
  MOVING_MARKER: "MOVING_MARKER",
  POINT_SAMPLES: "POINT_SAMPLES",
  TRAIL: "TRAIL",
  VELOCITY_GLYPHS: "VELOCITY_GLYPHS",
});

/** Which modes carry the temporal coordinate into the picture. */
const MODES_ENCODING_TIME = Object.freeze([
  RENDER_MODE.TIME_COLORED_PATH, RENDER_MODE.MOVING_MARKER, RENDER_MODE.TRAIL,
]);

export const TRAJECTORY_STYLE = Object.freeze({
  ramp: Object.freeze(["#1e3a8a", "#1d4ed8", "#0891b2", "#22c55e", "#eab308", "#f97316", "#ef4444"]),
  line: "#94a3b8",
  marker: "#f59e0b",
  sample: "#e2e8f0",
  glyph: "#22d3ee",
  crossing: "#f472b6",
  label: "#e2e8f0",
});

const refuse = (reason, detail) => Object.freeze({
  kind: "TRAJECTORY_PROJECTION", status: TRAJECTORY_STATUS.TRAJECTORY_REFUSED, reason, detail,
});

const len2 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const num = (v, p = 6) => Number(v.toPrecision(p));

/**
 * Print a number without letting binary floating point leak into the page.
 * Entry 12's 12.8 was `0.13999999999999999` on screen; formatting is
 * correctness, not decoration.
 */
export function display(value, { precision = 6, unit = null } = {}) {
  if (!Number.isFinite(value)) return "—";
  const rounded = Number(value.toPrecision(precision));
  const magnitude = Math.abs(rounded);
  const text = (magnitude !== 0 && (magnitude >= 1e6 || magnitude < 1e-4))
    ? rounded.toExponential(Math.max(0, precision - 1)).replace(/e([+-])(\d)$/, "e$10$2")
    : String(rounded);
  return unit ? `${text} ${unit}` : text;
}

// ---------------------------------------------------------------------------
// Playback — an animation rate, and never a speed
// ---------------------------------------------------------------------------

/**
 * A playback plan. The multiplier is how fast the animation runs, in animation
 * seconds per physical second; it carries its own unit precisely so it cannot
 * be printed beside a speed and read as one.
 *
 * `physicalSpeedUnaffected` is not decoration: it is the claim the acceptance
 * gate checks, and the renderer has no route by which it could be false.
 */
export function playbackPlan({ multiplier = 1, timeUnit = "second" } = {}) {
  if (!Number.isFinite(multiplier) || multiplier <= 0) {
    return refuse(TRAJECTORY_REASON.TIME_NON_FINITE, `a playback multiplier must be positive and finite, got ${multiplier}`);
  }
  return Object.freeze({
    kind: "PLAYBACK_PLAN",
    status: TRAJECTORY_STATUS.TRAJECTORY_VALID, reason: null, detail: null,
    multiplier,
    quantity: "ANIMATION_RATE",
    unit: `${timeUnit} of trajectory per ${timeUnit} of wall clock`,
    label: `PLAYBACK ×${display(multiplier, { precision: 4 })}`,
    isPhysicalSpeed: false,
    physicalSpeedUnaffected: true,
    note: "this is how fast the picture moves; the object's speed is a separate row and this control cannot reach it",
  });
}

/**
 * The physical speed row, beside the playback row and never merged with it.
 * It says which layer answered — the closed form, or a difference of samples.
 */
export function physicalSpeedRow(traj, t, { unit = null } = {}) {
  const analytic = analyticVelocity(traj, t);
  if (analytic.status === TRAJECTORY_STATUS.TRAJECTORY_VALID) {
    return Object.freeze({
      kind: "PHYSICAL_SPEED",
      value: analytic.magnitude,
      source: DERIVATIVE_SOURCE.ANALYTIC_VELOCITY,
      quantity: "PHYSICAL_SPEED",
      label: `SPEED ${display(analytic.magnitude, { unit })}`,
      isPlaybackRate: false,
      t,
    });
  }
  const est = estimatedVelocity(traj);
  if (!est || !est.magnitudes.length) {
    return Object.freeze({
      kind: "PHYSICAL_SPEED", value: null, source: null, quantity: "PHYSICAL_SPEED",
      label: "SPEED —", isPlaybackRate: false, t,
      note: "too few samples to estimate a speed, and none was invented",
    });
  }
  // Nearest sample time; the value is an estimate and the row says so.
  let best = 0;
  for (let i = 1; i < est.sampleTimes.length; i += 1) {
    if (Math.abs(est.sampleTimes[i] - t) < Math.abs(est.sampleTimes[best] - t)) best = i;
  }
  return Object.freeze({
    kind: "PHYSICAL_SPEED",
    value: est.magnitudes[best],
    source: DERIVATIVE_SOURCE.ESTIMATED_VELOCITY,
    quantity: "PHYSICAL_SPEED",
    label: `SPEED ≈ ${display(est.magnitudes[best], { unit })} (estimated)`,
    isPlaybackRate: false,
    t: est.sampleTimes[best],
    estimator: est.estimator,
  });
}

// ---------------------------------------------------------------------------
// Time encoding
// ---------------------------------------------------------------------------

/** Colour for a value within a range. Visual only. */
export function colourFor(value, [lo, hi], ramp = TRAJECTORY_STYLE.ramp) {
  if (!(hi > lo)) return ramp[0];
  const t = Math.min(1, Math.max(0, (value - lo) / (hi - lo)));
  return ramp[Math.min(ramp.length - 1, Math.floor(t * (ramp.length - 1)))];
}

/**
 * Does this mode encode time, and can the encoding be seen?
 *
 * A time ramp is useless when every sample falls in one band of it, so the
 * number of bands actually reached is counted rather than assumed. That count
 * is what `TIME_COLOR_UNRESOLVED` is raised from.
 */
export function timeEncodingPlan(traj, { mode = RENDER_MODE.SPATIAL_POLYLINE, ramp = TRAJECTORY_STYLE.ramp } = {}) {
  if (!traj || traj.status !== TRAJECTORY_STATUS.TRAJECTORY_VALID) {
    return refuse(TRAJECTORY_REASON.TIME_DOMAIN_MISSING, "no valid trajectory");
  }
  const encodesTime = MODES_ENCODING_TIME.includes(mode);
  const times = traj.numerical.times;
  const lo = Math.min(...times), hi = Math.max(...times);

  if (!encodesTime) {
    return Object.freeze({
      kind: "TIME_ENCODING_PLAN",
      status: TRAJECTORY_STATUS.TRAJECTORY_VALID, reason: null, detail: null,
      mode, encodesTime: false, range: Object.freeze([lo, hi]),
      bandsReached: 0, colours: null,
      declaration: `TIME COLLAPSED — ${mode} draws the whole trajectory at once; the picture does not say which end is earlier`,
    });
  }

  const colours = times.map((t) => colourFor(t, [lo, hi], ramp));
  const bandsReached = new Set(colours).size;
  return Object.freeze({
    kind: "TIME_ENCODING_PLAN",
    status: TRAJECTORY_STATUS.TRAJECTORY_VALID, reason: null, detail: null,
    mode, encodesTime: true, range: Object.freeze([lo, hi]),
    bandsReached, bandsAvailable: ramp.length,
    colours: Object.freeze(colours),
    declaration: `TIME ENCODED — colour runs ${display(lo)} … ${display(hi)} ${traj.mathematical.time.unit}, ${bandsReached} of ${ramp.length} bands reached`,
  });
}

// ---------------------------------------------------------------------------
// Projection
// ---------------------------------------------------------------------------

/** Centre of the trajectory's bounding box, in world coordinates. */
function boundsCentre(positions) {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const p of positions) for (let k = 0; k < 3; k += 1) {
    if (p[k] < lo[k]) lo[k] = p[k];
    if (p[k] > hi[k]) hi[k] = p[k];
  }
  return [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2];
}

/**
 * How far the trajectory reaches from its own centre — not from the origin.
 *
 * Scaling by the distance to the origin fits a trajectory that happens to
 * straddle it and wastes half the stage on one that does not: the non-uniform
 * witness runs from (0,0,0) to (12,0,0) and sat in a corner at half the size
 * it could have been.
 */
export function trajectoryViewScale(traj, { width, height, fill = 0.42 }) {
  if (!traj || !traj.numerical.positions.length) return 1;
  const c = boundsCentre(traj.numerical.positions);
  const reach = traj.numerical.positions.reduce(
    (m, p) => Math.max(m, Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2])), 0);
  return (Math.min(width, height) * fill) / Math.max(1e-12, reach);
}

/**
 * Scale and screen centre that put the trajectory in the middle of the stage.
 *
 * The offset is applied to the whole scene, so the grid and the axes move with
 * it and the origin stays where the origin is. Framing the picture is a render
 * choice; moving the axes relative to the data would be a lie.
 */
export function frameTrajectory(traj, cam, { width, height, fill = 0.42, fov = 800 } = {}) {
  const scale = trajectoryViewScale(traj, { width, height, fill });
  if (!traj || !traj.numerical.positions.length) {
    return Object.freeze({ scale, cx: width / 2, cy: height / 2, centre: null });
  }
  const centre = boundsCentre(traj.numerical.positions);
  const at = project(centre, cam, 0, 0, scale, fov);
  return Object.freeze({
    scale, cx: width / 2 - at.x, cy: height / 2 - at.y, centre: Object.freeze(centre),
  });
}

/**
 * Project a trajectory and collect every boundary the picture crosses.
 *
 * All ten are checked on every call and all that fire are returned, in the
 * order of the spec — never the first one found.
 */
export function projectTrajectory(traj, cam, {
  cx, cy, scale, fov = 800,
  mode = RENDER_MODE.SPATIAL_POLYLINE,
  encoding = null,
  viewport = null,
  markerAt = null,
  trailLength = null,
  glyphEvery = null,
  glyphScale = 1,
  subpixel = 1,
  markerRadius = 5,
  sampleRadius = 2.5,
  compressionRatio = 100,
} = {}) {
  if (!traj || traj.status !== TRAJECTORY_STATUS.TRAJECTORY_VALID) {
    return refuse(traj?.reason ?? TRAJECTORY_REASON.TIME_DOMAIN_MISSING, traj?.detail ?? "no valid trajectory");
  }
  if (!Object.hasOwn(RENDER_MODE, mode)) {
    return refuse(TRAJECTORY_REASON.TIME_DOMAIN_MISSING, `unknown render mode ${mode}`);
  }

  const pts = traj.numerical.positions;
  const times = traj.numerical.times;
  const at = (p) => { const r = project(p, cam, cx, cy, scale, fov); return Object.freeze({ x: r.x, y: r.y, depth: r.depth }); };
  const screen = pts.map(at);
  const plan = encoding ?? timeEncodingPlan(traj, { mode });

  const segments = [];
  for (let i = 0; i + 1 < screen.length; i += 1) {
    segments.push(Object.freeze({
      a: screen[i], b: screen[i + 1],
      t0: times[i], t1: times[i + 1],
      colour: plan.encodesTime ? plan.colours[i] : TRAJECTORY_STYLE.line,
      length: len2(screen[i], screen[i + 1]),
    }));
  }

  const boundaries = [];
  const mark = (cause, note, extra = {}) => boundaries.push(Object.freeze({ cause, note, ...extra }));

  // 1 — the whole trajectory drawn at once, with no time encoding.
  if (!plan.encodesTime) {
    mark(TRAJECTORY_BOUNDARY.TIME_COLLAPSED_IN_SPATIAL_VIEW,
      `${mode} draws every instant simultaneously; the order of time is not recoverable from the picture`,
      { mode });
  }

  // 2 — the same place at two times. A fact about the trajectory, surfaced
  // here because it is the projection that makes it look like one point.
  const selfInt = spatialSelfIntersections(traj);
  if (selfInt && selfInt.count > 0) {
    mark(TRAJECTORY_BOUNDARY.SPATIAL_SELF_INTERSECTION,
      `${selfInt.count} position${selfInt.count === 1 ? " is" : "s are"} visited at two different times; in (t, r) those are different states`,
      { pairs: selfInt.count });
  }

  // 3 — two segments that are apart in space landing on one another on screen.
  let overlapping = 0;
  for (let i = 0; i < segments.length; i += 1) {
    for (let j = i + 2; j < segments.length; j += 1) {
      const near = len2(segments[i].a, segments[j].a) <= subpixel;
      const apart = Math.abs(segments[i].a.depth - segments[j].a.depth) > subpixel;
      if (near && apart) overlapping += 1;
    }
  }
  if (overlapping > 0) {
    mark(TRAJECTORY_BOUNDARY.PROJECTION_OVERLAP,
      `${overlapping} pair${overlapping === 1 ? "" : "s"} of segments lie on one another on screen while being apart in depth`,
      { pairs: overlapping });
  }

  // 4 — too few samples: the polyline is straighter than the motion was.
  //     Judged by the turn between consecutive segments, which is the thing a
  //     coarse sampling flattens.
  if (segments.length >= 2) {
    let worstTurn = 0;
    for (let i = 0; i + 1 < segments.length; i += 1) {
      const u = [segments[i].b.x - segments[i].a.x, segments[i].b.y - segments[i].a.y];
      const v = [segments[i + 1].b.x - segments[i + 1].a.x, segments[i + 1].b.y - segments[i + 1].a.y];
      const nu = Math.hypot(...u), nv = Math.hypot(...v);
      if (nu === 0 || nv === 0) continue;
      const cos = Math.min(1, Math.max(-1, (u[0] * v[0] + u[1] * v[1]) / (nu * nv)));
      worstTurn = Math.max(worstTurn, Math.acos(cos));
    }
    if (worstTurn > Math.PI / 6) {
      mark(TRAJECTORY_BOUNDARY.SPARSE_SAMPLING_LINEARIZATION,
        `consecutive segments turn by up to ${display(worstTurn * 180 / Math.PI, { precision: 3 })}°; between samples the polyline is straight and the motion was not`,
        { worstTurnDegrees: worstTurn * 180 / Math.PI });
    }
  }

  // 5 — too many markers to see past.
  if (mode === RENDER_MODE.POINT_SAMPLES) {
    const median = segments.length
      ? [...segments.map((s) => s.length)].sort((a, b) => a - b)[Math.floor(segments.length / 2)]
      : 0;
    if (median > 0 && sampleRadius * 2 > median) {
      mark(TRAJECTORY_BOUNDARY.DENSE_SAMPLING_OCCLUSION,
        `sample markers are ${display(sampleRadius * 2 / median, { precision: 3 })}× wider than the gap between them; the structure behind them is hidden`,
        { markerToGap: sampleRadius * 2 / median });
    }
  }

  // 6 — a time ramp that lands in one band.
  if (plan.encodesTime && plan.bandsReached <= 1) {
    mark(TRAJECTORY_BOUNDARY.TIME_COLOR_UNRESOLVED,
      "every sample falls in one band of the time ramp; the colour is not telling the viewer when",
      { bandsReached: plan.bandsReached });
  }

  // 7 — direction glyphs covering the curve they sit on.
  let glyphs = null;
  if (mode === RENDER_MODE.VELOCITY_GLYPHS) {
    const every = glyphEvery ?? Math.max(1, Math.floor(segments.length / 12));
    glyphs = [];
    for (let i = 0; i < segments.length; i += every) glyphs.push(i);
    const median = segments.length
      ? [...segments.map((s) => s.length)].sort((a, b) => a - b)[Math.floor(segments.length / 2)]
      : 0;
    const glyphLength = glyphScale * median * 3;
    if (median > 0 && glyphLength > median * every) {
      mark(TRAJECTORY_BOUNDARY.DIRECTION_GLYPH_OCCLUSION,
        `each velocity glyph is longer than the stretch of curve it stands on; the arrows are covering the trajectory`,
        { glyphToSpan: glyphLength / (median * every) });
    }
  }

  // 8 — outside the viewport.
  if (viewport) {
    const outside = screen.filter((p) => p.x < 0 || p.y < 0 || p.x > viewport.width || p.y > viewport.height).length;
    if (outside > 0) {
      mark(TRAJECTORY_BOUNDARY.CLIPPED_BY_VIEWPORT,
        `${outside} of ${screen.length} sampled positions fall outside the ${viewport.width}×${viewport.height} viewport`,
        { outside, total: screen.length });
    }
  }

  // 9 — markers from different times landing on each other.
  if (mode === RENDER_MODE.POINT_SAMPLES || mode === RENDER_MODE.MOVING_MARKER || mode === RENDER_MODE.TRAIL) {
    let coincident = 0;
    for (let i = 0; i < screen.length; i += 1) {
      for (let j = i + 1; j < screen.length; j += 1) {
        if (len2(screen[i], screen[j]) <= markerRadius) coincident += 1;
      }
    }
    if (coincident > 0) {
      mark(TRAJECTORY_BOUNDARY.MARKER_OVERLAP,
        `${coincident} pair${coincident === 1 ? "" : "s"} of markers from different times land within one marker of each other`,
        { pairs: coincident });
    }
  }

  // 10 — a long span squeezed into a fixed animation or ramp, so that a short
  //      event inside it cannot be told apart.
  //      Measured against the *typical* interval, not the span: an evenly
  //      sampled trajectory always has span = (N−1) × interval, and that is a
  //      statement about the sample count, not about compression. What makes a
  //      short event unresolvable is one interval being far shorter than the
  //      rest, so the ratio is mean interval to shortest interval — 1 for any
  //      uniform sampling, however many samples it has.
  const gaps = traj.numerical.intervals.map(Math.abs).filter((d) => d > 0);
  if (gaps.length) {
    const shortest = Math.min(...gaps);
    const mean = gaps.reduce((a, b) => a + b, 0) / gaps.length;
    if (shortest > 0 && mean / shortest > compressionRatio) {
      mark(TRAJECTORY_BOUNDARY.TEMPORAL_COMPRESSION,
        `the typical interval is ${display(mean / shortest, { precision: 3 })}× the shortest one; events inside that shortest gap fall below what a fixed ramp or playback can separate`,
        { ratio: mean / shortest, threshold: compressionRatio });
    }
  }

  let marker = null;
  if (mode === RENDER_MODE.MOVING_MARKER || mode === RENDER_MODE.TRAIL) {
    const want = markerAt ?? times[0];
    let k = 0;
    for (let i = 1; i < times.length; i += 1) if (Math.abs(times[i] - want) < Math.abs(times[k] - want)) k = i;
    marker = Object.freeze({ index: k, t: times[k], at: screen[k] });
  }

  let trail = null;
  if (mode === RENDER_MODE.TRAIL && marker) {
    const n = trailLength ?? Math.max(1, Math.floor(segments.length / 4));
    trail = Object.freeze({ from: Math.max(0, marker.index - n), to: marker.index, length: n });
  }

  return Object.freeze({
    kind: "TRAJECTORY_PROJECTION",
    status: TRAJECTORY_STATUS.TRAJECTORY_VALID, reason: null, detail: null,
    mode,
    screen: Object.freeze(screen),
    segments: Object.freeze(segments),
    marker, trail,
    glyphs: glyphs ? Object.freeze(glyphs) : null,
    encoding: plan,
    boundaries: Object.freeze(boundaries),
    // T1 and T3 ride along so a readout never has to guess which trajectory
    // it is describing, and never has to reconstruct them from the picture.
    trajectoryIdentity: traj.mathematical,
    provenance: traj.provenance,
    numericalRepresentation: traj.numerical.numericalRepresentationId ?? null,
  });
}

// ---------------------------------------------------------------------------
// Drawing
// ---------------------------------------------------------------------------

export function drawTrajectory(ctx, projected, style = TRAJECTORY_STYLE, { lineWidth = 2, markerRadius = 5, sampleRadius = 2.5 } = {}) {
  if (!projected || projected.status !== TRAJECTORY_STATUS.TRAJECTORY_VALID) return;
  const { mode, segments, screen, marker, trail, glyphs } = projected;

  if (mode !== RENDER_MODE.POINT_SAMPLES) {
    const from = trail ? trail.from : 0;
    const to = trail ? trail.to : segments.length;
    for (let i = from; i < to && i < segments.length; i += 1) {
      const s = segments[i];
      ctx.strokeStyle = s.colour;
      ctx.lineWidth = lineWidth;
      ctx.beginPath();
      ctx.moveTo(s.a.x, s.a.y);
      ctx.lineTo(s.b.x, s.b.y);
      ctx.stroke();
    }
  }

  if (mode === RENDER_MODE.POINT_SAMPLES) {
    for (let i = 0; i < screen.length; i += 1) {
      ctx.fillStyle = projected.encoding.encodesTime ? projected.encoding.colours[i] : style.sample;
      ctx.beginPath();
      ctx.arc(screen[i].x, screen[i].y, sampleRadius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (glyphs) {
    ctx.strokeStyle = style.glyph;
    ctx.lineWidth = Math.max(1, lineWidth - 0.5);
    for (const i of glyphs) {
      const s = segments[i];
      if (!s) continue;
      ctx.beginPath();
      ctx.moveTo(s.a.x, s.a.y);
      ctx.lineTo(s.b.x, s.b.y);
      ctx.stroke();
    }
  }

  if (marker) {
    ctx.fillStyle = style.marker;
    ctx.beginPath();
    ctx.arc(marker.at.x, marker.at.y, markerRadius, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** The time ramp's legend. Drawn only when the mode actually encodes time. */
export function drawTimeLegend(ctx, plan, { x, y, width, height }, style = TRAJECTORY_STYLE) {
  if (!plan || !plan.encodesTime) return false;
  const [lo, hi] = plan.range;
  const bands = style.ramp.length;
  for (let i = 0; i < bands; i += 1) {
    ctx.fillStyle = style.ramp[i];
    ctx.fillRect(x, y + height * (1 - (i + 1) / bands), width, height / bands + 0.5);
  }
  ctx.fillStyle = style.label;
  ctx.font = "11px ui-monospace, monospace";
  ctx.fillText(display(hi, { precision: 4 }), x + width + 5, y + 8);
  ctx.fillText(display(lo, { precision: 4 }), x + width + 5, y + height);
  return true;
}

// ---------------------------------------------------------------------------
// Readout
// ---------------------------------------------------------------------------

/**
 * Everything the page prints, with the four layers apart and the two rates
 * apart. `playback` and `physicalSpeed` are separate fields with separate
 * units, and neither label can be mistaken for the other.
 */
export function trajectoryReadout(traj, projected, { playback = null, at = null, positionUnit = null } = {}) {
  if (!traj || traj.status !== TRAJECTORY_STATUS.TRAJECTORY_VALID) {
    return Object.freeze({ note: traj?.reason ?? "no trajectory", detail: traj?.detail ?? null });
  }
  const t = at ?? traj.numerical.times[0];
  const speed = physicalSpeedRow(traj, t, { unit: positionUnit ? `${positionUnit}/${traj.mathematical.time.unit}` : null });

  return Object.freeze({
    // T1
    mathematical: Object.freeze({
      trajectoryId: traj.mathematical.trajectoryId,
      domain: Object.freeze({
        t0: display(traj.mathematical.domain.t0),
        t1: display(traj.mathematical.domain.t1),
        unit: traj.mathematical.time.unit,
      }),
      timeScale: traj.mathematical.time.scale,
      timeDirection: traj.mathematical.timeDirection,
      frame: traj.mathematical.frame,
    }),
    // T2
    provenance: Object.freeze({
      sourceType: traj.provenance.sourceType,
      detail: traj.provenance.equationIdentity ?? traj.provenance.fieldIdentity ?? traj.provenance.instrument ?? null,
      termination: traj.termination,
    }),
    // T3
    numerical: Object.freeze({
      samples: traj.numerical.sampleCount,
      uniformSampling: traj.numerical.uniformSampling,
      solver: traj.numerical.solver ?? null,
      interpolation: traj.numerical.interpolation ?? null,
    }),
    // T4
    render: Object.freeze({
      mode: projected?.mode ?? null,
      timeEncoded: projected?.encoding?.encodesTime ?? false,
      declaration: projected?.encoding?.declaration ?? null,
    }),
    // The two rates, side by side and never merged.
    playback: playback && playback.status === TRAJECTORY_STATUS.TRAJECTORY_VALID
      ? Object.freeze({
        label: playback.label, quantity: playback.quantity, unit: playback.unit,
        isPhysicalSpeed: false,
      })
      : null,
    physicalSpeed: Object.freeze({
      label: speed.label, quantity: speed.quantity, source: speed.source,
      isPlaybackRate: false, value: speed.value, t: speed.t,
    }),
    boundaries: projected?.boundaries ?? Object.freeze([]),
  });
}

/**
 * Does this readout keep the two rates apart? The check the acceptance gate
 * runs, written here so the page and the test ask the same question.
 */
export function ratesAreDistinguishable(readout) {
  if (!readout || !readout.physicalSpeed) return false;
  const p = readout.playback, s = readout.physicalSpeed;
  if (!p) return s.quantity === "PHYSICAL_SPEED" && s.isPlaybackRate === false;
  return p.quantity === "ANIMATION_RATE"
    && s.quantity === "PHYSICAL_SPEED"
    && p.isPhysicalSpeed === false
    && s.isPlaybackRate === false
    && p.label !== s.label
    && p.unit !== null;
}

/** No raw binary floating point anywhere in a readout's printed strings. */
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

export { num };
