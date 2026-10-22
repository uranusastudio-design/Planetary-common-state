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

import { makeCamera, orbitCamera, project, generateGrid, generateAxes } from "./pcs-math-renderer-3d.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { allocate, drawOverflowNote, readoutFloor, separateLabels, textRect } from "./pcs-card-layout.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { wrapToWidth } from "./pcs-readout-wrap.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { ATTRIBUTION_TEXT, figureVerdict, STANDING, INTEGRITY_STATE } from "./pcs-figure-verdict.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { specimenLink } from "./pcs-specimen-link.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { sphere, boundingBox as sphereBox } from "./pcs-primitive-sphere.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { projectSphere, drawSphere } from "./pcs-primitive-sphere-render.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { ellipsoid, boundingBox as ellipsoidBox } from "./pcs-primitive-ellipsoid.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { projectEllipsoid, drawEllipsoid } from "./pcs-primitive-ellipsoid-render.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { cuboid, boundingBox as cuboidBox } from "./pcs-primitive-cuboid.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { projectCuboid, drawCuboid } from "./pcs-primitive-cuboid-render.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { cylinder, boundingBox as cylinderBox } from "./pcs-primitive-cylinder.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { projectCylinder, drawCylinder } from "./pcs-primitive-cylinder-render.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { cone, boundingBox as coneBox } from "./pcs-primitive-cone.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { projectCone, drawCone } from "./pcs-primitive-cone-render.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { uniquePositionCount, principalAxes } from "./pcs-primitive-point-cloud.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { projectPointCloud, drawPointCloud } from "./pcs-primitive-point-cloud-render.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { arcLengthPolyline, polylineSelfIntersections, closure } from "./pcs-primitive-curve.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { projectCurve, drawCurve } from "./pcs-primitive-curve-render.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { boundVector, glyph } from "./pcs-primitive-vector.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { edgeReport, orientationReport, watertightness, eulerCharacteristic, meshArea } from "./pcs-primitive-mesh.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { projectMesh, drawMesh } from "./pcs-primitive-mesh-render.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { orientability } from "./pcs-primitive-surface.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { projectSurface, drawSurface } from "./pcs-primitive-surface-render.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { volume as solidVolume, centroid as solidCentroid } from "./pcs-primitive-volume.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { projectSolid, drawSolid } from "./pcs-primitive-volume-render.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { sampleField, glyphPlan, colourPlan, divergence, curl } from "./pcs-primitive-vector-field.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { projectField, placeGlyphs, drawField } from "./pcs-primitive-vector-field-render.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { projectStreamline, drawStreamline, streamlineViewScale } from "./pcs-primitive-streamline-render.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { projectIsosurface, drawIsosurface, isoViewScale } from "./pcs-primitive-isosurface-render.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { projectTrajectory, drawTrajectory, trajectoryViewScale } from "./pcs-primitive-trajectory-render.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { dimensionalContract } from "./pcs-primitive-boundary-region.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { sampleRegion, projectRegion, drawRegion, frameRegion } from "./pcs-primitive-boundary-region-render.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { projectStates, drawStates, drawAxisLabels, drawCollisionBadge, camera3D as camera4D, STATE_STYLE } from "./pcs-primitive-4d-point-state-render.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { projectedArrow, drawArrow, vectorReadout, drawReadout, VECTOR_STYLE } from "./pcs-primitive-4d-vector-render.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import {
  projectedPolyline, pathModel, drawPath, drawSamples, drawOrientation,
  drawCrossings, trajectoryReadout, drawReadout as drawTrajectoryReadout,
} from "./pcs-primitive-4d-trajectory-render.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import {
  projectedField, membershipMarks, drawMembershipMarks,
  drawSamples as drawFieldSamples, drawCollisions as drawFieldCollisions,
  fieldReadout, drawReadout as drawFieldReadout,
} from "./pcs-primitive-4d-field-render.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import {
  basisSketch, drawBasisSketch, representationReadout,
  drawReadout as drawNdReadout,
} from "./pcs-primitive-nd-coordinates-render.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import {
  axisNames as projectionAxisNames,
  sealedStage as projectionSealedStage,
  drawSealedStage as drawProjectionSealedStage,
  projectionReadout,
  compactReadout as compactProjectionReadout,
  readoutHeight as projectionReadoutHeight,
  drawReadout as drawProjectionReadout,
} from "./pcs-primitive-nd-projection-render.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import {
  sliceContext,
  drawObject as drawSliceObject,
  exclusionNote,
  drawExclusionNote,
  emptyMark as sliceEmptyMark,
  drawEmptyMark as drawSliceEmptyMark,
  sliceReadout,
} from "./pcs-primitive-slice-render.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import {
  declaredSlots, drawDeclaredSlots, playbackTrack as animationTrack,
  clockStrip as animationClocks, loopArc as animationLoop, animationReadout,
} from "./pcs-primitive-animation-render.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { projectVector, drawVector } from "./pcs-primitive-vector-render.js?v=closure-walks-offgraph-v45-ff5c8e6c";

/** Figures that come from data: shown in their own frame, never placed or merged. */
const DATA_PRIMITIVES = new Set(["POINT_CLOUD", "CURVE", "MESH"]);
export const isDataFigure = (f) => DATA_PRIMITIVES.has(f.primitive);

/** Primitives whose renderer fits itself to the frame; never scaled by hand. */
// Every entry that fits itself. The seven nD entries after 17 were missing
// from this set, and the consequence was not a layout defect: fitted() reaches
// BOX[o.kind], there is no box for a projection or an animation, and
// createPrimitiveScene threw. Any source that bound one of them took the whole
// primitives section down — on the live page, since 2026-10-06.
//
// Nothing saw it because every test draws through drawPrimitive and the page
// draws through createPrimitiveScene. That is D13 of the Paper Analysis spec,
// PRODUCTION PATH EQUIVALENCE, written a day earlier for a different mistake
// of mine and describing this one exactly.
const SELF_FITTING = new Set([
  "POINT_CLOUD", "CURVE", "VECTOR", "MESH", "SURFACE", "SOLID", "VECTOR_FIELD",
  "STREAMLINE", "ISOSURFACE", "TRAJECTORY", "REGION",
  // 17 to 24. Each draws its own frame — drawsOwnFrame() lists the same
  // entries — and a card that supplies its own frame has already fitted
  // itself; there is nothing for the shared transform to do but fail.
  "POINT_STATE_4D", "VECTOR_4D", "TRAJECTORY_4D", "FIELD_4D",
  "ND_COORDINATES", "ND_PROJECTION", "SLICE", "ANIMATION",
]);
export const isSelfFitting = (f) => SELF_FITTING.has(f.primitive);

const BOX = { VECTOR: (v) => ({ min: v.point, max: v.point.map((x, i) => x + v.world[i]) }), SPHERE: sphereBox, ELLIPSOID: ellipsoidBox, CUBOID: cuboidBox, CYLINDER: cylinderBox, CONE: coneBox };

/**
 * Primitives that can be carried into the shared scene. A surface fits itself
 * from its own iso-lines and has no transform that keeps it honest, so a
 * surface with a stated centre is still shown alone — which the label says.
 */
const MERGEABLE = new Set(["VECTOR", "SPHERE", "ELLIPSOID", "CUBOID", "CYLINDER", "CONE"]);
// Keyed by the entry's name, like isDataFigure and isSelfFitting. It used to
// read object.kind, and the two conventions sat side by side in one file
// working only because every mergeable entry happens to share its name with
// its kind — which is exactly the coincidence that hid the empty isosurface
// and the empty region.
export const isMergeable = (f) => MERGEABLE.has(f.primitive);

/**
 * How a refusal's attribution reads to someone holding the manuscript. The
 * wording is deliberate: a source that simply gives no numbers has done
 * nothing wrong, and must never be shown as though it had.
 */
// One definition, in pcs-figure-verdict.js, and re-exported here because
// callers already import it from this module. Two copies of these sentences
// would be two visual languages: the card would say one thing and a research
// card another, about the same refusal.
export { ATTRIBUTION_TEXT };


/**
 * The lines the source-primitive header shows, as text.
 *
 * Extracted from the header's markup because the markup was never reachable
 * by a test: a line that could never have appeared went live once, and the
 * only thing that noticed was a person looking at the page. What the page
 * says about its own reading should be checkable without a DOM.
 */
export function sourcePrimitiveHeadline(binding) {
  const all = binding?.figures || [];
  const drawableCount = all.filter((f) => f.status !== "UNBOUND").length;
  const placedCount = all.filter((f) => f.status === "BOUND" && isMergeable(f)).length;
  const refusedCount = all.filter((f) => f.status === "UNBOUND").length;
  const split = binding?.counts?.byAttribution || {};
  const share = [
    [split.SOURCE_CONTRADICTION, "CONTRADICTION"],
    [split.SOURCE_INCOMPLETE, "INCOMPLETE"],
    [split.SOURCE_SILENT, "SILENT · NOT A DEFECT"],
    [split.DICTIONARY_LIMIT, "THIS DICTIONARY"],
    [split.UNATTRIBUTED, "NOT SETTLED"],
  ].filter(([n]) => n > 0).map(([n, t]) => `${n} ${t}`).join(" · ");
  const kept = binding?.counts?.conservation;
  return Object.freeze({
    counts: `SOURCE PRIMITIVES ${drawableCount} DRAWN · ${placedCount} PLACED · ${refusedCount} NOT BUILDABLE`,
    share: share ? `OF THOSE ${share}` : null,
    // Shown only when it fails, and then loudly: a split that quietly loses
    // entries would read as a smaller paper rather than a fault in the reading.
    conservation: kept && kept.holds === false
      ? `ATTRIBUTION NOT CONSERVED ${kept.sum} classified into ${kept.classified} · this is a fault in the reading, not in the source`
      : null,
  });
}


/**
 * The declared projections this picture carries, and what each would show.
 *
 * All three are coordinate selections written as 3×4 matrices, so entry 17's
 * contract is satisfied by each. They exist to make one thing visible: the
 * same source state under a different declared projection is a different
 * picture and the same state. The source does not change when the view does.
 */
// Rows are separated by "|", not by the middle dot the card joins its own
// clauses with: a matrix written with the separator was cut in half on the
// card, and half a matrix is worse than none.
export const DECLARED_PROJECTIONS = Object.freeze([
  Object.freeze({ name: "P123", shows: Object.freeze([1, 2, 3]), hides: 4, matrix: "[1 0 0 0 | 0 1 0 0 | 0 0 1 0]" }),
  Object.freeze({ name: "P124", shows: Object.freeze([1, 2, 4]), hides: 3, matrix: "[1 0 0 0 | 0 1 0 0 | 0 0 0 1]" }),
  Object.freeze({ name: "P134", shows: Object.freeze([1, 3, 4]), hides: 2, matrix: "[1 0 0 0 | 0 0 1 0 | 0 0 0 1]" }),
  // Added for entry 18. With three projections q1 could never be the hidden
  // coordinate, so "the hidden one follows the projection" was demonstrable
  // for three coordinates out of four — a rule with a quarter of itself
  // unreachable on the page.
  Object.freeze({ name: "P234", shows: Object.freeze([2, 3, 4]), hides: 1, matrix: "[0 1 0 0 | 0 0 1 0 | 0 0 0 1]" }),
]);

/** What each declared projection would display for one state. */
export function projectionAlternatives(state, drawnName = "P123") {
  return DECLARED_PROJECTIONS.map((p) => Object.freeze({
    ...p,
    drawn: p.name === drawnName,
    displays: Object.freeze(p.shows.map((i) => state.coordinates[i - 1].value)),
    hiddenValue: state.coordinates[p.hides - 1].value,
  }));
}

/**
 * Whether the declared-projection control belongs on screen for a selection.
 *
 * A pure answer, because the DOM version of this question was wrong and no
 * test could see it: the control was synchronised when the selection changed
 * and not when the scene was first built, so on a freshly analysed paper it
 * stood open offering a choice about a figure nobody had selected. Passing
 * null — nothing selected, or the ALL view — is the case that was broken.
 */

/**
 * Does this figure draw its own frame?
 *
 * The stage draws a generic x/y/z frame for everything. A four-coordinate
 * state draws its own, because under a declared projection those three axes
 * carry q1 q2 q3 — and the generic one was being drawn underneath it, so the
 * picture had two grids of different sizes turning together, and an axis
 * labelled x on a figure where entry 17 forbids exactly that reading.
 */

/**
 * The caption, in the two parts a reader wants separately.
 *
 * `headline` and `now` are what this picture is and what it is currently
 * drawn under — short, and always worth the room. `detail` is the figure's
 * full reading, which for entry 17 runs to a dozen lines and pushed the
 * drawing off its own stage. It is kept, and folded away until asked for.
 */
export function captionParts(figure, describe, stateOf, projection) {
  const head = `#${figure.number} ${figure.primitive} · ${stateOf(figure)}`;
  const now = projection
    ? `DRAWN UNDER ${projection.name} ${projection.matrix} · SHOWS q${projection.shows.join(" q")} · HIDES q${projection.hides} · THE SOURCE STATE IS UNCHANGED`
    : null;
  return Object.freeze({ head, detail: describe(figure), now, frame: "SHOWN ALONE IN ITS OWN FRAME · FITTED TO VIEW" });
}


/**
 * What the colour switch should be called right now.
 *
 * It encodes whichever coordinate the current projection hides, so a label
 * fixed at "q4" was wrong under P124 and P134 — and wrong in the way this
 * dictionary minds most, since a name is a claim. The switch says which
 * coordinate it is about to colour.
 */
export function encodeButtonLabel(projectionName) {
  const declared = DECLARED_PROJECTIONS.find((d) => d.name === projectionName) ?? DECLARED_PROJECTIONS[0];
  return `COLOUR q${declared.hides}`;
}

