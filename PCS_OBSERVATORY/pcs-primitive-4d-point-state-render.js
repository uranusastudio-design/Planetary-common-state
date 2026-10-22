/**
 * pcs-primitive-4d-point-state-render.js — showing four coordinates on a screen
 * that has two.
 *
 * The representation layer of entry 17. Which coordinates go on which axis,
 * what the fourth is encoded as, how the camera is placed and how large a point
 * is drawn all live here; the four coordinates, their semantic roles, their
 * units and their provenance do not, and nothing here writes to them.
 *
 * The pipeline the spec fixes, and the one this module implements:
 *
 *   4D identity → declared coordinate state → selection / encoding / projection
 *                 → 3D representation → 2D screen
 *
 * Two steps in that chain are routinely confused with each other, and this
 * module exists to keep them apart. The **4D→3D step** is semantic: it decides
 * which information survives. The **camera** is downstream and decides nothing —
 * rotating it changes the viewpoint of a 3D representation that has already
 * been chosen. A viewer who cannot tell those apart will read a camera orbit as
 * "seeing the fourth dimension from another side", which is exactly the false
 * impression entry 17 is here to prevent.
 *
 * So the marks below are mostly about what a picture might silently claim: that
 * an axis labelled Z carries q₃, that a colour belongs to the object, that two
 * dots are one state, that a tesseract-looking thing has four dimensions in it.
 * Each is marked when it fires and stays quiet when it does not.
 */

import { project as project3 } from "./pcs-math-renderer-3d.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import {
  STATE_STATUS, STATE_REASON, SEMANTIC_ROLE, PROVENANCE, SPACE_CLASS,
  COMPLETENESS, ENCODING_CHANNEL,
  selectCoordinates, project, projectionCollision, encodeCoordinate,
  informationLoss, representationChain,
} from "./pcs-primitive-4d-point-state.js?v=closure-walks-offgraph-v45-ff5c8e6c";

/** Spec §35. All of these are representation, and none reaches the state. */
export const RENDER_MODE = Object.freeze({
  COORDINATE_RECORD: "COORDINATE_RECORD",
  SELECT_3_OF_4: "SELECT_3_OF_4",
  FIX_ONE_COORDINATE: "FIX_ONE_COORDINATE",
  ENCODE_4TH: "ENCODE_4TH",
  PROJECTION_4_TO_3: "PROJECTION_4_TO_3",
  COMPARE_PROJECTIONS: "COMPARE_PROJECTIONS",
  COLLISION_VIEW: "COLLISION_VIEW",
  PROVENANCE_VIEW: "PROVENANCE_VIEW",
});

/** Things a picture of a 4D state can be wrong about while the state is right. */
export const STATE_MARK = Object.freeze({
  FOURTH_COORDINATE_NOT_SHOWN: "FOURTH_COORDINATE_NOT_SHOWN",
  AXIS_LABEL_WOULD_MISLEAD: "AXIS_LABEL_WOULD_MISLEAD",
  PROJECTION_COLLISION_ON_SCREEN: "PROJECTION_COLLISION_ON_SCREEN",
  ENCODING_READS_AS_PROPERTY: "ENCODING_READS_AS_PROPERTY",
  HETEROGENEOUS_AXES_IMPLY_GEOMETRY: "HETEROGENEOUS_AXES_IMPLY_GEOMETRY",
  CAMERA_MISTAKEN_FOR_PROJECTION: "CAMERA_MISTAKEN_FOR_PROJECTION",
  DISPLAY_SCALE_APPLIED: "DISPLAY_SCALE_APPLIED",
  UNKNOWN_ROLE_ON_SPATIAL_AXIS: "UNKNOWN_ROLE_ON_SPATIAL_AXIS",
  PARTIAL_STATE_SHOWN: "PARTIAL_STATE_SHOWN",
  CLIPPED_BY_VIEWPORT: "CLIPPED_BY_VIEWPORT",
});

