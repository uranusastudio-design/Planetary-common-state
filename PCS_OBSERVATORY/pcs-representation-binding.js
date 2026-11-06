/**
 * pcs-representation-binding.js — what connects a detected representation to a
 * drawable scene, and what does not.
 *
 * The figure pipeline speaks four vocabularies, and they were built
 * independently:
 *
 *   1. the analyser's representation terms   (research-workspace.js, 42 terms)
 *   2. the scene object names buildSketch understands (pcs-mathematical-sketch.js)
 *   3. the geometry kinds those produce      (pcs-geometry-primitives.js, 25)
 *   4. the drawing rules                     (pcs-geometry-svg.js)
 *
 * Nothing mapped 1 onto 2. That is the reason no paper has ever run the whole
 * way through, and it is not the reason that was assumed: renderer coverage is
 * not the binding constraint. The analyser detects `LINE_SEGMENT_FAMILY` and
 * the geometry can draw a `DIRECTION_FAMILY` — the same object, under two
 * names, with nothing between them.
 *
 * This file is that missing layer, and it is deliberately small. A binding is
 * a claim that a detected mathematical object may honestly be drawn a
 * particular way, which is the figure-affordance question, so the default is
 * UNBOUND with a stated reason rather than a plausible guess. Every term in
 * the analyser's vocabulary appears below; a term absent from this table fails
 * the totality test rather than silently reporting NOT_IMPLEMENTED.
 */

/** Why a detected representation has no scene to build. */
export const UNBOUND_REASON = Object.freeze({
  /** The scene vocabulary has no object for it. Nothing dishonest, just absent. */
  NO_SCENE_OBJECT: "NO_SCENE_OBJECT",
  /** A space, not a thing in a space. Drawing it requires choosing what to put in it. */
  AMBIENT_SPACE_NOT_AN_OBJECT: "AMBIENT_SPACE_NOT_AN_OBJECT",
  /** Drawable only with data the source was not asked for. */
  REQUIRES_NUMERIC_DATA: "REQUIRES_NUMERIC_DATA",
  /** Not a geometric object at all. */
  NOT_A_GEOMETRIC_OBJECT: "NOT_A_GEOMETRIC_OBJECT",
  /**
   * Drawable, but by a different renderer. The sketch pipeline has no scene
   * for it and the page draws it anyway, so reporting it as unimplemented
   * would be as wrong as reporting it as implemented here.
   */
  DRAWN_BY_ANOTHER_RENDERER: "DRAWN_BY_ANOTHER_RENDERER",
});

// Parameters travel with a binding because a scene's defaults were chosen for
// the phenomenon it was written for. The field streamlines default to seeding
// along the top edge, which suits a typhoon and sends a generic field off the
// plate as one smear — and VECTOR_FIELD is the representation a paper is most
// likely to rank first, so it is the one a reader sees before any other.
const bound = (objects, note, parameters = {}) => Object.freeze({
  bound: true, objects: Object.freeze(objects), note, parameters: Object.freeze({ ...parameters }),
});
const unbound = (reason, note) => Object.freeze({ bound: false, reason, note, objects: Object.freeze([]) });

/**
 * The binding table.
 *
 * Bound entries are the ones where a scene object already exists and means the
 * same thing as the detected term. They are few on purpose: the scene
 * vocabulary was written for the Kakeya and rain views, not for papers in
 * general, and pretending otherwise would put a rain figure under a theorem.
 */