export function drawsOwnFrame(figure) {
  // Entry 18 owns its frame for the same reason entry 17 does: under a
  // declared projection those three axes carry q₁ q₂ q₃, and the stage's
  // generic frame would label them x, y and z on top of a figure whose first
  // rule is that a name is a claim.
  return !!figure && (figure.primitive === "POINT_STATE_4D" || figure.primitive === "VECTOR_4D"
    || figure.primitive === "TRAJECTORY_4D" || figure.primitive === "FIELD_4D"
    || figure.primitive === "ND_COORDINATES"
    // Entry 22 owns its frame for the sharpest version of that reason: its
    // three axes are named by whoever owns the projection, and the stage's
    // generic frame would call them x, y and z over a figure whose first
    // rule is DISPLAY AXIS ≠ SOURCE COORDINATE.
    || figure.primitive === "ND_PROJECTION"
    // Entry 23 owns its frame because the frame is the whole point. A slice
    // of a 4D object can look exactly like an ordinary 3D object, so the
    // status rides on the frame and cannot be dismissed:
    //     SLICE CONTEXT IS A FIRST-CLASS DISPLAY STATE
    || figure.primitive === "SLICE"
    // Entry 24 owns its frame because what it draws is not in ℝ³ at all: a
    // contact sheet and three clock axes have no x, y and z for the stage's
    // generic frame to label.
    || figure.primitive === "ANIMATION");
}

export function projectionControlVisible(figure) {
  return !!figure && figure.primitive === "POINT_STATE_4D";
}

/** What a figure's state is called on its card and in the readout. */
export function stateLabel(f) {
  if (f.status === "UNBOUND") return `NOT BUILDABLE · ${f.reason}`;
  if (f.status === "BOUND" && isMergeable(f)) return "PLACED";
  if (isDataFigure(f)) return "DATA · OWN FRAME";
  if (f.status === "BOUND") return "CENTRE STATED · OWN FRAME";
  return "LOCAL FRAME";
}