export const STATE_STYLE = Object.freeze({
  point: "#22d3ee",
  collided: "#f472b6",
  hidden: "#a78bfa",
  axis: Object.freeze(["#ef4444", "#22c55e", "#3b82f6"]),
  ramp: Object.freeze(["#1e3a8a", "#1d4ed8", "#0891b2", "#22c55e", "#eab308", "#f97316", "#ef4444"]),
  label: "#e2e8f0",
  muted: "#94a3b8",
  warn: "#f59e0b",
});

const refuse = (reason, detail) => Object.freeze({
  kind: "STATE_PROJECTION", status: STATE_STATUS.STATE_REFUSED, reason, detail,
});

/** Print a number without letting binary floating point onto the page. */
export function display(value, { precision = 6, unit = null } = {}) {
  if (value == null || (typeof value === "object" && value.missing)) return "—";
  if (!Number.isFinite(value)) return "—";
  const r = Number(value.toPrecision(precision));
  const m = Math.abs(r);
  const text = (m !== 0 && (m >= 1e6 || m < 1e-4))
    ? r.toExponential(Math.max(0, precision - 1)).replace(/e([+-])(\d)$/, "e$10$2")
    : String(r);
  return unit ? `${text} ${unit}` : text;
}

/**
 * The label an axis should carry.
 *
 * Never X / Y / Z. A display axis shows one particular coordinate, and its name
 * and role are what the viewer needs in order to know what they are looking at —
 * an axis called Z that carries q₄ is a lie the viewer has no way to detect.
 */
export function axisLabel(axis) {
  const role = axis.semanticRole === SEMANTIC_ROLE.UNKNOWN ? "role UNKNOWN" : axis.semanticRole;
  return axis.unit ? `${axis.symbol} (${role}, ${axis.unit})` : `${axis.symbol} (${role})`;
}

/** Colour for a value within a declared range. Visual only. */
export function colourFor(value, [lo, hi], ramp = STATE_STYLE.ramp) {
  if (!(hi > lo) || !Number.isFinite(value)) return ramp[0];
  const t = Math.min(1, Math.max(0, (value - lo) / (hi - lo)));
  return ramp[Math.min(ramp.length - 1, Math.floor(t * (ramp.length - 1)))];
}

// ---------------------------------------------------------------------------
// The camera, which decides nothing
// ---------------------------------------------------------------------------

/**
 * A camera on the 3D representation.
 *
 * `isProjection4Dto3D: false` is the whole point of this object existing: it
 * travels with every picture so a readout can state, rather than imply, that
 * orbiting does not change which coordinates survived.
 */
export function camera3D({ theta = 0.6, phi = 0.45, radius = 6 } = {}) {
  if (![theta, phi, radius].every(Number.isFinite)) {
    return refuse(STATE_REASON.INVALID_PROJECTION, "a camera needs finite angles and radius");
  }
  return Object.freeze({
    kind: "CAMERA_3D",
    status: STATE_STATUS.STATE_VALID, reason: null, detail: null,
    theta, phi, radius,
    stage: "AFTER_4D_TO_3D",
    isProjection4Dto3D: false,
    changesWhichCoordinatesSurvive: false,
    note: "the camera views the 3D representation; it does not perform or alter the 4D→3D step",
  });
}

// ---------------------------------------------------------------------------
// Projecting a state to the screen
// ---------------------------------------------------------------------------

/**
 * Turn one or more 4D states into screen positions, and collect every mark the
 * picture earns.
 *
 * `operation` is the declared 4D→3D step — a coordinate selection or a linear
 * projection — and it is required. There is no default, because a default would
 * be this module choosing which information to discard.
 */