export const BINDING = Object.freeze({
  // ── bound ────────────────────────────────────────────────────────────────
  LINE_SEGMENT: bound(["COORDINATE_SYSTEM", "UNIT_SEGMENT"],
    "a segment of stated length in a coordinate frame"),
  LINE_SEGMENT_FAMILY: bound(["COORDINATE_SYSTEM", "DIRECTION_FAMILY"],
    "segments sharing an origin, one per direction; the Kakeya construction's own object"),
  TRAJECTORY: bound(["TRAJECTORIES", "GROUND_BOUNDARY"],
    "paths over time against the boundary they terminate on"),
  VECTOR_FIELD: bound(["VECTOR_FIELD_STREAMLINES"],
    "streamlines integrated through the field; the field itself is not sampled on a grid",
    { streamline_count: 11, shear: true, seed_edge: "left", streamline_steps: 110, streamline_dt: 0.045 }),
  ORBIT: bound(["COORDINATE_SYSTEM", "CLOSED_ORBIT"],
    "a trajectory that closes on itself; the closure is asserted by the geometry and checked, "
    + "because drawing an open path as closed would claim recurrence the source may not support"),
  CURVE: bound(["COORDINATE_SYSTEM", "GENERAL_CURVE"],
    "shape only: a curve the source did not identify, drawn as a curve and nothing more"),
  CRITICAL_LINE: bound(["COMPLEX_PLANE", "CRITICAL_STRIP", "CRITICAL_LINE"],
    "the strip and the line within it, and no zero marked on either: where the zeros lie is "
    + "the open question, and a figure that marks them has answered it"),
  COMPLEX_PLANE: bound(["COMPLEX_PLANE"],
    "the two axes only; what lives in the plane is a separate detection"),
  ZERO_SET: bound(["COORDINATE_SYSTEM", "ZERO_SET"],
    "that a zero set exists, as marked points, with no curve or line claimed for them"),
  MANIFOLD: bound(["SURFACE_OUTLINE", "CONTRACTING_LOOP"],
    "a closed surface with a loop contracting on it: what simple connectedness looks like when "
    + "drawn. One contracting loop illustrates the property; it does not establish it"),

  // ── unbound: no scene object exists ──────────────────────────────────────
  POINT: unbound(UNBOUND_REASON.NO_SCENE_OBJECT, "the geometry has a point; no scene object emits one"),
  LINE: unbound(UNBOUND_REASON.NO_SCENE_OBJECT, "an unbounded line is not a scene object; UNIT_SEGMENT is bounded"),
  PLANE: unbound(UNBOUND_REASON.NO_SCENE_OBJECT),
  SET_GEOMETRY: unbound(UNBOUND_REASON.NO_SCENE_OBJECT),
  // The analyser emits SET; the capability table only ever had SET_GEOMETRY,
  // so `mathematicalRendererCapability("SET")` fell through its `|| "NOT_
  // IMPLEMENTED"` and reported a plausible answer to a term it did not know.
  // Both spellings are bound here so an unknown term stays distinguishable
  // from an unimplemented one.
  SET: unbound(UNBOUND_REASON.NO_SCENE_OBJECT, "a set with no structure has no drawing; what is drawn is always some structure on it"),
  SURFACE: unbound(UNBOUND_REASON.NO_SCENE_OBJECT),
  SPHERE: unbound(UNBOUND_REASON.NO_SCENE_OBJECT),
  BALL: unbound(UNBOUND_REASON.NO_SCENE_OBJECT),
  SCALAR_FIELD: unbound(UNBOUND_REASON.NO_SCENE_OBJECT),
  TENSOR_FIELD: unbound(UNBOUND_REASON.NO_SCENE_OBJECT),
  GRAPH: unbound(UNBOUND_REASON.DRAWN_BY_ANOTHER_RENDERER, "the research graph draws this; the sketch pipeline has no scene for it"),
  NETWORK: unbound(UNBOUND_REASON.DRAWN_BY_ANOTHER_RENDERER, "the research graph draws this; the sketch pipeline has no scene for it"),

  // ── unbound: a space rather than an object in one ────────────────────────
  REAL_LINE: unbound(UNBOUND_REASON.AMBIENT_SPACE_NOT_AN_OBJECT),
  REAL_PLANE: unbound(UNBOUND_REASON.AMBIENT_SPACE_NOT_AN_OBJECT),
  REAL_SPACE: unbound(UNBOUND_REASON.AMBIENT_SPACE_NOT_AN_OBJECT),
  EUCLIDEAN_SPACE: unbound(UNBOUND_REASON.AMBIENT_SPACE_NOT_AN_OBJECT),
  VECTOR_SPACE: unbound(UNBOUND_REASON.AMBIENT_SPACE_NOT_AN_OBJECT),
  HILBERT_SPACE: unbound(UNBOUND_REASON.AMBIENT_SPACE_NOT_AN_OBJECT,
    "infinite dimensional; any two-dimensional drawing of it is a decision the source did not make"),
  FUNCTION_SPACE: unbound(UNBOUND_REASON.AMBIENT_SPACE_NOT_AN_OBJECT),
  PHASE_SPACE: unbound(UNBOUND_REASON.AMBIENT_SPACE_NOT_AN_OBJECT,
    "a phase portrait needs the orbits drawn in it, and those are a separate detection"),
  STATE_SPACE: unbound(UNBOUND_REASON.AMBIENT_SPACE_NOT_AN_OBJECT),
  PARAMETER_SPACE: unbound(UNBOUND_REASON.AMBIENT_SPACE_NOT_AN_OBJECT),
  PROBABILITY_SPACE: unbound(UNBOUND_REASON.AMBIENT_SPACE_NOT_AN_OBJECT),
  CONFIGURATION_SPACE: unbound(UNBOUND_REASON.AMBIENT_SPACE_NOT_AN_OBJECT),
  MANIFOLD_SPACE: unbound(UNBOUND_REASON.AMBIENT_SPACE_NOT_AN_OBJECT),
  GRAPH_SPACE: unbound(UNBOUND_REASON.AMBIENT_SPACE_NOT_AN_OBJECT),
  ABSTRACT_DOMAIN: unbound(UNBOUND_REASON.AMBIENT_SPACE_NOT_AN_OBJECT),
  FIELD: unbound(UNBOUND_REASON.AMBIENT_SPACE_NOT_AN_OBJECT,
    "unqualified; which field is not decided by the detection"),

  // ── unbound: would need numbers the source was not read for ──────────────
  FUNCTION: unbound(UNBOUND_REASON.REQUIRES_NUMERIC_DATA,
    "a plot needs a domain and values; the detector reports that a function is present, not which"),
  DISTRIBUTION: unbound(UNBOUND_REASON.REQUIRES_NUMERIC_DATA),
  OPERATOR: unbound(UNBOUND_REASON.REQUIRES_NUMERIC_DATA,
    "drawable as its action on something; what it acts on is not detected"),

  // ── unbound: not geometry ────────────────────────────────────────────────
  TOPOLOGY: unbound(UNBOUND_REASON.NOT_A_GEOMETRIC_OBJECT,
    "a property of an object, not an object; it qualifies a drawing rather than being one"),
  UNKNOWN: unbound(UNBOUND_REASON.NOT_A_GEOMETRIC_OBJECT, "nothing was detected"),
});

/** The binding for a detected term, or null when the term is not in the table. */
export function bindingFor(representation) {
  const key = String(representation || "UNKNOWN").toUpperCase();
  return Object.prototype.hasOwnProperty.call(BINDING, key) ? BINDING[key] : null;
}

export const BOUND_REPRESENTATIONS = Object.freeze(
  Object.keys(BINDING).filter((k) => BINDING[k].bound).sort(),
);