/** The primitive moved by −offset and scaled by k about the origin. */
export function fitted(object, offset, k) {
  // A vector is moved, never rescaled: its components are the data, and the
  // arrow's length is the picture's choice, carried as arrowScale instead.
  if (object.kind === "VECTOR") {
    return boundVector(object.point.map((x, i) => (x - offset[i]) * k), object.components, object.basis, { unit: object.unit, label: object.label });
  }
  const center = object.center.map((x, i) => (x - offset[i]) * k);
  switch (object.kind) {
    case "SPHERE": return sphere({ center, radius: object.radius * k });
    case "ELLIPSOID": return ellipsoid({ center, semiAxes: object.semiAxes.map((a) => a * k) });
    case "CUBOID": return cuboid({ center, size: object.size.map((s) => s * k) });
    case "CYLINDER": return cylinder({ center, radius: object.radius * k, height: object.height * k });
    case "CONE": return cone({ center, radius: object.radius * k, height: object.height * k });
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

/**
 * The hidden coordinate, written inside the picture.
 *
 * A reader who screenshots the viewport takes the geometry and leaves the card
 * behind, and with it every word about the coordinate that is not on an axis.
 * So q₄ is shown here — in the viewport, never in the geometry. It is a
 * readout, not a direction: no axis is drawn for it and no stroke is placed
 * anywhere because of its value.
 *
 * Returns the lines it wrote, so a test can read what a person would see.
 */
export function drawHiddenCoordinateReadout(ctx, object, hiddenIndex, view, options = {}) {
  const coordinate = (object?.coordinates || []).find((c) => c.index === hiddenIndex);
  if (!coordinate) return Object.freeze([]);
  const unit = coordinate.unit ? ` ${coordinate.unit}` : "";
  const compact = (options.width || 0) < 260;
  const lines = compact
    ? [`${coordinate.symbol} = ${coordinate.value}${unit} · hidden`]
    : ["HIDDEN COORDINATE", `${coordinate.symbol} = ${coordinate.value}${unit}`, "(not shown on an axis)"];
  const x = options.x ?? 8;
  let y = options.y ?? 14;
  ctx.save();
  ctx.textAlign = "left";
  for (const [i, line] of lines.entries()) {
    // The heading is set apart from the axis labels on purpose: an axis label
    // sits at the end of a drawn axis, and this sits in the corner of the
    // frame, so it cannot be read as a legend for a fourth one.
    ctx.font = i === 0 && !compact ? "600 10px ui-monospace, monospace" : "10px ui-monospace, monospace";
    ctx.fillStyle = i === 0 && !compact ? "#6d28d9" : "#3f3f46";
    ctx.fillText(line, x, y);
    y += 12;
  }
  ctx.restore();
  return Object.freeze(lines);
}


/**
 * Every state standing at one projected position, listed.
 *
 * The two points are not moved apart. Separating them would draw a picture in
 * which P123(X) ≠ P123(Y), which is false, and it would be done only to make
 * the picture easier to look at — the geometry would be wrong so that the
 * eye would be comfortable. The collision is resolved in the readout instead.
 */
export function drawCollisionReadout(ctx, states, hiddenIndex, options = {}) {
  if (!Array.isArray(states) || states.length < 2) return Object.freeze([]);
  const valueOf = (state) => {
    const c = (state.coordinates || []).find((x) => x.index === hiddenIndex);
    return c ? `${c.symbol} = ${c.value}${c.unit ? ` ${c.unit}` : ""}` : `${hiddenIndex} unavailable`;
  };
  const lines = [`STATES AT THIS POSITION (${states.length})`, ...states.map((state, i) => `${String.fromCharCode(65 + i)} : (${(state.values || []).join(", ")}) · ${valueOf(state)}`)];
  const x = options.x ?? 8;
  let y = options.y ?? 14;
  ctx.save();
  ctx.textAlign = "left";
  for (const [i, line] of lines.entries()) {
    ctx.font = i === 0 ? "600 10px ui-monospace, monospace" : "10px ui-monospace, monospace";
    ctx.fillStyle = i === 0 ? "#b45309" : "#3f3f46";
    ctx.fillText(line, x, y);
    y += 12;
  }
  ctx.restore();
  return Object.freeze(lines);
}

/**
 * The legend a colour channel must carry before it may be used.
 *
 * Colour is a channel, not a meaning. Left unlabelled, a continuous ramp reads
 * as a property of the thing — and a coordinate whose role the source never
 * stated would acquire one from the picture. So the legend names the
 * coordinate, the channel, the unit (or says there is none), keeps the role as
 * the source left it, and says the mapping is ours.
 *
 * With a single state there is no range to show. A full gradient would imply
 * one, so only the value is drawn.
 */
export function encodingLegendLines(coordinate, states) {
  if (!coordinate) return Object.freeze([]);
  const unit = coordinate.unit ? coordinate.unit : "(none)";
  const values = states.map((s) => (s.coordinates || []).find((c) => c.index === coordinate.index)?.value).filter((v) => typeof v === "number");
  const spread = values.length > 1 && Math.min(...values) !== Math.max(...values);
  return Object.freeze([
    `${coordinate.symbol} ENCODING (COLOUR)`,
    spread ? `${Math.min(...values)} ─ ${Math.max(...values)}${coordinate.unit ? ` ${coordinate.unit}` : ""}` : `value: ${coordinate.value}${coordinate.unit ? ` ${coordinate.unit}` : ""} · no range implied`,
    `Source coordinate: ${coordinate.symbol}`,
    `Unit: ${unit}`,
    `Semantic role: ${coordinate.semanticRole || "UNKNOWN"}`,
    "Encoding: PCS REPRESENTATION",
  ]);
}

export function drawEncodingLegend(ctx, coordinate, states, options = {}) {
  const lines = encodingLegendLines(coordinate, states);
  if (!lines.length) return lines;
  const x = options.x ?? 8;
  let y = options.y ?? 14;
  ctx.save();
  ctx.textAlign = "left";
  for (const [i, line] of lines.entries()) {
    ctx.font = i === 0 ? "600 10px ui-monospace, monospace" : "10px ui-monospace, monospace";
    ctx.fillStyle = i === 0 ? "#1d4ed8" : "#3f3f46";
    ctx.fillText(line, x, y);
    y += 12;
  }
  ctx.restore();
  return lines;
}


// The four-cube's sixteen vertices, as a 3D drawing: an outer cube, an inner
// cube, and the edges between them. It is the usual picture of a tesseract and
// it is not a fourth spatial direction — the inner cube is the same cube seen
// along a coordinate the screen does not have.
const TESSERACT_EDGES = (() => {
  const corners = [];
  for (let i = 0; i < 16; i += 1) corners.push([i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1, i & 8 ? 1 : -1]);
  const edges = [];
  for (let a = 0; a < 16; a += 1) {
    for (let b = a + 1; b < 16; b += 1) {
      let differing = 0;
      for (let k = 0; k < 4; k += 1) if (corners[a][k] !== corners[b][k]) differing += 1;
      if (differing === 1) edges.push([corners[a], corners[b]]);
    }
  }
  return Object.freeze(edges.map((e) => Object.freeze(e)));
})();

/**
 * The intuition layer: a tesseract, a cue along the coordinate that is not
 * drawn, and the three lines that say what they are.
 *
 * It exists because a person cannot see four directions and a picture of one
 * point tells them nothing about the state's shape. It is drawn faded and
 * dashed, always beneath the exact representation, and it can be switched off
 * — with it off, nothing it drew remains. It is never the source's geometry,
 * and it never moves the point.
 *
 * Returns the label it wrote, so a test can read what a reader would.
 */
export function drawIntuitionLayer(ctx, cam, view, options = {}) {
  const k = (options.scale ?? 0.55);
  const shrink = 0.55; // how far the inner cube sits along the undrawn coordinate
  const at = (v4) => {
    const w = v4[3] > 0 ? 1 : shrink;
    return project([v4[0] * w * k, v4[1] * w * k, v4[2] * w * k], cam, view.cx, view.cy, view.scale);
  };
  ctx.save();
  ctx.globalAlpha = 0.34;
  ctx.setLineDash([3, 3]);
  ctx.lineWidth = 1;
  ctx.strokeStyle = "#8b8b9a";
  for (const [a, b] of TESSERACT_EDGES) {
    const p = at(a), q = at(b);
    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
  }
  // The cue runs through the point. It is deliberately not drawn as an axis:
  // no arrowhead, no origin, no tick marks, and its label never says "axis".
  ctx.strokeStyle = "#a855f7";
  ctx.beginPath();
  ctx.moveTo(view.cx, view.cy - view.scale * 0.9);
  ctx.lineTo(view.cx, view.cy + view.scale * 0.9);
  ctx.stroke();
  ctx.restore();

  const label = ["4D INTUITION AID", "PCS REPRESENTATION", "NOT A LITERAL FOURTH SPATIAL AXIS"];
  const cue = `${options.hiddenSymbol || "q4"} projection cue · not a spatial axis`;
  ctx.save();
  ctx.textAlign = "left";
  ctx.font = "9px ui-monospace, monospace";
  ctx.fillStyle = "#7c3aed";
  ctx.fillText(cue, view.cx + 6, view.cy - view.scale * 0.9 + 10);
  let y = view.cy + view.scale * 0.95;
  for (const line of label) { ctx.fillStyle = "#6b7280"; ctx.fillText(line, view.cx - view.scale * 0.95, y); y += 11; }
  ctx.restore();
  return Object.freeze([cue, ...label]);
}


/**
 * The whole state, written where the picture can be read beside it.
 *
 * The axes show three coordinates and the readout shows the fourth; neither
 * shows the state. A reader comparing two pictures needs the tuple the source
 * actually wrote, in the frame, in the source's own order.
 */
export function drawStateTuple(ctx, object, options = {}) {
  const coords = object?.coordinates || [];
  if (!coords.length) return Object.freeze([]);
  const lines = [
    "STATE (4D)",
    `(${coords.map((c) => c.symbol).join(", ")}) = (${coords.map((c) => `${c.value}${c.unit ? ` ${c.unit}` : ""}`).join(", ")})`,
  ];
  const x = options.x ?? 8;
  let y = options.y ?? 0;
  ctx.save();
  ctx.textAlign = "left";
  for (const [i, line] of lines.entries()) {
    ctx.font = i === 0 ? "600 10px ui-monospace, monospace" : "10px ui-monospace, monospace";
    ctx.fillStyle = i === 0 ? "#0f766e" : "#3f3f46";
    ctx.fillText(line, x, y);
    y += 12;
  }
  ctx.restore();
  return Object.freeze(lines);
}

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
    case "CONE": {
      const p = projectCone(object, cam, { ...view, rings: { rings: 1, generators: 10, segments: 48 }, outlineSegments: 96 });
      drawCone(ctx, p, undefined, { labels: options.labels }); return p.center;
    }
    case "POINT_CLOUD": {
      // The cloud fits itself to the view; scaled to sit like the other figures.
      const p = projectPointCloud(object, cam, { ...view, scale: view.scale * 0.7, pointSize: options.labels ? 2.5 : 1.5, overlays: { box: true, centroid: true } });
      drawPointCloud(ctx, p); return p.overlays.centroid || null;
    }
    case "POINT_STATE_4D": {
      // Entry 17 takes a declared 3×4 matrix and will not accept "just pick
      // three coordinates" as a projection. A selection IS such a matrix, so
      // it is written out rather than smuggled in, and its provenance stays
      // PCS_REPRESENTATION: this is how the picture shows the state, not how
      // the source projected it.
      // Which declared projection the picture is drawing. The default is
      // P123; the stage offers the others, and choosing one changes the view
      // and nothing else.
      const chosen = DECLARED_PROJECTIONS.find((d) => d.name === (options.projection ?? "P123")) ?? DECLARED_PROJECTIONS[0];
      // Declared as a coordinate selection rather than as the equivalent
      // general matrix. Both are legal 4D→3D operations and P123 is written
      // out on the card either way — but only a selection lets the readout
      // say which coordinate each axis carries and which one is hidden, and
      // that is the machine-checkable half of gates 17.43 and 17.44. A
      // general linear map mixes the coordinates, so the question has no
      // answer, and entry 17 answers null rather than guessing.
      // Every state this one lands on top of under the chosen projection is
      // projected with it. Two source states at one screen position is the
      // thing entry 17 most needs a reader to see, and a picture of one of
      // them shows a point where there are two.
      const together = [object, ...(options.collidesWith || [])];
      const cam4 = camera4D({});
      // Framed from the coordinates the projection shows, so the point never
      // sits on the edge of its own grid and the axis labels stay inside the
      // canvas. A picture whose labels fall off the frame has stopped being
      // for a reader.
      // Framed from all four coordinates, not from the three this projection
      // shows. Scaling to the shown three would resize the frame with every
      // switch and the point would land in the same place under each — the
      // picture would stop showing that a different projection is a different
      // picture, which is the one thing the switcher exists to demonstrate.
      // Framed from the coordinates this projection draws. The hidden one does
      // not set the frame: a state whose fourth coordinate is 300 K would
      // otherwise squash the three that are shown into the origin.
      const shownValues = together.flatMap((st) => chosen.shows.map((i) => Math.abs(st.values?.[i - 1] ?? 0)));
      const reach4 = Math.max(1.2, ...shownValues);
      const halfFrame = Math.min(view.cx, view.cy);
      // The margin is a share of the frame, not a fixed number of pixels: on a
      // card thumbnail a 34px inset is most of the picture.
      const margin = Math.min(34, halfFrame * 0.18);
      // A perspective projection does not scale distances evenly, so a frame
      // computed from the coordinates alone still let the point sit outside it.
      // Project once, measure what was actually drawn, shrink to fit, project
      // again. Two passes, and the picture contains its own subject.
      const fitFor = (scale) => projectStates(together, [...chosen.shows], cam4, { ...view, scale });
      let view4 = { ...view, scale: Math.min(view.scale * 0.45, ((halfFrame - margin) / reach4) * 0.92) };
      let p = fitFor(view4.scale);
      if (p.status !== "STATE_VALID") return null;
      const overflow = Math.max(
        ...p.points.map((q) => Math.max(Math.abs(q.at.x - view.cx), Math.abs(q.at.y - view.cy))),
        1,
      );
      const room = halfFrame - margin;
      if (overflow > room) {
        view4 = { ...view, scale: view4.scale * (room / overflow) };
        const refit = fitFor(view4.scale);
        if (refit.status === "STATE_VALID") p = refit;
      }

      // Beneath everything, and only when asked for. Off by default: the exact
      // representation is what the page owes a reader, and the aid is what it
      // offers them.
      if (options.intuition) {
        const hiddenSymbol = (object.coordinates || []).find((c) => c.index === chosen.hides)?.symbol || `q${chosen.hides}`;
        drawIntuitionLayer(ctx, cam4, view4, { hiddenSymbol, scale: reach4 * 0.62 });
      }

      // The scaffold is drawn here rather than borrowed from the stage: these
      // axes carry q₁ q₂ q₃ under this projection, not x, y and z, and an
      // unlabelled axis is exactly the reading entry 17 forbids.
      const at = (q) => project(q, cam4, view4.cx, view4.cy, view4.scale);
      const reach = reach4;
      ctx.save();
      ctx.lineWidth = 1;
      ctx.strokeStyle = "rgba(31,77,120,0.45)";
      for (const [a, b] of generateGrid(reach, 3, 0)) { const u = at(a), v = at(b); ctx.beginPath(); ctx.moveTo(u.x, u.y); ctx.lineTo(v.x, v.y); ctx.stroke(); }
      const axes4 = generateAxes(reach);
      const ends = [];
      ["x", "y", "z"].forEach((name, i) => {
        const [a, b] = axes4[`${name}Axis`];
        const u = at(a), v = at(b);
        ctx.strokeStyle = STATE_STYLE.axis[i]; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(u.x, u.y); ctx.lineTo(v.x, v.y); ctx.stroke();
        ends.push(v);
      });
      ctx.restore();
      // The frozen helper writes each label at a fixed offset from the axis
      // end, which falls outside a small frame. The ends are nudged inward
      // first; the label text itself is still entry 17's.
      // Measured, not 96. The constant was the same kind of guess as entry
      // 18's 110, and the same size too small: "q1 (role UNKNOWN, m)" is
      // about 132px and ran 41.5px past a 280px card. The widest label the
      // card will actually draw sets the bound.
      const frame17 = options.frameWidth ?? view.cx * 2;
      let widest17 = 96;
      if (ctx.measureText) {
        ctx.save();
        ctx.font = "11px ui-monospace, monospace";
        for (let i = 0; i < (object.symbols || []).length; i += 1) {
          const unit = object.units && object.units[i] ? `, ${object.units[i]}` : "";
          const role = (object.semanticRoles && object.semanticRoles[i]) || "UNKNOWN";
          widest17 = Math.max(widest17, ctx.measureText(`${object.symbols[i]} (role ${role}${unit})`).width);
        }
        ctx.restore();
      }
      const inset = ends.map((e) => ({
        x: Math.min(Math.max(e.x, 6), Math.max(6, frame17 - widest17 - 6)),
        y: Math.min(Math.max(e.y, (options.safeTop ?? 0) + 16), (options.frameHeight ?? view.cy * 2) - 8),
      }));
      if (p.axes) drawAxisLabels(ctx, p, inset, STATE_STYLE);
      // A dot floating in an empty frame reads as unplaced. The dropped line
      // ties it to the plane the grid draws — it is a depth cue about the three
      // coordinates already shown, and carries nothing about the hidden one.
      ctx.save();
      ctx.setLineDash([2, 3]);
      ctx.strokeStyle = "rgba(100,116,139,0.55)";
      ctx.lineWidth = 1;
      for (const q of p.points) {
        const foot = at([q.position3[0], q.position3[1], 0]);
        ctx.beginPath(); ctx.moveTo(q.at.x, q.at.y); ctx.lineTo(foot.x, foot.y); ctx.stroke();
      }
      ctx.restore();
      drawStates(ctx, p);
      // The coordinate this projection hides, kept visible as information.
      const width = options.frameWidth ?? view.cx * 2;
      const top = (options.safeTop ?? 0) + 14;
      const readout = drawHiddenCoordinateReadout(ctx, object, chosen.hides, view, { width, x: 8, y: top });
      // Both states' hidden values when two stand at one position, below the
      // first readout rather than beside a moved point.
      let cursor = top + readout.length * 12 + 6;
      if (together.length > 1) cursor += drawCollisionReadout(ctx, together, chosen.hides, { x: 8, y: cursor }).length * 12 + 6;
      // The source's own tuple, in the frame, so two pictures can be compared
      // without going back to the card.
      // At the foot of the frame when there is room for it there, and directly
      // under the readouts when there is not. Pinned to the bottom regardless,
      // it printed itself across the collision list.
      const floor = (options.frameHeight ?? view.cy * 2) - (options.labels ? 46 : 30);
      if (floor > cursor + 18) drawStateTuple(ctx, object, { x: 8, y: floor });
      else drawStateTuple(ctx, object, { x: 8, y: cursor });
      // A coordinate whose role the source never stated is not coloured unless
      // someone asks for it: mapping an unexplained quantity onto a ramp is an
      // interpretation, and an undeclared one.
      if (options.encodeHidden) {
        const coordinate = (object.coordinates || []).find((c) => c.index === chosen.hides);
        drawEncodingLegend(ctx, coordinate, together, { x: 8, y: cursor + 30 });
      }
      // Returns false when there is nothing to label, so a badge never appears
      // over a state that collided with nothing.
      drawCollisionBadge(ctx, p, STATE_STYLE);
      return null;
    }
    case "VECTOR_4D": {
      // One frame, drawn here, with the coordinate names this projection
      // shows. Never the stage's x/y/z.
      const chosen4 = DECLARED_PROJECTIONS.find((d) => d.name === (options.projection ?? "P123")) ?? DECLARED_PROJECTIONS[0];
      const camV = camera4D({});
      const shown = chosen4.shows.map((i) => Math.abs(object.values[i - 1]));
      const tailAbs = object.tail ? chosen4.shows.map((i) => Math.abs(object.tail[i - 1])) : [0];
      const reachV = Math.max(1.2, ...shown, ...tailAbs);
      const halfV = Math.min(view.cx, view.cy);
      const marginV = Math.min(34, halfV * 0.18);
      // MEASURE → ALLOCATE → RENDER → VERIFY.
      //
      // Before this, the readout owned the whole card and the axis labels were
      // clamped into whatever was left, which was the same space. Measured on
      // the served page, a vector label ran through a readout line for 112.6
      // pixels. Neither renderer had asked who owned the region.
      //
      //     READOUT REGION ∩ GEOMETRY LABEL REGION = ∅
      //
      // The geometry may be moved to make room — that is a layout transform —
      // but nothing it claims about the source changes with it.
      //
      //     LAYOUT TRANSFORM ≠ SOURCE GEOMETRY TRANSFORM
      const frameWv = options.frameWidth ?? view.cx * 2;
      const frameHv = options.frameHeight ?? view.cy * 2;
      const linesV = vectorReadout(object, chosen4);
      const stepV = 12;
      ctx.save();
      ctx.font = "9px ui-monospace, monospace";
      const readoutHv = linesV.reduce((a, [, value]) =>
        a + (stepV - 2) + wrapToWidth(ctx, value, "9px ui-monospace, monospace", Math.max(40, frameWv - 16)).length * stepV, 0);
      ctx.font = "11px ui-monospace, monospace";
      const labelWv = Math.max(...chosen4.shows.map((coord) =>
        (ctx.measureText ? ctx.measureText(`${object.symbols[coord - 1]} (role ${object.semanticRoles[coord - 1]})`).width : 90)));
      ctx.restore();

      const lanesV = allocate({
        width: frameWv, height: frameHv, safeTop: options.safeTop ?? 0,
        readoutWidthNeeded: frameWv - 16, readoutHeightNeeded: readoutHv + 14,
        geometryWidthNeeded: Math.max(120, labelWv + 20),
        geometryHeightNeeded: Math.max(90, (halfV - marginV) * 1.1),
      });
      const geoBand = lanesV.geometry;
      const geoCx = (geoBand.x0 + geoBand.x1) / 2;
      const geoCy = (geoBand.y0 + geoBand.y1) / 2;
      const geoHalf = Math.min((geoBand.x1 - geoBand.x0) / 2, (geoBand.y1 - geoBand.y0) / 2);
      const viewV = {
        ...view, cx: geoCx, cy: geoCy,
        scale: Math.min(view.scale * 0.45, ((Math.max(24, geoHalf - marginV)) / reachV) * 0.92),
      };

      const atV = (q) => project(q, camV, viewV.cx, viewV.cy, viewV.scale);
      ctx.save();
      ctx.lineWidth = 1;
      ctx.strokeStyle = "rgba(31,77,120,0.45)";
      for (const [a, b] of generateGrid(reachV, 3, 0)) { const u = atV(a), v = atV(b); ctx.beginPath(); ctx.moveTo(u.x, u.y); ctx.lineTo(v.x, v.y); ctx.stroke(); }
      const axesV = generateAxes(reachV);
      const endsV = [];
      ["x", "y", "z"].forEach((name, i) => {
        const [a, b] = axesV[`${name}Axis`];
        const u = atV(a), v = atV(b);
        ctx.strokeStyle = VECTOR_STYLE.axis[i]; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(u.x, u.y); ctx.lineTo(v.x, v.y); ctx.stroke();
        endsV.push(v);
      });
      ctx.restore();
      // Axis names come from the coordinates this projection shows, and carry
      // the role the source left on them.
      ctx.save();
      ctx.font = "11px ui-monospace, monospace";
      const placedV = separateLabels(ctx,
        chosen4.shows.map((c) => `${object.symbols[c - 1]} (role ${object.semanticRoles[c - 1]})`),
        endsV, geoBand, { font: "11px ui-monospace, monospace", lineHeight: 13 });
      chosen4.shows.forEach((coord, i) => {
        ctx.fillStyle = VECTOR_STYLE.axis[i];
        const label = `${object.symbols[coord - 1]} (role ${object.semanticRoles[coord - 1]})`;
        // Measured, not 110. The constant was narrower than "v2 (role UNKNOWN)"
        // at 113px, so the label it was meant to keep inside the card ran
        // three pixels past the edge.
        ctx.fillText(label, placedV[i].x, placedV[i].y);
      });
      ctx.restore();

      const arrow = projectedArrow(object, chosen4, camV, viewV);
      drawArrow(ctx, arrow);
      // The readout is part of the picture: a screenshot of the geometry must
      // carry what the geometry does not say by itself.
      if ((options.frameWidth ?? view.cx * 2) >= 260) {
        {
          const topV2 = lanesV.readout.y0 + 10;
          const floorV = Math.min(readoutFloor(lanesV), frameHv - 20);
          // The exact test: the readout returns how many entries it drew.
          // Comparing a predicted height against a floor was close enough to
          // be wrong on 389 cards, which said "more below" with room to spare.
          const drewV = drawReadout(ctx, linesV, { x: lanesV.readout.x0, y: topV2, width: frameWv - (lanesV.readout.x0 - 8), step: stepV, maxY: floorV });
          if (drewV < linesV.length) drawOverflowNote(ctx, { content: { x0: 8, x1: frameWv - 8, y0: lanesV.content.y0, y1: frameHv - 6 }, everythingShown: false, shortfall: Math.round(topV2 + readoutHv - floorV) });
        }
      } else {
        ctx.save();
        ctx.font = "10px ui-monospace, monospace";
        ctx.fillStyle = VECTOR_STYLE.label;
        ctx.fillText(`${object.symbols[chosen4.hides - 1]} = ${object.values[chosen4.hides - 1]} · hidden`, 8, (options.safeTop ?? 0) + 14);
        ctx.restore();
      }
      return null;
    }
    case "TRAJECTORY_4D": {
      // One frame, drawn here, named by the coordinates this projection shows.
      // Never the stage's x/y/z: a name is a claim, and the source made none.
      const chosenT = DECLARED_PROJECTIONS.find((d) => d.name === (options.projection ?? "P123")) ?? DECLARED_PROJECTIONS[0];
      const camT = camera4D({});
      const shownT = object.samples.flatMap((s) => chosenT.shows.map((i) => Math.abs(s.values[i - 1])));
      const reachT = Math.max(1.2, ...shownT);
      const halfT = Math.min(view.cx, view.cy);
      const marginT = Math.min(34, halfT * 0.18);
      // The same spatial contract entry 18 was wired to: two lanes, measured,
      // never the same region claimed twice.
      //
      //     READOUT REGION ∩ GEOMETRY LABEL REGION = ∅
      const frameWT = options.frameWidth ?? view.cx * 2;
      const frameHT = options.frameHeight ?? view.cy * 2;
      // Measured: the readout's own wrapped height, not a fraction of the card.
      // Sized without the polyline, because the polyline needs the lane this
      // sizing produces. The line count does not depend on it; the values do,
      // and the note below is decided at draw time from the real lines.
      const linesT = trajectoryReadout(object, chosenT, {});
      const readoutNeedT = linesT.reduce((a, [, v]) => {
        ctx.save(); ctx.font = "9px ui-monospace, monospace";
        const n = wrapToWidth(ctx, v, "9px ui-monospace, monospace", Math.max(40, frameWT - 16)).length;
        ctx.restore();
        return a + (12 - 2) + n * 12;
      }, 0) + 14;
      const lanesT = allocate({
        width: frameWT, height: frameHT, safeTop: options.safeTop ?? 0,
        readoutWidthNeeded: frameWT - 16, readoutHeightNeeded: readoutNeedT,
        geometryWidthNeeded: 120,
        geometryHeightNeeded: Math.max(90, (halfT - marginT) * 1.1),
      });
      const geoT = lanesT.geometry;
      const geoHalfT = Math.min((geoT.x1 - geoT.x0) / 2, (geoT.y1 - geoT.y0) / 2);
      const viewT = {
        ...view,
        cx: (geoT.x0 + geoT.x1) / 2,
        cy: (geoT.y0 + geoT.y1) / 2,
        scale: Math.min(view.scale * 0.45, ((Math.max(24, geoHalfT - marginT)) / reachT) * 0.92),
      };

      const atT = (q) => project(q, camT, viewT.cx, viewT.cy, viewT.scale);
      ctx.save();
      ctx.lineWidth = 1;
      ctx.strokeStyle = "rgba(31,77,120,0.45)";
      for (const [a, b] of generateGrid(reachT, 3, 0)) { const u = atT(a), v = atT(b); ctx.beginPath(); ctx.moveTo(u.x, u.y); ctx.lineTo(v.x, v.y); ctx.stroke(); }
      const axesT = generateAxes(reachT);
      const endsT = [];
      ["x", "y", "z"].forEach((name, i) => {
        const [a, b] = axesT[`${name}Axis`];
        const u = atT(a), v = atT(b);
        ctx.strokeStyle = VECTOR_STYLE.axis[i]; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(u.x, u.y); ctx.lineTo(v.x, v.y); ctx.stroke();
        endsT.push(v);
      });
      ctx.restore();
      ctx.save();
      ctx.font = "11px ui-monospace, monospace";
      const placedT = separateLabels(ctx, chosenT.shows.map((c) => `q${c}`), endsT, geoT,
        { font: "11px ui-monospace, monospace", lineHeight: 13 });
      chosenT.shows.forEach((coord, i) => {
        ctx.fillStyle = VECTOR_STYLE.axis[i];
        ctx.fillText(`q${coord}`, placedT[i].x, placedT[i].y);
      });
      ctx.restore();

      const poly = projectedPolyline(object, chosenT, camT, viewT);
      // Order matters: the path goes under the states, and the crossing ring
      // over both — it marks a place, and must not be mistaken for one.
      drawPath(ctx, poly, pathModel(object));
      drawSamples(ctx, poly);
      drawOrientation(ctx, poly, object);
      drawCrossings(ctx, object, poly);
      if ((options.frameWidth ?? view.cx * 2) >= 260) {
        {
          const realT = trajectoryReadout(object, chosenT, { polyline: poly });
          const topT2 = lanesT.readout.y0 + 10;
          const floorT = Math.min(readoutFloor(lanesT), frameHT - 20);
          const needT = realT.reduce((a, [, v]) => {
            ctx.save(); ctx.font = "9px ui-monospace, monospace";
            const n = wrapToWidth(ctx, v, "9px ui-monospace, monospace", Math.max(40, frameWT - 16)).length;
            ctx.restore(); return a + 10 + n * 12;
          }, 0);
          const drewT = drawTrajectoryReadout(ctx, realT, { x: lanesT.readout.x0, y: topT2, width: frameWT - (lanesT.readout.x0 - 8), maxY: floorT });
          if (drewT < realT.length) drawOverflowNote(ctx, { content: { x0: 8, x1: frameWT - 8, y0: lanesT.content.y0, y1: frameHT - 6 }, everythingShown: false, shortfall: Math.round(topT2 + needT - floorT) });
        }
      }
      return null;
    }
    case "FIELD_4D": {
      // One frame, named by the coordinates this projection shows. The domain
      // itself is never outlined: its extent was not stated, and a boundary
      // would be a shape nobody gave.
      const chosenF = DECLARED_PROJECTIONS.find((d) => d.name === (options.projection ?? "P123")) ?? DECLARED_PROJECTIONS[0];
      const camF = camera4D({});
      const shownF = object.samples.flatMap((s) => chosenF.shows.map((i) => Math.abs(s.position[i - 1])));
      const reachF = Math.max(1.2, ...shownF);
      const halfF = Math.min(view.cx, view.cy);
      const marginF = Math.min(34, halfF * 0.18);
      // The same spatial contract entry 18 was wired to: two lanes, measured,
      // never the same region claimed twice.
      //
      //     READOUT REGION ∩ GEOMETRY LABEL REGION = ∅
      const frameWF = options.frameWidth ?? view.cx * 2;
      const frameHF = options.frameHeight ?? view.cy * 2;
      // Measured: the readout's own wrapped height, not a fraction of the card.
      const linesF = fieldReadout(object, chosenF);
      const readoutNeedF = linesF.reduce((a, [, v]) => {
        ctx.save(); ctx.font = "9px ui-monospace, monospace";
        const n = wrapToWidth(ctx, v, "9px ui-monospace, monospace", Math.max(40, frameWF - 16)).length;
        ctx.restore();
        return a + (12 - 2) + n * 12;
      }, 0) + 14;
      const lanesF = allocate({
        width: frameWF, height: frameHF, safeTop: options.safeTop ?? 0,
        readoutWidthNeeded: frameWF - 16, readoutHeightNeeded: readoutNeedF,
        geometryWidthNeeded: 120,
        geometryHeightNeeded: Math.max(90, (halfF - marginF) * 1.1),
      });
      const geoF = lanesF.geometry;
      const geoHalfF = Math.min((geoF.x1 - geoF.x0) / 2, (geoF.y1 - geoF.y0) / 2);
      const viewF = {
        ...view,
        cx: (geoF.x0 + geoF.x1) / 2,
        cy: (geoF.y0 + geoF.y1) / 2,
        scale: Math.min(view.scale * 0.45, ((Math.max(24, geoHalfF - marginF)) / reachF) * 0.92),
      };

      const atF = (q) => project(q, camF, viewF.cx, viewF.cy, viewF.scale);
      ctx.save();
      ctx.lineWidth = 1;
      ctx.strokeStyle = "rgba(31,77,120,0.45)";
      for (const [a, b] of generateGrid(reachF, 3, 0)) { const u = atF(a), v = atF(b); ctx.beginPath(); ctx.moveTo(u.x, u.y); ctx.lineTo(v.x, v.y); ctx.stroke(); }
      const axesF = generateAxes(reachF);
      const endsF = [];
      ["x", "y", "z"].forEach((name, i) => {
        const [a, b] = axesF[`${name}Axis`];
        const u = atF(a), v = atF(b);
        ctx.strokeStyle = VECTOR_STYLE.axis[i]; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(u.x, u.y); ctx.lineTo(v.x, v.y); ctx.stroke();
        endsF.push(v);
      });
      ctx.restore();
      ctx.save();
      ctx.font = "11px ui-monospace, monospace";
      const placedF = separateLabels(ctx, chosenF.shows.map((c) => `q${c}`), endsF, geoF,
        { font: "11px ui-monospace, monospace", lineHeight: 13 });
      chosenF.shows.forEach((coord, i) => {
        ctx.fillStyle = VECTOR_STYLE.axis[i];
        ctx.fillText(`q${coord}`, placedF[i].x, placedF[i].y);
      });
      ctx.restore();

      const pf = projectedField(object, chosenF, camF, viewF);
      // Membership marks first, under the samples: they say which positions
      // were declared, and they connect to nothing.
      drawMembershipMarks(ctx, membershipMarks(object), (pos) => {
        const k = pf ? pf.displayScale : 1;
        return project(chosenF.shows.map((i) => pos[i - 1] * k), camF, viewF.cx, viewF.cy, viewF.scale);
      });
      drawFieldSamples(ctx, object, pf);
      drawFieldCollisions(ctx, pf);
      if ((options.frameWidth ?? view.cx * 2) >= 260) {
        {
          const topF2 = lanesF.readout.y0 + 10;
          const floorF = Math.min(readoutFloor(lanesF), frameHF - 20);
          const drewF = drawFieldReadout(ctx, linesF, { x: lanesF.readout.x0, y: topF2, width: frameWF - (lanesF.readout.x0 - 8), maxY: floorF });
          if (drewF < linesF.length) drawOverflowNote(ctx, { content: { x0: 8, x1: frameWF - 8, y0: lanesF.content.y0, y1: frameHF - 6 }, everythingShown: false, shortfall: Math.round(topF2 + readoutNeedF - floorF) });
        }
      }
      return null;
    }
    case "ND_COORDINATES": {
      // Entry 21's primary view is the record. A small frame is drawn only
      // because a stated basis has directions worth showing; when the source
      // stated none, nothing geometric appears and that is the honest result.
      // Nothing here projects n dimensions into three — that is entry 22.
      const camN = camera4D({});
      const halfN = Math.min(view.cx, view.cy);
      // The same spatial contract as 18, 19 and 20.
      const frameWN = options.frameWidth ?? view.cx * 2;
      const frameHN = options.frameHeight ?? view.cy * 2;
      const lanesN = allocate({
        width: frameWN, height: frameHN, safeTop: options.safeTop ?? 0,
        readoutWidthNeeded: frameWN - 16, readoutHeightNeeded: Math.min(frameHN * 0.55, 160),
        geometryWidthNeeded: 110,
        geometryHeightNeeded: Math.max(80, halfN * 0.9),
      });
      const geoN = lanesN.geometry;
      const geoHalfN = Math.min((geoN.x1 - geoN.x0) / 2, (geoN.y1 - geoN.y0) / 2);
      const viewN = {
        ...view,
        cx: (geoN.x0 + geoN.x1) / 2,
        cy: (geoN.y0 + geoN.y1) / 2,
        scale: Math.min(view.scale * 0.32, Math.max(18, geoHalfN * 0.9)),
      };
      const sketch = object.statedBasis ? basisSketch(object.statedBasis) : null;

      if (sketch) {
        const atN = (q) => project(q, camN, viewN.cx, viewN.cy, viewN.scale);
        ctx.save();
        ctx.lineWidth = 1;
        ctx.strokeStyle = "rgba(31,77,120,0.35)";
        const axesN = generateAxes(1.2);
        const endsN = [];
        ["x", "y", "z"].forEach((name, i) => {
          const [a, b] = axesN[`${name}Axis`];
          const u = atN(a), v = atN(b);
          ctx.strokeStyle = VECTOR_STYLE.axis[i]; ctx.lineWidth = 1.1;
          ctx.beginPath(); ctx.moveTo(u.x, u.y); ctx.lineTo(v.x, v.y); ctx.stroke();
          endsN.push(v);
        });
        ctx.restore();
        ctx.save();
        ctx.font = "10px ui-monospace, monospace";
        // Two axis names can land on each other when the projection puts their
        // axes close. Nudged apart inside the lane — the word moves, the axis
        // it names does not.
        const placedN = separateLabels(ctx, [1, 2, 3].map((c) => `q${c}`), endsN, geoN,
          { font: "10px ui-monospace, monospace", lineHeight: 12 });
        [1, 2, 3].forEach((coord, i) => {
          ctx.fillStyle = VECTOR_STYLE.axis[i];
          ctx.fillText(`q${coord}`, placedN[i].x, placedN[i].y);
        });
        ctx.restore();
        const origin = project([0, 0, 0], camN, viewN.cx, viewN.cy, viewN.scale);
        // The axis names are already placed, so the query mark is told where
        // not to go rather than being given a constant offset and hoping.
        {
          const avoidN = placedN.map((q, i) => textRect(ctx, `q${i + 1}`, "10px ui-monospace, monospace", q.x, q.y));
          drawBasisSketch(ctx, sketch, { x: origin.x, y: origin.y, scale: viewN.scale * 0.7, avoid: avoidN, lane: geoN });
        }
      }

      // Drawn at every width, unlike entries 17 to 20. There the readout
      // accompanies a geometry that carries the figure; here it *is* the
      // figure, and gating it on frame width left a source with no stated
      // basis as a blank card — a record that exists, showing nothing.
      const ndLines = representationReadout(object.coordinates, { basis: object.statedBasis, chart: object.chart });
      const narrow = (options.frameWidth ?? view.cx * 2) < 260;
      {
        const shownN = narrow ? ndLines.slice(0, 3) : ndLines;
        const topN2 = lanesN.readout.y0 + 10;
        const floorN = Math.min(readoutFloor(lanesN), frameHN - 20);
        const stepN = narrow ? 11 : 12;
        const needN = shownN.reduce((a, [, v]) => {
          ctx.save(); ctx.font = "9px ui-monospace, monospace";
          const n = wrapToWidth(ctx, v, "9px ui-monospace, monospace", Math.max(40, frameWN - 16)).length;
          ctx.restore(); return a + (stepN - 2) + n * stepN;
        }, 0);
        const drewN = drawNdReadout(ctx, shownN, { x: lanesN.readout.x0, y: topN2, step: stepN, width: frameWN - (lanesN.readout.x0 - 8), maxY: floorN });
        if (drewN < shownN.length) drawOverflowNote(ctx, { content: { x0: 8, x1: frameWN - 8, y0: lanesN.content.y0, y1: frameHN - 6 }, everythingShown: false, shortfall: Math.round(topN2 + needN - floorN) });
      }
      return null;
    }
    case "SLICE": {
      // The frame carries the slice status, and the geometry does not. That
      // is the rule the schematic could not keep: panel (D) asks for the same
      // object drawn twice, and three rounds never got the two knots closer
      // than 5% because every regeneration is a fresh drawing. Here the
      // sliced and unsliced object go through one call — drawSliceObject —
      // and differ only in whether a context header was drawn first.
      const s23 = object.slice;
      const refusedS = !s23 || s23.status !== "SLICE_VALID";
      const safeTopS = options.safeTop ?? 0;
      const frameWidthS = options.frameWidth ?? view.cx * 2;
      const narrowS = frameWidthS < 260;
      const context = refusedS ? null : sliceContext(s23);

      // A slice read from prose carries a condition and no records: a paper
      // that says where it cut has not thereby handed over what lies on the
      // cut. So nothing is drawn into the stage, and the card says that
      // rather than inventing points to fill it.
      const headerHeight = context && context.active
        ? drawSliceObject(ctx, [], null, {
          context,
          frame: { x: 0, y: safeTopS, w: frameWidthS, h: 18 },
        }).contextHeight
        : 0;

      if (refusedS) {
        const markS = sliceEmptyMark("NO_SAMPLE_MATCH");
        const atS = project([0, 0, 0], camera4D({}), view.cx, view.cy * 1.05, view.scale);
        drawSliceEmptyMark(ctx, markS, { x: atS.x, y: atS.y });
      } else {
        const note = exclusionNote(null);
        if (note) drawExclusionNote(ctx, note, { x: frameWidthS - 104, y: safeTopS + headerHeight + 8 });
      }

      const sliceLines = sliceReadout(s23 || object, {});
      const shownS = narrowS ? compactProjectionReadout(sliceLines) : sliceLines;
      const topS = safeTopS + headerHeight + 14;
      const floorS = (options.frameHeight ?? view.cy * 2) - 20;
      const neededS = projectionReadoutHeight(ctx, shownS, { x: 8, y: topS, step: narrowS ? 11 : 12, width: frameWidthS });
      drawProjectionReadout(ctx, shownS, { x: 8, y: topS, step: narrowS ? 11 : 12, width: frameWidthS, maxY: floorS });
      if (topS + neededS > floorS) {
        drawOverflowNote(ctx, { content: { x0: 8, x1: frameWidthS - 8, y0: safeTopS, y1: (options.frameHeight ?? view.cy * 2) - 6 }, everythingShown: false, shortfall: Math.round(topS + neededS - floorS) });
      }
      return null;
    }
    case "ANIMATION": {
      // The binder reads three records and assembles nothing, because entry
      // 24 plays what other entries admitted and admits nothing itself. So
      // the stage draws a contact sheet of *slots* rather than states: the
      // count and the rhythm are what the source gave, and an empty slot is
      // the honest drawing of a frame nobody handed over.
      //
      // The slots are positioned by the playback track, which is this entry's
      // own equation A(τ) = V(λ(τ)) put on the stage — uniform playback
      // spaces them evenly however unevenly the parameter was sampled, and a
      // proportional mapping spaces them by the parameter's own gaps.
      const safeTopA = options.safeTop ?? 0;
      const frameWidthA = options.frameWidth ?? view.cx * 2;
      const narrowA = frameWidthA < 260;
      const trackWidthA = Math.max(80, frameWidthA - 140);
      const track = animationTrack(object, { width: trackWidthA });
      // The slot width is settled before the pick, because the pick's spacing
      // rule is "at least one box apart" and a box has to have a width first.
      const slotW = Math.max(6, Math.min(28, trackWidthA / Math.max(1, object.frameCount) - 4));
      const slots = declaredSlots(object, { offsets: track ? track.offsets : null, width: trackWidthA, minPitch: slotW + 2 });
      const strip = animationClocks(object, { width: Math.max(60, frameWidthA - 180) });
      const arc = animationLoop(object);

      // A running cursor rather than a constant. The first version of this
      // block set the header height to 46 while drawing a baseline at 54, so
      // the clock heading was painted into the readout's first label — which
      // every test passed and a screenshot showed at once. That is entry 22's
      // defect exactly: a fixed number standing in for a measurement.
      const SLOT_H = 34;
      const LINE_A = 12;
      let yA = safeTopA + 8;
      if (slots && track) {
        drawDeclaredSlots(ctx, slots, track.offsets, { x: 12, y: yA, w: slotW, h: SLOT_H });
        yA += SLOT_H + LINE_A;
        // The heading the picture dropped three times, built from the symbols.
        ctx.save();
        ctx.fillStyle = "#cfe8ff";
        ctx.font = `600 10px ui-monospace, monospace`;
        ctx.textAlign = "left";
        ctx.fillText(strip.heading, 12, yA);
        yA += LINE_A;
        if (arc && arc.drawn) {
          ctx.fillText(arc.loop === "SOURCE_PERIODICITY" ? "⟲ the source's own period" : "⟲ replay · a display choice", 12, yA);
          yA += LINE_A;
        }
        ctx.restore();
      }
      const usedA = yA - safeTopA;

      const animLines = animationReadout(object, { slots });
      // Measured, not assumed. A note saying "more below" on a card with room
      // to spare is a false statement, which is the one thing this project
      // spends its whole time refusing to make. The height is taken without
      // the bound, then compared with the room there actually is.
      const shownA = narrowA ? compactProjectionReadout(animLines) : animLines;
      const topA = safeTopA + usedA + 16;
      const floorA = (options.frameHeight ?? view.cy * 2) - 20;
      const neededA = projectionReadoutHeight(ctx, shownA, { x: 8, y: topA, step: narrowA ? 11 : 12, width: frameWidthA });
      drawProjectionReadout(ctx, shownA, { x: 8, y: topA, step: narrowA ? 11 : 12, width: frameWidthA, maxY: floorA });
      if (topA + neededA > floorA) {
        drawOverflowNote(ctx, { content: { x0: 8, x1: frameWidthA - 8, y0: safeTopA, y1: (options.frameHeight ?? view.cy * 2) - 6 }, everythingShown: false, shortfall: Math.round(topA + neededA - floorA) });
      }
      return null;
    }
    case "ND_PROJECTION": {
      // The entry where PCS is allowed to throw information away, so the
      // card's job is to say what it discarded and whose projection did it.
      //
      // The object's kind matches the primitive's name. Entry 21's cards
      // drew nothing for a while because the switch read "ND_STRUCTURE"
      // while the case said "ND_COORDINATES", and that is not paid twice.
      const proj = object.projection;
      const refusedP = !proj || proj.status !== "PROJECTION_VALID";
      const safeTopP = options.safeTop ?? 0;
      const frameWidthP = options.frameWidth ?? view.cx * 2;
      const narrowP = frameWidthP < 260;
      // Replaced by the shared contract: a maxY alone could not separate these,
      // because the lines it may never drop were the ones overflowing. Two
      // lanes can, and nothing is dropped at all.
      const lanesP = allocate({
        width: frameWidthP, height: options.frameHeight ?? view.cy * 2, safeTop: safeTopP,
        readoutWidthNeeded: frameWidthP - 16, readoutHeightNeeded: Math.min((options.frameHeight ?? view.cy * 2) * 0.55, 170),
        geometryWidthNeeded: 120,
        geometryHeightNeeded: Math.max(80, Math.min(view.cx, view.cy) * 0.8),
      });

      if (refusedP) {
        const stage = projectionSealedStage(proj || object);
        const originP = project([0, 0, 0], camera4D({}), view.cx, view.cy * 0.9, view.scale);
        // A sealed stage, with nothing inside it. NO PROJECTION ADMISSION →
        // NO nD-AS-3D GEOMETRY, and an empty stage is not an empty canvas.
        drawProjectionSealedStage(ctx, stage, { x: originP.x, y: originP.y });
      } else {
        // The axes carry the names the projection owns: the selected source
        // coordinates for a subset, PC for a PCA, z for anything that mixes
        // them. The schematic needed three rounds to hold this rule and the
        // renderer holds it by construction.
        const names = projectionAxisNames(proj);
        const camP = camera4D({});
        const halfP = Math.min(view.cx, view.cy);
        // Into the lane, like 18 to 21. Moving the readout alone left the
        // axis names where they were, so "PC1" still met a readout row.
        const geoP = lanesP.geometry;
        const geoHalfP = Math.min((geoP.x1 - geoP.x0) / 2, (geoP.y1 - geoP.y0) / 2);
        const viewP = {
          ...view,
          cx: (geoP.x0 + geoP.x1) / 2,
          cy: (geoP.y0 + geoP.y1) / 2,
          scale: Math.min(view.scale * 0.32, Math.max(18, geoHalfP * 0.86)),
        };
        const atP = (q) => project(q, camP, viewP.cx, viewP.cy, viewP.scale);
        const axesP = generateAxes(1.2);
        const endsP = [];
        ctx.save();
        ["x", "y", "z"].forEach((name, i) => {
          const [a, b] = axesP[`${name}Axis`];
          const u = atP(a), v = atP(b);
          ctx.strokeStyle = VECTOR_STYLE.axis[i]; ctx.lineWidth = 1.1;
          ctx.beginPath(); ctx.moveTo(u.x, u.y); ctx.lineTo(v.x, v.y); ctx.stroke();
          endsP.push(v);
        });
        ctx.font = "10px ui-monospace, monospace";
        // The last of the five constant clamps, and the last pair of axis
        // names that could land on each other. The names a projection owns —
        // PC1/PC2/PC3 for a PCA, the source's own coordinates for a subset —
        // are the entry's subject, so two of them on one another is the
        // subject illegible.
        const placedP = separateLabels(ctx, names.names, endsP, geoP,
          { font: "10px ui-monospace, monospace", lineHeight: 12 });
        names.names.forEach((label, i) => {
          ctx.fillStyle = VECTOR_STYLE.axis[i];
          ctx.fillText(label, placedP[i].x, placedP[i].y);
        });
        ctx.restore();
        // No points are drawn: a source that declares a projection in prose
        // has given no records to project, and inventing some would be the
        // undisclosed PCS representation this entry calls a failure.
      }

      // Drawn at every width, as at entry 21: here the readout is the figure.
      //
      // When it will not fit, the card keeps the lines the entry cannot be
      // read without rather than clipping at its own edge. Clipping loses
      // whichever line happened to be last, and here the last line is the
      // integrity verdict.
      const projLines = projectionReadout(proj || object, { integrity: object.integrity });
      const stepP = narrowP ? 11 : 12;
      const topP = safeTopP + 14;
      const bandP = (options.frameHeight ?? view.cy * 2) - topP - 6;
      // The readout may not run down into the geometry. It used to: measured
      // on the served page at 280x200, "PC1" sat on top of "there is a number
      // here and PCS put it there". The bound is the top of the axis cross,
      // computed from the same formula the geometry uses, with a floor so the
      // card never collapses to nothing.
      const optsP = { x: lanesP.readout.x0, y: lanesP.readout.y0 + 10, step: stepP, width: frameWidthP - (lanesP.readout.x0 - 8), maxY: readoutFloor(lanesP) };
      const fits = projectionReadoutHeight(ctx, projLines, optsP) <= bandP;
      {
        const shownP = fits ? projLines : compactProjectionReadout(projLines);
        const floorP = Math.min(optsP.maxY ?? Infinity, (options.frameHeight ?? view.cy * 2) - 20);
        const needP = projectionReadoutHeight(ctx, shownP, { ...optsP, maxY: null });
        drawProjectionReadout(ctx, shownP, { ...optsP, maxY: floorP });
        if (optsP.y + needP > floorP) drawOverflowNote(ctx, { content: { x0: 8, x1: frameWidthP - 8, y0: safeTopP, y1: (options.frameHeight ?? view.cy * 2) - 6 }, everythingShown: false, shortfall: Math.round(optsP.y + needP - floorP) });
      }
      return null;
    }
    case "BOUNDARY_REGION": {
      // The window is the picture's, and so is the display band: a lattice
      // never lands within 1e-9 of ∂Ω, so what is drawn near the boundary is
      // "samples near ∂Ω" and not the boundary itself.
      const r = object.ambient.characteristicLength * 1.35;
      const win = { min: [-r, -r, -r], max: [r, r, r] };
      const sampling = sampleRegion(object, { window: win, resolution: options.labels ? 22 : 16 });
      if (sampling.status !== "REGION_VALID") return null;
      const framed = frameRegion(object, cam, { width: view.scale * 2, height: view.scale * 2, window: win, sampling });
      const p = projectRegion(object, sampling, cam, {
        ...view,
        scale: typeof framed?.scale === "number" ? framed.scale : view.scale * 0.7,
        centre: framed?.centre ?? [0, 0, 0],
        declaredWindow: win,
      });
      if (p.status && p.status !== "REGION_VALID") return null;
      drawRegion(ctx, p); return null;
    }
    case "TRAJECTORY": {
      const k = trajectoryViewScale(object, { width: view.scale * 2, height: view.scale * 2 });
      const p = projectTrajectory(object, cam, { ...view, scale: typeof k === "number" ? k : view.scale * 0.7 });
      if (p.status && p.status !== "TRAJECTORY_VALID") return null;
      drawTrajectory(ctx, p); return null;
    }
    // The extraction's own kind, not the entry's name: they differ here and
    // in BOUNDARY_REGION, and a switch on the wrong label draws nothing and
    // says nothing.
    case "ISOSURFACE_EXTRACTION": {
      const k = isoViewScale(object, { width: view.scale * 2, height: view.scale * 2 });
      const p = projectIsosurface(object, cam, { ...view, scale: typeof k === "number" ? k : view.scale * 0.7 });
      if (p.status !== "ISO_VALID") return null;
      drawIsosurface(ctx, p, undefined, { wireframe: !!options.labels }); return null;
    }
    case "STREAMLINE": {
      const k = streamlineViewScale(object, { width: view.scale * 2, height: view.scale * 2 });
      const p = projectStreamline(object, cam, { ...view, scale: typeof k === "number" ? k : view.scale * 0.7 });
      if (p.status !== "STREAMLINE_VALID") return null;
      drawStreamline(ctx, p); return null;
    }
    case "VECTOR_FIELD": {
      // The glyphs are scaled so the arrows stay apart; the field's own
      // magnitudes are never touched to achieve that.
      const n = options.labels ? 5 : 4;
      const sampling = sampleField(object, { counts: [n, n, n] });
      if (sampling.status !== "FIELD_VALID") return null;
      const colour = colourPlan(sampling);
      const plan = glyphPlan(sampling, { mode: "LINEAR", scale: 0.35 });
      const placed = placeGlyphs(plan, sampling);
      const p = projectField(placed, cam, { ...view, scale: view.scale * 0.5 });
      drawField(ctx, p, colour);
      return null;
    }
    case "SOLID": {
      // The solid fits itself from the points it finds inside its own bounds.
      const p = projectSolid(object, cam, { ...view, scale: view.scale * 0.7, samples: options.labels ? 18 : 12 });
      if (p.refused) return null;
      drawSolid(ctx, p); return p.centroid;
    }
    case "SURFACE": {
      // The surface fits itself to the view from its own iso-lines.
      const p = projectSurface(object, cam, { ...view, scale: view.scale * 0.7, loop: !!options.labels });
      drawSurface(ctx, p); return null;
    }
    case "MESH": {
      // The mesh fits itself to the view from its own vertices.
      const p = projectMesh(object, cam, { ...view, scale: view.scale * 0.7, faceNormals: !!options.labels });
      drawMesh(ctx, p); return null;
    }
    case "VECTOR": {
      // Without a scale from the caller the arrow is fitted to the frame; the
      // vector's own magnitude is never touched to make it fit.
      const g = glyph(object);
      if (g.status === "VECTOR_REFUSED") return null;
      const arrowScale = options.arrowScale ?? (g.geometryMagnitude > 0 ? 1.2 / g.geometryMagnitude : 1);
      const p = projectVector(object, cam, { ...view, arrowScale });
      if (p.refused) return null;
      drawVector(ctx, p, undefined, { label: options.labels ? object.label : null });
      return p.head;
    }
    case "CURVE": {
      // Fits itself to the view like the cloud; a polyline shows its vertices, no smooth frame.
      const p = projectCurve(object, cam, { ...view, scale: view.scale * 0.7 });
      drawCurve(ctx, p); return null;
    }
    default: return null;
  }
}