export function projectStates(states, operation, cam, {
  cx, cy, scale, fov = 800,
  mode = RENDER_MODE.SELECT_3_OF_4,
  encoding = null,
  encodingRange = null,
  viewport = null,
  displayScales = null,
  pointRadius = 5,
  collisionTolerance = 0,
} = {}) {
  if (!Array.isArray(states) || states.length === 0) {
    return refuse(STATE_REASON.INSUFFICIENT_EVIDENCE, "at least one state is needed");
  }
  for (const s of states) {
    if (!s || s.kind !== "POINT_STATE_4D") {
      return refuse(STATE_REASON.INSUFFICIENT_EVIDENCE, "what was given is not a 4D point state");
    }
    if (s.status !== STATE_STATUS.STATE_VALID) {
      return refuse(s.reason, `a state was refused: ${s.detail}`);
    }
  }
  if (!Object.hasOwn(RENDER_MODE, mode)) {
    return refuse(STATE_REASON.REPRESENTATION_NOT_IMPLEMENTED, `unknown render mode ${mode}`);
  }
  if (!cam || cam.kind !== "CAMERA_3D" || cam.status !== STATE_STATUS.STATE_VALID) {
    return refuse(STATE_REASON.INVALID_PROJECTION, "a valid 3D camera is required");
  }
  if (!operation) {
    return refuse(STATE_REASON.INVALID_PROJECTION,
      "the 4D→3D step must be declared; this module does not pick which coordinates to discard");
  }
  // Status before kind, for the same reason as in project(): a refused
  // projection must report what it detected, not a generic message.
  if (!Array.isArray(operation) && operation.status === STATE_STATUS.STATE_REFUSED) {
    return refuse(operation.reason, `the declared projection was refused: ${operation.detail}`);
  }

  // Apply the declared operation to every state. A selection and a linear map
  // are both legal, and each produces its own kind of loss record.
  const reduced = [];
  for (const s of states) {
    let op;
    if (Array.isArray(operation)) op = selectCoordinates(s, operation);
    else op = project(s, operation);
    if (!op || op.status !== STATE_STATUS.STATE_VALID) {
      return refuse(op?.reason ?? STATE_REASON.INVALID_PROJECTION, op?.detail ?? "the declared operation failed");
    }
    reduced.push({ state: s, op, position3: op.position });
  }

  const axes = reduced[0].op.kind === "COORDINATE_SELECTION" ? reduced[0].op.axes : null;

  // Display scaling, recorded rather than folded into the geometry.
  const scaled = reduced.map(({ state, op, position3 }) => {
    if (!displayScales) return { state, op, position3, displayScaled: false };
    const out = position3.map((v, i) => v * (displayScales[i] ?? 1));
    return { state, op, position3: out, displayScaled: true, sourcePosition3: position3 };
  });

  const at = (p) => {
    const r = project3(p, cam, cx, cy, scale, fov);
    return Object.freeze({ x: r.x, y: r.y, depth: r.depth });
  };
  const points = scaled.map(({ state, op, position3, displayScaled, sourcePosition3 }) => Object.freeze({
    stateId: state.stateId,
    position3: Object.freeze([...position3]),
    sourcePosition3: sourcePosition3 ? Object.freeze([...sourcePosition3]) : null,
    displayScaled,
    at: at(position3),
    hidden: op.kind === "COORDINATE_SELECTION" ? op.hidden : null,
    encodedValue: encoding && Number.isInteger(encoding.coordinateIndex)
      ? state.values[encoding.coordinateIndex - 1] : null,
  }));

  const marks = [];
  const mark = (cause, note, extra = {}) => marks.push(Object.freeze({ cause, note, ...extra }));

  // 1 — three of four are on axes, so one is not shown.
  const hidden = reduced[0].op.kind === "COORDINATE_SELECTION" ? reduced[0].op.hidden : null;
  if (hidden && hidden.length) {
    const syms = hidden.map((i) => states[0].coordinates[i - 1].symbol);
    mark(STATE_MARK.FOURTH_COORDINATE_NOT_SHOWN,
      `${syms.join(", ")} ${syms.length === 1 ? "is" : "are"} not on any axis; the coordinate remains part of the state and is not displayed`,
      { hidden: Object.freeze(syms) });
  }

  // 2 — an axis whose coordinate is not the one its position suggests. Display
  //     axis 3 holding q₄ is the case a bare X/Y/Z label would hide.
  if (axes) {
    const surprising = axes.filter((a, k) => a.coordinateIndex !== k + 1);
    if (surprising.length) {
      mark(STATE_MARK.AXIS_LABEL_WOULD_MISLEAD,
        `display axis ${surprising.map((a) => `${a.displayAxis} carries ${a.symbol}`).join(", ")}; the axes are labelled by coordinate, never X/Y/Z`,
        { axes: Object.freeze(axes.map(axisLabel)) });
    }
  }

  // 3 — two states at one screen position. Reported, never resolved.
  if (states.length > 1) {
    const projector = Array.isArray(operation)
      ? (s) => selectCoordinates(s, operation)
      : operation;
    const collision = projectionCollision(states, projector, { tolerance: collisionTolerance });
    if (collision.status === STATE_STATUS.STATE_VALID && collision.collision) {
      mark(STATE_MARK.PROJECTION_COLLISION_ON_SCREEN,
        `${collision.sourceStateCount} source states occupy ${collision.projectedPositionCount} projected position(s); they are drawn together and remain distinct`,
        {
          sourceStateCount: collision.sourceStateCount,
          projectedPositionCount: collision.projectedPositionCount,
          deduplicated: false,
        });
    }
  }

  // 4 — an encoded coordinate, which a viewer may read as a property.
  let encodingPlan = null;
  if (encoding) {
    const e = encodeCoordinate(states[0], encoding.coordinateIndex, {
      channel: encoding.channel, mapping: encoding.mapping ?? null,
    });
    if (e.status !== STATE_STATUS.STATE_VALID) {
      return refuse(e.reason, e.detail);
    }
    encodingPlan = e;
    mark(STATE_MARK.ENCODING_READS_AS_PROPERTY,
      `${e.sourceCoordinate} is shown through ${e.encodingChannel}; the channel is representation and is not a property of the object`,
      { channel: e.encodingChannel, coordinate: e.sourceCoordinate });
  }

  // 5 — heterogeneous coordinates on spatial axes. Three axes that look
  //     Euclidean while carrying kelvin invite a geometry that was not declared.
  if (axes) {
    const units = axes.map((a) => a.unit);
    if (!units.every((u) => u === units[0]) && states[0].spaceClass !== SPACE_CLASS.EUCLIDEAN_R4_POINT) {
      mark(STATE_MARK.HETEROGENEOUS_AXES_IMPLY_GEOMETRY,
        `the axes carry ${units.map((u) => u ?? "—").join(", ")}; distances and angles between them are not declared and must not be read off the picture`,
        { units: Object.freeze(units) });
    }
  }

  // 6 — the camera, which is always downstream and always says so.
  mark(STATE_MARK.CAMERA_MISTAKEN_FOR_PROJECTION,
    "orbiting turns the 3D representation; it does not change which coordinates survived the 4D→3D step",
    { cameraStage: cam.stage, isProjection4Dto3D: false });

  // 7 — display scaling.
  if (displayScales) {
    mark(STATE_MARK.DISPLAY_SCALE_APPLIED,
      `axes scaled by ${displayScales.map((f) => display(f, { precision: 3 })).join(", ")} for visibility; the source values are unchanged`,
      { factors: Object.freeze([...displayScales]) });
  }

  // 8 — a coordinate of unknown meaning placed on a spatial axis.
  if (axes) {
    const unknown = axes.filter((a) => a.semanticRole === SEMANTIC_ROLE.UNKNOWN);
    if (unknown.length) {
      mark(STATE_MARK.UNKNOWN_ROLE_ON_SPATIAL_AXIS,
        `${unknown.map((a) => a.symbol).join(", ")} ${unknown.length === 1 ? "has" : "have"} no declared meaning and ${unknown.length === 1 ? "is" : "are"} placed on a spatial axis; the position is not evidence that the coordinate is spatial`,
        { coordinates: Object.freeze(unknown.map((a) => a.symbol)) });
    }
  }

  // 9 — a partial state shown at all.
  const partial = states.filter((s) => s.completeness === COMPLETENESS.PARTIAL);
  if (partial.length) {
    mark(STATE_MARK.PARTIAL_STATE_SHOWN,
      `${partial.length} state(s) are PARTIAL; what is missing is missing, and is not drawn at zero`,
      { stateIds: Object.freeze(partial.map((s) => s.stateId)) });
  }

  // 10 — off the stage.
  if (viewport) {
    const outside = points.filter((p) => p.at.x < 0 || p.at.y < 0 || p.at.x > viewport.width || p.at.y > viewport.height).length;
    if (outside > 0) {
      mark(STATE_MARK.CLIPPED_BY_VIEWPORT,
        `${outside} of ${points.length} points fall outside the ${viewport.width}×${viewport.height} viewport`,
        { outside, total: points.length });
    }
  }

  return Object.freeze({
    kind: "STATE_PROJECTION",
    status: STATE_STATUS.STATE_VALID, reason: null, detail: null,
    mode,
    points: Object.freeze(points),
    axes: axes ? Object.freeze(axes) : null,
    axisLabels: axes ? Object.freeze(axes.map(axisLabel)) : null,
    hidden: hidden ? Object.freeze(hidden) : null,
    encoding: encodingPlan,
    encodingRange: encodingRange ? Object.freeze([...encodingRange]) : null,
    camera: cam,
    pointRadius,
    marks: Object.freeze(marks),
    // The identities ride along so a readout never reconstructs them from pixels.
    stateIdentities: Object.freeze(states.map((s) => Object.freeze({
      stateId: s.stateId,
      symbols: s.symbols,
      values: s.values,
      units: s.units,
      semanticRoles: s.semanticRoles,
      spaceClass: s.spaceClass,
      completeness: s.completeness,
      provenance: s.provenance,
    }))),
    operationDeclared: Array.isArray(operation) ? "COORDINATE_SELECT" : "LINEAR_PROJECTION",
  });
}

/**
 * Two views of one state, side by side — the picture that shows a projection is
 * a choice rather than a fact. Both halves carry the same state identity.
 */
export function compareProjections(state, operationA, operationB, cam, view) {
  const a = projectStates([state], operationA, cam, { ...view, mode: RENDER_MODE.COMPARE_PROJECTIONS });
  if (a.status !== STATE_STATUS.STATE_VALID) return a;
  const b = projectStates([state], operationB, cam, { ...view, mode: RENDER_MODE.COMPARE_PROJECTIONS });
  if (b.status !== STATE_STATUS.STATE_VALID) return b;
  return Object.freeze({
    kind: "PROJECTION_COMPARISON",
    status: STATE_STATUS.STATE_VALID, reason: null, detail: null,
    stateId: state.stateId,
    left: a, right: b,
    sameSourceState: true,
    positionsDiffer: a.points[0].position3.some((v, i) => v !== b.points[0].position3[i]),
    note: "one source state under two declared operations; the pictures differ and the state does not",
  });
}

// ---------------------------------------------------------------------------
// Drawing
// ---------------------------------------------------------------------------

export function drawStates(ctx, projected, style = STATE_STYLE) {
  if (!projected || projected.status !== STATE_STATUS.STATE_VALID) return;
  const collided = projected.marks.some((m) => m.cause === STATE_MARK.PROJECTION_COLLISION_ON_SCREEN);

  for (const p of projected.points) {
    let fill = style.point;
    if (projected.encoding && projected.encodingRange && p.encodedValue != null) {
      fill = colourFor(p.encodedValue, projected.encodingRange, style.ramp);
    } else if (collided) {
      fill = style.collided;
    }
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(p.at.x, p.at.y, projected.pointRadius, 0, Math.PI * 2);
    ctx.fill();
  }
}