// A number formatter, given words. The nD entries carry parameters whose
// values are names — COORDINATE_SUBSET, SOURCE_DECLARED, NOT_ESTABLISHED —
// and Math.abs("SOURCE_DECLARED") is NaN, which is not < 5e-13, so the old
// body reached "SOURCE_DECLARED".toFixed and threw. A word formats as itself.
const fmt = (n) => {
  if (typeof n !== "number" || !Number.isFinite(n)) return String(n);
  const v = Math.abs(n) < 5e-13 ? 0 : n;
  return Number.isInteger(v) ? String(v) : v.toFixed(3).replace(/0+$/, "").replace(/\.$/, "");
};

/** A one-line reading of a figure's parameters, as the source gave them. */
export function describeParameters(figure) {
  if (figure.primitive === "POINT_CLOUD" && figure.object) {
    const pc = figure.object, f = figure.frame || {};
    const attrs = pc.attributes ? Object.keys(pc.attributes) : [];
    return [
      `${pc.count} points · ${uniquePositionCount(pc)} unique · rank ${principalAxes(pc).rank}`,
      `columns ${(f.columns || []).join(", ")}`,
      `frame ${f.coordinate_system || "UNSTATED"}`,
      `units ${f.units || "unstated"}`,
      attrs.length ? `attributes ${attrs.join(", ")}` : null,
      "own frame · not merged",
    ].filter(Boolean).join(" · ");
  }
  if (figure.primitive === "CURVE" && figure.object) {
    const c = figure.object, f = figure.frame || {}, o = figure.order || {};
    const crossings = c.representation === "POLYLINE" ? polylineSelfIntersections(c).length : 0;
    const unit = o.unit ? ` ${o.unit}` : "";
    return [
      `${c.count} ordered points · length ${fmt(arcLengthPolyline(c))}${f.units ? ` ${f.units}` : ""} · ${closure(c)}`,
      o.by ? `ordered by ${o.by} (declared in ${o.declared_in}) · range ${fmt(o.range[0])}–${fmt(o.range[1])}${unit}${o.time ? " · time recorded, not motion" : ""}` : null,
      crossings ? `${crossings} self-intersection${crossings > 1 ? "s" : ""} kept` : null,
      `columns ${(f.columns || []).join(", ")}`,
      `frame ${f.coordinate_system || "UNSTATED"}`,
      `units ${f.units || "unstated"}`,
      "own frame · not merged",
    ].filter(Boolean).join(" · ");
  }
  if (figure.primitive === "POINT_STATE_4D" && figure.object) {
    const st = figure.object, c = st.coordinates, q4 = c[3];
    const shown = c.slice(0, 3).map((x) => `${x.symbol} = ${fmt(x.value)}${x.unit ? ` ${x.unit}` : ""}`).join(" · ");
    const rep = figure.representationProjection;
    return [
      `${st.spaceClass}`,
      shown,
      // Hidden is not absent. q₄ has a value and is off the axes.
      `${q4.symbol} = ${fmt(q4.value)}${q4.unit ? ` ${q4.unit}` : ""} · role ${q4.semanticRole} · present, not on an axis`,
      q4.semanticRole === "UNKNOWN" ? "the source does not say what the fourth coordinate means, and this picture does not decide" : null,
      st.spaceClass === "FOUR_COORDINATE_STATE" ? "four coordinates · no ℝ⁴ claim · coordinates are not a metric" : null,
      "source projection NOT STATED",
      rep ? `representation ${rep.name} = [1 0 0 0 | 0 1 0 0 | 0 0 1 0] · shows q${rep.shows.join(" q")} · hides q${rep.hides} · ${rep.provenance}` : null,
      // Every declared projection this picture carries, and what each would
      // display. The same state under a different one is a different picture
      // and the same state: the view changes, the source does not.
      `under the other declared projections · ${projectionAlternatives(st, rep?.name ?? "P123")
        .filter((p) => !p.drawn)
        .map((p) => `${p.name} ${p.matrix} would show (${p.displays.map(fmt).join(", ")}) and hide q${p.hides} = ${fmt(p.hiddenValue)}`)
        .join(" · ")} · the source state is unchanged by any of them`,
      "loss YES · a rank-3 map cannot carry four independent degrees of freedom",
      // Two states on one screen point. Shown because the picture draws each
      // alone, so nothing else would tell the reader they overlap — and said
      // in entry 17's words, because the overlap is a fact about the
      // projection and not a reason to treat them as one state.
      figure.projectionCollision
        ? `projected position (${figure.projectionCollision.position.map(fmt).join(", ")}) shared with ${figure.projectionCollision.sharesWith.join(", ")} · NOT MERGED · ${figure.projectionCollision.note}`
        : null,
      "own frame · not merged",
    ].filter(Boolean).join(" · ");
  }
  if (figure.primitive === "REGION" && figure.object) {
    const r = figure.object, d = dimensionalContract(r);
    return [
      `${r.name} · ${r.definitionClass}`,
      figure.center ? `centred at (${figure.center.value.map(fmt).join(", ")})` : "centre not stated",
      // The one thing entry 16 will not infer, shown as what it is.
      `interior side ${r.interiorSide} · declared by the source`,
      `boundary ${r.boundaryMembership} · ${r.boundaryProvenance}`,
      `ambient ${d.ambient_dimension}D · region ${d.region_intrinsic_dimension}D · boundary ${d.boundary_intrinsic_dimension}D`,
      `regularity ${r.regularity}`,
      "boundary shown as samples near ∂Ω · a lattice does not land on it",
      // Where an attribute came from, when it came from the sentence after
      // the one that names the object. Read, not guessed — and said, so that
      // a reader can check the join for themselves.
      figure.attributeFromNextSentence ? `read across a sentence break from: "${figure.attributeFromNextSentence}"` : null,
      "own frame · not merged",
    ].filter(Boolean).join(" · ");
  }
  if (figure.primitive === "TRAJECTORY" && figure.object) {
    const t = figure.object, m = t.mathematical, pv = t.provenance;
    return [
      `${t.numerical.sampleCount} samples · t from ${fmt(m.domain.t0)} to ${fmt(m.domain.t1)} ${m.time.unit}`,
      figure.sourceFormula ? `as the source writes it: ${figure.sourceFormula}` : null,
      // Entry 15 keeps the closed form and its samples apart, and keeps an
      // analytic derivative apart from an estimated one.
      `${pv.sourceType} · ${pv.note}`,
      `frame ${m.frame} · time ${m.time.scale}${m.time.absolute ? " · absolute" : " · elapsed"}`,
      `ended ${t.termination}`,
      figure.parameters?.samples?.source === "CHOSEN_BY_THIS_PICTURE" ? "sample count chosen here, not stated" : null,
      "own frame · not merged",
    ].filter(Boolean).join(" · ");
  }
  if (figure.primitive === "ISOSURFACE" && figure.object) {
    const e = figure.object, id = e.levelSetIdentity || {}, p = figure.parameters || {};
    const chosen = figure.declaredByThePicture;
    return [
      e.mesh ? `${e.mesh.vertexCount} vertices · ${e.mesh.faceCount} faces` : `empty extraction · ${e.note || "no surface at this level"}`,
      `${id.fieldId ?? p.field?.value} at isovalue ${fmt(p.isovalue?.value)}`,
      figure.sourceFormula ? `as the source writes it: ${figure.sourceFormula}` : null,
      `grid ${(p.grid?.value || []).join(" × ")}${p.grid?.source === "CHOSEN_BY_THIS_PICTURE" ? " · chosen here, not stated" : ""}`,
      `values ${id.valueSource ?? "ANALYTIC"}`,
      // Two extractions that differ in these differ as objects, and the source
      // states neither, so the card says who chose them.
      chosen ? `comparison ${chosen.comparison} · ambiguity ${chosen.ambiguity} · declared by this picture, not by the source` : null,
      `extraction ${e.extractionId}`,
      "own frame · not merged",
    ].filter(Boolean).join(" · ");
  }
  if (figure.primitive === "STREAMLINE" && figure.object) {
    const l = figure.object, m = l.mathematical, n = l.numerical;
    return [
      `${l.points.length} points · arc length ${fmt(l.arcLength)}`,
      `seeded at (${m.seedPoint.map(fmt).join(", ")}) · ${m.integrationDirection}`,
      `of ${m.sourceFieldId} · field values ${m.fieldValueSource}`,
      // The integrator and the step are the picture's identity as much as the
      // field is: the same field with another step is another curve.
      `${n.integrator} · step ${fmt(n.stepSize)} · at most ${n.terminationPolicy.maxSteps} steps`,
      `ended ${l.termination}`,
      l.failure ? `numerical failure ${l.failure}` : null,
      n.interpolationProvenance ? `interpolation ${n.interpolationProvenance}` : "no interpolation needed · the field is analytic",
      "own frame · not merged",
    ].filter(Boolean).join(" · ");
  }
  if (figure.primitive === "VECTOR_FIELD" && figure.object) {
    const f = figure.object, d = divergence(f), c = curl(f);
    const [lo, hi] = f.domain.bounds;
    return [
      `${f.name} · ${f.representation}`,
      f.formula ? `as the source writes it: ${f.formula}` : "form recognised, formula not written",
      `on ${lo.map(fmt).join(", ")} … ${hi.map(fmt).join(", ")}`,
      // Entry 12 reserves these names and makes no claim; the card repeats
      // that rather than showing a number the primitive refuses to compute.
      `${d.quantity} and ${c.quantity} ${d.status}`,
      f.interpolation ? `interpolation ${f.interpolation.method}` : "no interpolation declared",
      "own frame · not merged",
    ].filter(Boolean).join(" · ");
  }
  if (figure.primitive === "SOLID" && figure.object) {
    const v = figure.object, vol = solidVolume(v), c = solidCentroid(v);
    return [
      `${v.family || v.representation} · ${v.representation}`,
      Object.entries(v.params || {}).filter(([k]) => k !== "center").map(([k, x]) => `${k} = ${Array.isArray(x) ? x.map(fmt).join(", ") : fmt(x)}`).join(" · "),
      figure.center ? `centre (${figure.center.value.map(fmt).join(", ")})` : "centre not stated",
      `volume ${fmt(vol.value)} · ${vol.quantity}${vol.of ? ` · of ${vol.of}` : ""}`,
      `centroid (${c.value.map(fmt).join(", ")})`,
      "own frame · not merged",
    ].filter(Boolean).join(" · ");
  }
  if (figure.primitive === "SURFACE" && figure.object) {
    const s2 = figure.object, o = orientability(s2), t = s2.topology;
    return [
      `${s2.family} · ${s2.representation}`,
      Object.entries(s2.params).filter(([k]) => k !== "center").map(([k, v]) => `${k} = ${fmt(v)}`).join(" · "),
      figure.center ? `centre (${figure.center.value.map(fmt).join(", ")})` : "centre not stated",
      `orientability ${o.status}`,
      t.hasBoundary ? "has a boundary" : "closed",
      "own frame · not merged",
    ].filter(Boolean).join(" · ");
  }
  if (figure.primitive === "MESH" && figure.object) {
    const m = figure.object, e = edgeReport(m), o = orientationReport(m), w = watertightness(m);
    // Every one of these is measured from the faces. None is read off the prose.
    return [
      `${m.vertexCount} vertices · ${m.faceCount} faces · ${m.edgeCount} edges`,
      `area ${fmt(meshArea(m).total)}`,
      `boundary edges ${e.boundary.length} · non-manifold ${e.nonManifold.length}`,
      `orientation ${o.status}`,
      `watertight ${w.status}`,
      `χ = ${eulerCharacteristic(m).chi}`,
      "measured from the faces · not read from the text",
      "own frame · not merged",
    ].join(" · ");
  }
  if (figure.primitive === "VECTOR" && figure.object) {
    const v = figure.object;
    const comps = `(${v.components.map(fmt).join(", ")})`;
    const frame = figure.declaredFrame || (v.basis?.name ?? "UNSTATED");
    return [
      `${v.vectorKind === "BOUND_VECTOR" ? "bound" : "free"} vector ${comps}${v.unit ? ` ${v.unit}` : ""}`,
      `components in the ${frame} frame`,
      v.point ? `applied at (${v.point.map(fmt).join(", ")})` : "no point of application · the tail drawn at the origin is the picture's choice",
      v.world ? `magnitude ${fmt(Math.hypot(...v.world))}` : "the declared frame has no world realisation · not drawn",
      v.physicalDimension ? `dimension ${v.physicalDimension}` : "physical dimension not declared",
    ].join(" · ");
  }
  const p = figure.parameters || {};
  const val = (x) => `${fmt(x.value)}${x.unit ? ` ${x.unit}` : ""}${x.source === "DERIVED_FROM_DIAMETER" ? " (from diameter)" : x.source === "DEFINITION_UNIT" ? " (unit)" : ""}`;
  const parts = Object.entries(p).map(([k, x]) => `${k} = ${val(x)}`);
  const from = figure.center?.source === "DERIVED_FROM_BASE_CENTER" ? ` · derived from base centre (${figure.center.from.map(fmt).join(", ")})`
    : figure.center?.source === "DERIVED_FROM_VERTEX" ? ` · derived from vertex (${figure.center.from.map(fmt).join(", ")})` : "";
  const c = figure.center ? `centre (${figure.center.value.map(fmt).join(", ")})${from}`
    : figure.reference?.status === "AMBIGUOUS_REFERENCE_POINT" ? `point (${figure.reference.value.map(fmt).join(", ")}) given, but not which point of the cone · local frame`
    : "centre not stated · local frame";
  return [...parts, c].join(" · ");
}