/**
 * Axis labels, by coordinate. Returns the labels drawn, so a test can check
 * that no axis was ever captioned with a bare letter.
 */
export function drawAxisLabels(ctx, projected, ends, style = STATE_STYLE) {
  if (!projected || !projected.axes) return Object.freeze([]);
  const drawn = [];
  ctx.font = "11px ui-monospace, monospace";
  projected.axes.forEach((a, i) => {
    const text = axisLabel(a);
    const e = ends[i];
    if (!e) return;
    ctx.fillStyle = style.axis[i] ?? style.label;
    ctx.fillText(text, e.x + 5, e.y - 4);
    drawn.push(text);
  });
  return Object.freeze(drawn);
}

/**
 * The badge a collided pair needs: the count of source states, beside the count
 * of positions. Returns false when there is no collision to label.
 */
export function drawCollisionBadge(ctx, projected, style = STATE_STYLE) {
  const m = projected?.marks?.find((x) => x.cause === STATE_MARK.PROJECTION_COLLISION_ON_SCREEN);
  if (!m) return false;
  const p = projected.points[0];
  ctx.fillStyle = style.collided;
  ctx.font = "11px ui-monospace, monospace";
  ctx.fillText(`${m.sourceStateCount} states · ${m.projectedPositionCount} position`, p.at.x + 10, p.at.y - 8);
  return true;
}