const STYLE_ID = "pcs-primitive-scene-style";
const CSS = `
.pcs-prim { display: flex; flex-direction: column; gap: 8px; min-height: 0; height: 100%; padding: 8px; box-sizing: border-box; font: 12px/1.5 -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: #fff; }
.pcs-prim-head { display: flex; flex-wrap: wrap; gap: 4px 14px; align-items: baseline; font: 700 .66rem/1.4 ui-monospace, SFMono-Regular, Menlo, monospace; letter-spacing: .12em; color: #22d3ee; }
.pcs-prim-head span { color: #9fb7d5; font-weight: 600; }
.pcs-prim-tabs { display: flex; flex-wrap: wrap; gap: 4px; }
.pcs-prim-tabs button { padding: 3px 9px; border: 1px solid rgba(34,211,238,.35); border-radius: 999px; background: rgba(8,24,39,.9); color: #9fb7d5; font: 600 .6rem ui-monospace, monospace; letter-spacing: .06em; cursor: pointer; }
.pcs-prim-tabs button[aria-pressed=true] { color: #fff; border-color: #22d3ee; background: rgba(34,211,238,.16); }
.pcs-prim-stage { position: relative; flex: 1 1 340px; min-height: 300px; border: 1px solid rgba(31,77,120,.78); border-radius: 8px; background: #030712; overflow: hidden; }
.pcs-prim-stage canvas { position: absolute; inset: 0; display: block; width: 100%; height: 100%; cursor: grab; touch-action: none; }
/* The caption is capped and scrolls. Uncapped it covered the drawing on the
   longest entries, and a figure underneath its own description is not a
   figure. It takes pointer events now because a scrollbar needs them. */
.pcs-prim-hud { position: absolute; left: 10px; top: 8px; right: 10px; max-width: calc(100% - 20px); max-height: 58%; overflow-y: auto; overscroll-behavior: contain; font: .62rem/1.6 ui-monospace, SFMono-Regular, Menlo, monospace; letter-spacing: .06em; color: #9fb7d5; pointer-events: auto; }
.pcs-prim-hud button[data-hud-toggle] { margin-left: 6px; padding: 1px 7px; border: 1px solid rgba(34,211,238,.35); border-radius: 999px; background: rgba(8,24,39,.9); color: #9fb7d5; font: 600 .58rem ui-monospace, monospace; letter-spacing: .05em; cursor: pointer; }
.pcs-prim-hud button[data-hud-toggle][aria-expanded=true] { color: #fff; border-color: #22d3ee; background: rgba(34,211,238,.16); }
.pcs-prim-hud::-webkit-scrollbar { width: 6px; }
.pcs-prim-hud::-webkit-scrollbar-thumb { background: rgba(159,183,213,.35); border-radius: 3px; }
.pcs-prim-hud b { color: #9d7cff; font-weight: 600; }
.pcs-prim-hud i { color: #cfe8ff; font-style: normal; }
.pcs-prim-projections { position: absolute; left: 8px; bottom: 34px; z-index: 1; display: flex; gap: 4px; }
.pcs-prim-projections[hidden] { display: none; }
.pcs-prim-projections button { padding: 3px 8px; border: 1px solid rgba(34,211,238,.35); border-radius: 999px; background: rgba(8,24,39,.9); color: #9fb7d5; font: 600 .58rem ui-monospace, monospace; letter-spacing: .05em; cursor: pointer; }
.pcs-prim-projections button[aria-pressed=true] { color: #fff; border-color: #22d3ee; background: rgba(34,211,238,.16); }
.pcs-prim-reset { position: absolute; left: 8px; bottom: 8px; z-index: 1; padding: 4px 10px; border: 1px solid rgba(34,211,238,.42); border-radius: 6px; background: rgba(8,24,39,.9); color: #fff; font: 600 .62rem ui-monospace, monospace; letter-spacing: .08em; cursor: pointer; }
.pcs-prim-cards { flex: 0 1 auto; max-height: 30%; overflow: auto; display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 6px; list-style: none; margin: 0; padding: 0; }
.pcs-prim-side { height: auto; padding: 8px 12px 16px; }
.pcs-prim-side .pcs-prim-cards { max-height: none; overflow: visible; grid-template-columns: 1fr; }
.pcs-prim-card { display: grid; grid-template-columns: 84px 1fr; gap: 8px; padding: 6px; border: 1px solid rgba(31,77,120,.78); border-radius: 8px; background: rgba(5,25,38,.7); }
.pcs-prim-card[data-drawn=true] { cursor: pointer; }
.pcs-prim-card[data-drawn=true]:hover { border-color: rgba(34,211,238,.6); }
.pcs-prim-card[aria-current=true] { border-color: #22d3ee; background: rgba(34,211,238,.10); }
.pcs-prim-card[data-status=UNBOUND] { grid-template-columns: 1fr; border-color: rgba(245,158,11,.45); }
.pcs-prim-card canvas { width: 84px; height: 68px; border-radius: 6px; background: #030712; }
.pcs-prim-card h4 { margin: 0; font: 700 .62rem/1.4 ui-monospace, monospace; letter-spacing: .1em; color: #22d3ee; }
.pcs-prim-card[data-status=UNBOUND] h4 { color: #f59e0b; }
.pcs-prim-card p { margin: 2px 0 0; font-size: .68rem; color: #cfe8ff; overflow-wrap: anywhere; }
.pcs-prim-card q { display: block; margin-top: 3px; font-size: .64rem; color: #9fb7d5; quotes: "“" "”"; overflow-wrap: anywhere; }
/* The two axes. A label column wide enough for REPRESENTATION INTEGRITY
   unwrapped, because a label that breaks mid-word reads as two labels; the
   value wraps instead, since it is a sentence. */
.pcs-prim-axes { display: grid; grid-template-columns: minmax(0, 11ch) 1fr; gap: 1px 8px; margin: 5px 0 0; padding-top: 4px; border-top: 1px solid rgba(31,77,120,.5); }
.pcs-prim-axes dt { margin: 0; font: 700 .55rem/1.5 ui-monospace, monospace; letter-spacing: .06em; color: #7f9db8; overflow-wrap: anywhere; }
.pcs-prim-axes dd { margin: 0; font-size: .6rem; line-height: 1.5; color: #cfe8ff; overflow-wrap: anywhere; }
/* The source's object standing is the reassuring one and the two that are not
   must not read the same. Shape as well as colour, for grey-scale. */
.pcs-prim-axes dd[data-value=STANDS] { color: #9fe8c8; }
.pcs-prim-axes dd[data-value=NOT_ESTABLISHED],
.pcs-prim-axes dd[data-value=AS_STATED_CANNOT_EXIST] { color: #fbbf24; font-style: italic; }
.pcs-prim-axes dd[data-value=NOT_ASSESSED] { color: #9fb7d5; font-style: italic; }
.pcs-prim-axes dd[data-value=FAIL] { color: #fca5a5; font-weight: 700; }
.pcs-prim-axes dd[data-value=NOT_APPLICABLE] { color: #9fb7d5; }
/* The specimen link and the sentence that keeps it honest. The note is not
   optional chrome: without it the link reads as "see your object drawn". */
.pcs-prim-specimen { display: inline-block; margin-top: 6px; padding: 3px 8px; border: 1px solid rgba(34,211,238,.45); border-radius: 999px; font: 700 .58rem/1.5 ui-monospace, monospace; letter-spacing: .06em; color: #22d3ee; text-decoration: none; }
.pcs-prim-specimen:hover, .pcs-prim-specimen:focus { background: rgba(34,211,238,.12); border-color: #22d3ee; }
.pcs-prim-specimen-note { display: block; margin-top: 3px; font-size: .55rem; line-height: 1.5; color: #7f9db8; overflow-wrap: anywhere; }
`;

function ensureStyle(doc) {
  const existing = doc.getElementById(STYLE_ID);
  if (existing) { existing.textContent = CSS; return; }
  const el = doc.createElement("style");
  el.id = STYLE_ID;
  el.textContent = CSS;
  doc.head.append(el);
}

const HOME = () => makeCamera({ theta: 0.6, phi: 0.35, radius: 4 });

/**
 * Mount the source primitives into `host`. Returns a handle with orbitBy,
 * zoomBy, resetView and select, so a host's own camera controls can drive it.
 *
 * View ALL shows every PLACED figure where the source puts it. Selecting one
 * figure — from the tabs or its card — shows it alone, large, in its own
 * frame; that is also the only way a LOCAL FRAME figure reaches the stage.
 */
/**
 * The same reading the cards show, as plain data a report can print.
 *
 * The page renders this into DOM and the PDF renders it into paper; both read
 * one function, so a card and a signed report can never disagree about what
 * the source was found to say.
 */
export function primitiveReport(binding, options = {}) {
  const figures = binding?.figures || [];
  const headline = sourcePrimitiveHeadline(binding);
  return Object.freeze({
    counts: headline.counts,
    share: headline.share,
    conservation: headline.conservation,
    figures: Object.freeze(figures.map((f, i) => Object.freeze({
      title: f.status === "UNBOUND"
        ? `#${i + 1} ${f.primitive} · NOT BUILDABLE · ${f.reason}`
        : `#${i + 1} ${f.primitive} · ${stateLabel(f)}`,
      detail: f.status === "UNBOUND"
        ? `${ATTRIBUTION_TEXT[f.attribution] || f.attribution} · ${f.detail ? `${f.detail} · ` : ""}${f.mentions > 1 ? `${f.mentions} mentions` : "1 mention"}`
        : describeParameters(f),
      excerpt: f.evidence?.excerpt || null,
      image: f.status !== "UNBOUND" ? thumbnail(f, options, companionsOf(figures, f)) : null,
    }))),
  });
}