// ---------------------------------------------------------------------------
// Readout
// ---------------------------------------------------------------------------

/**
 * What the page prints: the four coordinates as the source gave them, the
 * declared operation, what it cost, and the camera as a separate downstream
 * step. The record is the answer to §68 — every question a visible point should
 * be able to answer about where it came from.
 */
export function stateReadout(state, projected) {
  if (!state || state.status !== STATE_STATUS.STATE_VALID) {
    return Object.freeze({ note: state?.reason ?? "no state", detail: state?.detail ?? null });
  }
  const op = projected?.points?.length
    ? (projected.operationDeclared === "COORDINATE_SELECT"
      ? selectCoordinates(state, projected.axes.map((a) => a.coordinateIndex))
      : null)
    : null;
  const loss = op ? informationLoss(state, op) : null;

  return Object.freeze({
    identity: Object.freeze({
      stateId: state.stateId,
      spaceClass: state.spaceClass,
      completeness: state.completeness,
      frame: state.frame,
      provenance: state.provenance,
    }),
    coordinates: Object.freeze(state.coordinates.map((c) => Object.freeze({
      index: c.index,
      symbol: c.symbol,
      value: display(c.value, { unit: c.unit }),
      present: c.present,
      semanticRole: c.semanticRole,
      provenance: c.provenance,
    }))),
    dimensions: Object.freeze({
      source_coordinate_count: state.dimensions.source_coordinate_count,
      ambient_dimension: state.dimensions.ambient_dimension,
      object_dimension: state.dimensions.object_dimension,
      text: `(${state.dimensions.source_coordinate_count}, ${state.dimensions.ambient_dimension}, ${state.dimensions.object_dimension})`,
    }),
    representation: projected && projected.status === STATE_STATUS.STATE_VALID
      ? Object.freeze({
        mode: projected.mode,
        operation: projected.operationDeclared,
        axes: projected.axisLabels,
        hidden: projected.hidden,
        encoding: projected.encoding
          ? Object.freeze({
            coordinate: projected.encoding.sourceCoordinate,
            channel: projected.encoding.encodingChannel,
            isSourceProperty: false,
          })
          : null,
      })
      : null,
    // The camera is its own row so it cannot be read as part of the projection.
    camera: projected?.camera
      ? Object.freeze({
        theta: display(projected.camera.theta, { precision: 3 }),
        phi: display(projected.camera.phi, { precision: 3 }),
        stage: projected.camera.stage,
        isProjection4Dto3D: false,
      })
      : null,
    loss,
    chain: op ? representationChain(state, op, { camera: projected?.camera ?? null }) : null,
    marks: projected?.marks ?? Object.freeze([]),
  });
}

/**
 * Does this readout keep the 4D→3D step and the camera apart? The check the
 * page and the test both run, so they ask the same question.
 */
export function projectionAndCameraDistinguished(readout) {
  if (!readout || !readout.camera || !readout.representation) return false;
  return readout.camera.isProjection4Dto3D === false
    && readout.camera.stage === "AFTER_4D_TO_3D"
    && typeof readout.representation.operation === "string";
}

/**
 * Can a reader tell which coordinate each axis carries, and which is hidden?
 * The machine-checkable half of gates 17.43 and 17.44.
 */
export function axesAreAttributed(readout) {
  if (!readout?.representation?.axes) return false;
  const bare = /^[XYZ]$/;
  return readout.representation.axes.every((l) => !bare.test(l.trim()) && /\(/.test(l))
    && Array.isArray(readout.representation.hidden);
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