// Shared by the stage and the printed report: which other states this one is
// drawn on top of. One function, so a badge on screen and a badge on paper
// cannot come from two different readings.
export function companionsOf(figures, figure) {
  const ids = figure?.projectionCollision?.sharesWith || [];
  if (!ids.length) return [];
  return figures.filter((x) => x.primitive === "POINT_STATE_4D" && x.object && ids.includes(x.object.stateId)).map((x) => x.object);
}

/**
 * One figure, drawn alone, as a data URL a printed report can carry.
 *
 * A report that describes a shape in words and shows nothing is the same
 * failure as a card whose canvas stayed empty: the description was never the
 * proof that anything could be drawn. The picture travels with the sentence.
 */
function thumbnail(figure, options, companions) {
  const make = options && options.createCanvas;
  if (!make || !figure.object) return null;
  try {
    const size = (options && options.size) || 520;
    const canvas = make(size, size);
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, size, size);
    const object = isSelfFitting(figure) ? figure.object : fitted(figure.object, figure.object.center, fitTransform([figure.object], 0.9).k);
    drawPrimitive(ctx, object, makeCamera({ theta: 0.6, phi: 0.35, radius: 4 }), { cx: size / 2, cy: size / 2, scale: size * 0.34 }, { print: true, collidesWith: companions || [] });
    return canvas.toDataURL("image/png");
  } catch {
    // A picture that cannot be drawn is left out. It is never replaced by one
    // of something else, and never by a caption claiming a drawing exists.
    return null;
  }
}

export function createPrimitiveScene(host, binding, { cardsHost = null } = {}) {
  const doc = host.ownerDocument;
  ensureStyle(doc);
  const figures = binding?.figures || [];
  const placed = figures.filter((f) => f.status === "BOUND" && isMergeable(f));
  const drawable = figures.filter((f) => f.status !== "UNBOUND");
  const refused = figures.filter((f) => f.status === "UNBOUND");
  const number = (f) => figures.indexOf(f) + 1;
  // The states this figure lands on top of, resolved from the binder's own
  // collision record so the picture and the card cannot disagree about which
  // states share a position.
  const collidesWith = (f) => companionsOf(figures, f);

  const fit = fitTransform(placed.map((f) => f.object));
  const sceneObjects = placed.map((f) => ({ figure: f, object: fitted(f.object, fit.offset, fit.k) }));
  // Each figure alone, centred and scaled to sit well inside the frame.
  const own = new Map(drawable.map((f) => [f.id, isSelfFitting(f) ? f.object : fitted(f.object, f.object.center, fitTransform([f.object], 0.9).k)]));

  let cam = HOME();
  let zoom = 1;
  // Which declared projection the 4D stage draws. A choice of view, and the
  // card says whose choice it is; changing it must never change a state.
  let drawnProjection = "P123";
  // The aid and the colour channel are both off until a reader asks: the exact
  // representation is what the page owes them, and these are what it offers.
  let intuitionOn = false;
  // The long reading starts folded: the picture is what the stage is for.
  let hudExpanded = false;
  let encodeHiddenOn = false;
  // ALL when anything is placed; otherwise the first drawable figure.
  let selected = placed.length ? null : drawable[0]?.id ?? null;

  const root = doc.createElement("section");
  root.className = "pcs-prim";
  root.setAttribute("aria-label", "Primitives stated in the source");
  const head = doc.createElement("div");
  head.className = "pcs-prim-head";
  const headline = sourcePrimitiveHeadline(binding);
  const asSpan = (line, lead) => `${lead}<span>${escapeHtml(line.slice(lead.length))}</span>`;
  head.innerHTML = asSpan(headline.counts, "SOURCE PRIMITIVES ")
    + (headline.share ? `<br>${asSpan(headline.share, "OF THOSE ")}` : "")
    + (headline.conservation ? `<br>${asSpan(headline.conservation, "ATTRIBUTION NOT CONSERVED ")}` : "");
  root.append(head);

  const canvases = [];
  let hud = null, tabs = null, stageCanvas = null, stageEl = null;
  let projectionSync = () => {};

  if (drawable.length) {
    tabs = doc.createElement("div");
    tabs.className = "pcs-prim-tabs";
    tabs.setAttribute("role", "group");
    tabs.setAttribute("aria-label", "Show all placed figures or one figure");
    const entries = [...(placed.length ? [[null, `ALL · ${placed.length} PLACED`]] : []), ...drawable.map((f) => [f.id, `#${number(f)} ${f.primitive}`])];
    for (const [id, label] of entries) {
      const b = doc.createElement("button");
      b.type = "button"; b.textContent = label; b.dataset.figure = id ?? "ALL";
      b.addEventListener("click", () => select(id));
      tabs.append(b);
    }
    root.append(tabs);

    const stage = doc.createElement("div");
    stage.className = "pcs-prim-stage";
    stageCanvas = doc.createElement("canvas");
    stageCanvas.setAttribute("aria-label", "Source primitives in 3D. Drag to orbit.");
    hud = doc.createElement("div");
    hud.className = "pcs-prim-hud";
    // Delegated, because the caption's markup is rebuilt on every draw.
    hud.addEventListener("click", (e) => {
      const b = e.target.closest?.("[data-hud-toggle]");
      if (!b) return;
      hudExpanded = !hudExpanded;
      redraw();
    });
    const reset = doc.createElement("button");
    reset.type = "button"; reset.className = "pcs-prim-reset"; reset.textContent = "RESET VIEW";
    reset.addEventListener("click", () => resetView());
    // One button per declared projection, shown only while a 4D state is the
    // selected figure. It changes the view and nothing else: the buttons are
    // labelled with what each shows and hides, so pressing one is a question
    // about the picture rather than about the state.
    const projections = doc.createElement("div");
    projections.className = "pcs-prim-projections";
    projections.setAttribute("role", "group");
    projections.setAttribute("aria-label", "Declared 4D to 3D projection");
    for (const d of DECLARED_PROJECTIONS) {
      const b = doc.createElement("button");
      b.type = "button";
      b.textContent = `${d.name} · q${d.shows.join(" q")}`;
      b.title = `${d.matrix} — shows q${d.shows.join(", q")}, hides q${d.hides}. The source state is unchanged.`;
      b.dataset.projection = d.name;
      b.addEventListener("click", () => { drawnProjection = d.name; syncProjections(); redraw(); });
      projections.append(b);
    }
    // Two switches, beside the projection buttons and under the same rule: they
    // belong to a four-coordinate state and appear with one. Each says plainly
    // what it turns on, and both start off.
    for (const [key, text, title] of [
      ["intuition", "4D AID", "A tesseract and a cue along the coordinate this projection does not draw. An aid to imagining the state — not the source's geometry, and not a fourth spatial axis."],
      ["encode", encodeButtonLabel("P123"), "Colour the point by the hidden coordinate's value. A display channel, never a claim about what that coordinate means."],
    ]) {
      const b = doc.createElement("button");
      b.type = "button";
      b.textContent = text;
      b.title = title;
      b.dataset.toggle = key;
      b.setAttribute("aria-pressed", "false");
      b.addEventListener("click", () => {
        if (key === "intuition") intuitionOn = !intuitionOn; else encodeHiddenOn = !encodeHiddenOn;
        syncProjections();
        redraw();
      });
      projections.append(b);
    }
    const syncProjections = () => {
      const f = selected ? figures.find((x) => x.id === selected) : null;
      projections.hidden = !projectionControlVisible(f);
      for (const b of projections.children) {
        if (b.dataset.projection) b.setAttribute("aria-pressed", String(b.dataset.projection === drawnProjection));
        if (b.dataset.toggle) b.setAttribute("aria-pressed", String(b.dataset.toggle === "intuition" ? intuitionOn : encodeHiddenOn));
        // The switch is named after the coordinate it would colour, which
        // changes with the projection.
        if (b.dataset.toggle === "encode") b.textContent = encodeButtonLabel(drawnProjection);
      }
    };
    projectionSync = syncProjections;
    stage.append(stageCanvas, hud, reset, projections);
    stageEl = stage;
    canvases.push({ canvas: stageCanvas, draw: (ctx, W, H) => drawStage(ctx, W, H) });

    let drag = null;
    stageCanvas.addEventListener("pointerdown", (e) => { drag = { x: e.clientX, y: e.clientY }; stageCanvas.setPointerCapture?.(e.pointerId); });
    stageCanvas.addEventListener("pointermove", (e) => {
      if (!drag) return;
      cam = orbitCamera(cam, (e.clientX - drag.x) * 0.008, (e.clientY - drag.y) * 0.008);
      drag = { x: e.clientX, y: e.clientY }; redraw();
    });
    stageCanvas.addEventListener("pointerup", () => { drag = null; });
    stageCanvas.addEventListener("wheel", (e) => { e.preventDefault(); zoomBy(e.deltaY > 0 ? 1 / 1.1 : 1.1); }, { passive: false });
  }

  const list = doc.createElement("ul");
  list.className = "pcs-prim-cards";
  const cards = new Map();
  figures.forEach((f) => {
    const li = doc.createElement("li");
    li.className = "pcs-prim-card";
    li.dataset.status = f.status;
    li.dataset.primitive = f.primitive;
    li.dataset.drawn = String(f.status !== "UNBOUND");
    const body = doc.createElement("div");
    const h = doc.createElement("h4");
    h.textContent = f.status === "UNBOUND"
      ? `#${number(f)} ${f.primitive} · NOT BUILDABLE · ${f.reason}`
      : `#${number(f)} ${f.primitive} · ${stateLabel(f)}`;
    const p = doc.createElement("p");
    p.textContent = f.status === "UNBOUND"
      ? `${ATTRIBUTION_TEXT[f.attribution] || f.attribution} · ${f.detail ? `${f.detail} · ` : ""}${f.mentions > 1 ? `${f.mentions} mentions` : "1 mention"}`
      : describeParameters(f);
    const q = doc.createElement("q"); q.textContent = f.evidence.excerpt;

    // The two axes, as their own rows. The attribution line above already
    // carries the first axis in the words a reader meets, and it stays where
    // it is; what was missing is whether the source's object is still
    // standing, and whether PCS's own picture is honest. Both come from
    // figureVerdict, which takes them from judgements already made — and
    // leaves a row out rather than drawing it empty, so a card can never show
    // a judgement nobody made.
    const verdict = figureVerdict(f, { integrity: own.get(f.id)?.integrity ?? null });
    const axes = doc.createElement("dl");
    axes.className = "pcs-prim-axes";
    for (const row of verdict.rows) {
      // ATTRIBUTION and REASON are already in the paragraph above; repeating
      // them would read as two separate findings about one refusal.
      if (row.label === "ATTRIBUTION" || row.label === "REASON" || row.label === "BUILDABILITY") continue;
      const dt = doc.createElement("dt"); dt.textContent = row.label;
      const dd = doc.createElement("dd"); dd.textContent = row.text;
      dd.dataset.value = row.value;
      axes.append(dt, dd);
    }
    body.append(h, p, q);
    if (axes.children.length > 0) body.append(axes);

    // The line to the dictionary's own inspector. Twenty of them have been
    // deployed for months with nothing linking to them, so a reader could not
    // reach the tool the dictionary already had.
    //
    // It opens the specimen, not this paper's object — Phase A carries no
    // source values at all — and the note says so, in words, next to the
    // link. A reader who clicks must not come away thinking the shape on the
    // next screen was drawn from their paper.
    const spec = specimenLink(f);
    if (spec.available) {
      const open = doc.createElement("a");
      open.className = "pcs-prim-specimen";
      // setAttribute rather than the properties: the attribute is what a
      // test, a crawler and the accessibility tree all read, and a link only
      // a browser can see is a link nobody can check.
      open.setAttribute("href", spec.href);
      open.setAttribute("target", "_blank");
      open.setAttribute("rel", "noopener");
      open.textContent = spec.label;
      open.dataset.mode = spec.mode;
      const note = doc.createElement("small");
      note.className = "pcs-prim-specimen-note";
      note.textContent = spec.note;
      body.append(open, note);
    }
    li.dataset.sourceObject = verdict.sourceObject;
    li.dataset.integrity = verdict.representationIntegrity;
    if (f.status !== "UNBOUND") {
      const c = doc.createElement("canvas");
      c.setAttribute("aria-hidden", "true");
      li.append(c);
      canvases.push({ canvas: c, draw: (ctx, W, H) => drawPrimitive(ctx, own.get(f.id), cam, { cx: W / 2, cy: H / 2, scale: Math.min(W, H) * 0.36 }, { collidesWith: collidesWith(f) }) });
      li.tabIndex = 0;
      li.setAttribute("role", "button");
      li.setAttribute("aria-label", `Show #${number(f)} ${f.primitive} alone`);
      li.addEventListener("click", () => select(f.id));
      li.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); select(f.id); } });
    }
    li.append(body);
    list.append(li);
    cards.set(f.id, li);
  });
  // Cards above, stage last: the stage takes the remaining height and its
  // lower right is where a host's camera pad sits.
  // The cards go to `cardsHost` when one is given, so the stage keeps the
  // whole height of its column; otherwise below the tabs, above the stage.
  let cardsRoot = null;
  if (cardsHost && stageEl) {
    cardsRoot = doc.createElement("section");
    cardsRoot.className = "pcs-prim pcs-prim-side";
    cardsRoot.setAttribute("aria-label", "Figures stated in the source");
    const title = doc.createElement("div");
    title.className = "pcs-prim-head";
    title.textContent = "FIGURES IN THE SOURCE";
    cardsRoot.append(title, list);
    cardsHost.append(cardsRoot);
  } else root.append(list);
  if (stageEl) root.append(stageEl);
  host.append(root);

  function line(ctx, a, b, color, width = 1, dash = []) {
    ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = width; ctx.setLineDash(dash);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); ctx.restore();
  }

  /** Grid and axes through `origin` (in stage coordinates). */
  function drawFrame(ctx, at, origin) {
    const shift = (p) => at([p[0] + origin[0], p[1] + origin[1], p[2] + origin[2]]);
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
  }

  function drawStage(ctx, W, H) {
    let view = { cx: W / 2, cy: H / 2, scale: Math.min(W, H) * 0.26 * zoom };
    let at = (p) => project(p, cam, view.cx, view.cy, view.scale);
    const figure = selected ? figures.find((f) => f.id === selected) : null;
    if (figure) {
      const declared = figure.primitive === "POINT_STATE_4D"
        ? (DECLARED_PROJECTIONS.find((x) => x.name === drawnProjection) ?? DECLARED_PROJECTIONS[0])
        : null;
      const parts = captionParts({ ...figure, number: number(figure) }, describeParameters, stateLabel, declared);
      // The reading is folded away by default. It is the longest text on the
      // page, it was taking the picture's room, and a reader who wants it opens
      // it — it is never cut short, only put away.
      hud.innerHTML = [
        `<b>${escapeHtml(parts.head)}</b> <button type="button" data-hud-toggle aria-expanded="${hudExpanded}">${hudExpanded ? "\u25b4 HIDE READING" : "\u25be READING"}</button>`,
        hudExpanded ? `<i>${escapeHtml(parts.detail)}</i>` : "",
        parts.now ? `DRAWN UNDER <b>${escapeHtml(declared.name)}</b> ${escapeHtml(declared.matrix)} \u00b7 SHOWS q${declared.shows.join(" q")} \u00b7 HIDES q${declared.hides} \u00b7 THE SOURCE STATE IS UNCHANGED` : "",
        escapeHtml(parts.frame),
      ].filter(Boolean).join("<br>");
      const ratio = H / Math.max(1, stageCanvas.clientHeight || H);
      // Never more than three fifths of the frame: a caption long enough to
      // take the rest of it has a scrollbar instead of the picture's room.
      // offsetHeight is the capped box now, so the band below it is really free.
      const safeTop = Math.min(H * 0.62, (hud.offsetHeight + 12) * ratio);
      const band = Math.max(60, H - safeTop - 8);
      view = { cx: W / 2, cy: safeTop + band / 2, scale: Math.min(W, band) * 0.26 * zoom };
      at = (p) => project(p, cam, view.cx, view.cy, view.scale);
      if (!drawsOwnFrame(figure)) drawFrame(ctx, at, [0, 0, 0]);
      drawPrimitive(ctx, own.get(figure.id), cam, view, { labels: true, projection: drawnProjection, collidesWith: collidesWith(figure), intuition: intuitionOn, encodeHidden: encodeHiddenOn, safeTop, frameHeight: safeTop + band, frameWidth: W });
      return;
    }
    drawFrame(ctx, at, fit.offset.map((x) => -x * fit.k));
    for (const { figure: f, object } of sceneObjects) {
      const c = drawPrimitive(ctx, object, cam, view, { arrowScale: fit.k });
      if (c) { ctx.fillStyle = "#cfe8ff"; ctx.font = "600 11px ui-monospace, monospace"; ctx.fillText(`#${number(f)}`, c.x + 6, c.y - 6); }
    }
    hud.innerHTML = `<b>SOURCE SCENE · 3D</b><br>${sceneObjects.length} PLACED BY THE SOURCE · AXES AT THE SOURCE ORIGIN · FITTED ×${fmt(fit.k)}${drawable.length > placed.length ? `<br>${drawable.length - placed.length} WITHOUT A STATED CENTRE: SELECT TO VIEW ALONE` : ""}`;
  }

  function reflectSelection() {
    tabs?.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String((b.dataset.figure === "ALL" ? null : b.dataset.figure) === selected)));
    for (const [id, li] of cards) li.setAttribute("aria-current", String(id === selected));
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

  function select(id) {
    if (id !== null && !own.has(id)) return;
    if (id === null && !placed.length) return;
    selected = id;
    reflectSelection();
    projectionSync();
    redraw();
  }
  function orbitBy(dTheta, dPhi) { cam = orbitCamera(cam, dTheta, dPhi); redraw(); }
  // Zoom scales the drawing. The shared camera's distance barely changes the
  // picture (VIEWER.ZOOM_RANGE), so this does not route through it.
  function zoomBy(factor) { zoom = Math.min(8, Math.max(0.25, zoom * factor)); redraw(); }
  function resetView() { cam = HOME(); zoom = 1; redraw(); }

  const RO = doc.defaultView?.ResizeObserver;
  const observer = RO ? new RO(() => redraw()) : null;
  observer?.observe(root);
  if (cardsRoot) observer?.observe(cardsRoot);
  reflectSelection();
  // The projection buttons belong to a 4D state and to nothing else, so they
  // are synchronised at the start as well as on every selection. Without this
  // they were visible before anything had been selected — offering a choice
  // about a figure that was not on screen.
  projectionSync();
  redraw();

  return Object.freeze({
    root,
    redraw,
    select,
    orbitBy,
    zoomBy,
    resetView,
    get selected() { return selected; },
    get camera() { return cam; },
    get zoom() { return zoom; },
    get hasStage() { return drawable.length > 0; },
    destroy() { observer?.disconnect(); root.remove(); cardsRoot?.remove(); },
  });
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}
