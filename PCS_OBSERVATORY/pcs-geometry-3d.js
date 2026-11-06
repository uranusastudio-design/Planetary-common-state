/**
 * pcs-geometry-3d.js — the 3D vocabulary, draft v0.1.
 *
 * Not the 2D vocabulary with a z added. It is declared from the bottom again,
 * and every term says how it relates to 2D: which 2D term it lifts from, or
 * that it is new in three dimensions. Identifiers carry a `3D.` prefix so a 3D
 * term can never be pooled with a 2D one of the same spelling — ROTATE in 2D
 * and 3D.ROTATE are different claims, since one has an axis and the other has
 * a choice of axis.
 *
 * It is a draft on purpose. The author has said a whole family is still to
 * come — sphere, great circle, geodesic, surface normal, curvature, hole,
 * torus, connected volume — so `freezeBlockers` lists what has to be settled
 * before a freeze, and `status` stays DRAFT until that list is empty and the
 * author says so.
 *
 * The analysis here is the author's own rule applied mechanically: a term that
 * is a combination of other terms is not a new piece of geometry. Where the
 * author's own description of a term is a combination ("rotation plus advance
 * forms a helix"), that is recorded, and the term is reported as a candidate
 * for removal rather than removed.
 */

export const STATUS = Object.freeze({ FROZEN: "FROZEN", DRAFT: "DRAFT", NOT_STARTED: "NOT_STARTED" });

/**
 * The order dimensions are built in, and where each one stands. A stage may
 * not start before the one before it is frozen, and nothing past the 4D
 * source-to-projection stage is in scope.
 */
export const DIMENSION_LADDER = Object.freeze([
  Object.freeze({ stage: "2D", axes: ["x", "y"], status: STATUS.FROZEN, version: "1.0" }),
  Object.freeze({ stage: "3D", axes: ["x", "y", "z"], status: STATUS.DRAFT, version: "0.1",
    axis_semantics: Object.freeze({ z: "vertical" }) }),
  Object.freeze({ stage: "3D+t", axes: ["x", "y", "z", "t"], status: STATUS.NOT_STARTED,
    note: "the viewer's D4 is time; a moving 3D figure, not a fourth spatial axis" }),
  Object.freeze({ stage: "4D_SOURCE_TO_3D_PROJECTION", axes: ["x", "y", "z", "t"], status: STATUS.NOT_STARTED,
    note: "a four-dimensional source shown through a three-dimensional projection" }),
]);

/** Explicitly outside the ladder. Recorded so that it is refused, not merely absent. */
export const OUT_OF_SCOPE = Object.freeze(["D5"]);

export const KIND = Object.freeze({
  /** A thing that can be drawn. */
  OBJECT: "OBJECT",
  /** A property or relation of things, not a thing. Drawing it needs something to attach it to. */
  PROPERTY: "PROPERTY",
});

const el = (id, zh, meaning, kind, lifts, extra = {}) => Object.freeze({
  id: `3D.${id}`, zh, meaning, kind, lifts_from_2d: Object.freeze(lifts), ...extra,
});

/** Twelve elements, in the author's v0.1 order. */
export const ELEMENTS_3D = Object.freeze([
  el("POINT", "點", "a position (x, y, z)", KIND.OBJECT, ["POINT"]),
  el("SPATIAL_LINE", "空間線", "a line in space", KIND.OBJECT, ["LINE"]),
  el("PLANE", "平面", "a flat surface embedded in space", KIND.OBJECT, [],
    { note: "new in 3D: the whole of 2D is a single plane, so 2D has no plane to lift" }),
  el("SURFACE", "曲面", "a curved surface", KIND.OBJECT, ["BOUNDARY"]),
  el("VOLUME", "體積", "a 3D region with an interior", KIND.OBJECT, ["REGION"]),
  el("SHELL", "殼層", "a closed surface enclosing a volume", KIND.OBJECT, ["BOUNDARY"],
    { distinct_from: "3D.BOUNDARY: a shell is closed; a boundary between two volumes need not be" }),
  el("DEPTH", "深度", "front and back, or distance below a reference", KIND.PROPERTY, [], {
    ambiguity: "the author gives two senses: front/back relative to the viewer, which moves with the viewer, and depth below a fixed reference such as sea level, which does not",
  }),
  el("ORIENTATION", "姿態", "which way a body faces in space", KIND.PROPERTY, ["DIRECTION"],
    { note: "generalises 2D DIRECTION: one angle in the plane becomes three in space" }),
  el("VECTOR", "三維向量", "a quantity with magnitude and direction (u, v, w)", KIND.OBJECT, ["VECTOR"]),
  el("TRAJECTORY", "空間軌跡", "a position changing continuously through space", KIND.OBJECT, ["TRAJECTORY"]),
  el("BOUNDARY", "空間邊界", "the interface between two volumes or states", KIND.OBJECT, ["BOUNDARY"]),
  el("FIELD", "三維場", "a quantity defined at every point in space", KIND.OBJECT, ["FIELD"]),
]);

const op = (id, zh, meaning, lifts, extra = {}) => Object.freeze({
  id: `3D.${id}`, zh, meaning, lifts_from_2d: Object.freeze(lifts), ...extra,
});

/** Twenty-four operators, in the author's v0.1 order. */
export const OPERATORS_3D = Object.freeze([
  op("TRANSLATE", "平移", "move along x, y or z", ["TRANSLATE"]),
  op("ROTATE", "旋轉", "turn about any axis", ["ROTATE"]),
  op("PITCH", "俯仰", "turn nose up or down", ["ROTATE"],
    { specialises: "3D.ROTATE", requires_frame: "BODY" }),
  op("YAW", "偏航", "turn nose left or right", ["ROTATE"],
    { specialises: "3D.ROTATE", requires_frame: "BODY" }),
  op("ROLL", "滾轉", "turn about the body's own long axis", ["ROTATE"],
    { specialises: "3D.ROTATE", requires_frame: "BODY" }),
  op("RISE_SINK", "上升／下沉", "move up or down", ["TRANSLATE"], {
    specialises: "3D.TRANSLATE", requires_frame: "VERTICAL_AXIS",
    two_in_one: "rising and sinking are opposite motions held in one slot",
  }),
  op("EXPAND", "膨脹", "grow in all three dimensions", ["SCALE"]),
  op("CONTRACT", "收縮", "shrink in all three dimensions", ["SCALE"]),
  op("TWIST", "扭轉", "rotation that varies along an axis", ["DISTORTION"]),
  op("BEND", "彎曲", "a line or body curving", ["CURVATURE"]),
  op("TORSION", "撓轉", "twisting along a space curve", ["DISTORTION"],
    { near_duplicate_of: "3D.TWIST" }),
  op("SHEAR", "剪切", "layers at different positions moving at different rates", ["SHEAR"]),
  op("CONVERGE", "匯聚", "paths approaching a common place in space", ["CONVERGE"]),
  op("DIVERGE", "發散", "paths leaving a common place in space", ["DIVERGE"]),
  op("VORTEX", "渦旋", "three-dimensional swirling with vertical structure", [], {
    // The author's own decomposition of a typhoon in three dimensions is
    // convergence, rotation and vertical motion — which is this, spelled out.
    composite_of: Object.freeze(["3D.CONVERGE", "3D.ROTATE", "3D.RISE_SINK"]),
  }),
  op("ENCLOSE", "包覆", "a surface closing around a volume", ["ENCLOSE"]),
  op("PENETRATE", "穿入", "a path entering a volume", ["PENETRATE"]),
  op("INTERSECT", "相交", "surfaces, lines or volumes meeting", ["INTERSECT"]),
  op("DEFORM", "形變", "a surface or volume changing shape", ["DISTORTION", "STRETCH", "COMPRESS"]),
  op("FRACTURE", "破裂", "a volume coming apart along a surface", ["FRACTURE"]),
  op("MERGE", "合併", "two bodies becoming one", ["MERGE"]),
  op("SPLIT", "分離", "one body becoming more than one", ["SPLIT"]),
  op("ORBIT", "環繞", "moving around another body", ["TRANSLATE", "PERIODIC"], {
    // In 2D an orbit was TRANSLATE with PERIODIC. The 3D list has no periodic
    // operator, so this cannot yet be written as a 3D composition.
    composite_of: Object.freeze(["3D.TRANSLATE", "3D.PERIODIC"]),
  }),
  op("HELICAL", "螺旋運動", "rotation with advance, tracing a helix", [], {
    // The author wrote it as "rotation plus advance forms a helix".
    composite_of: Object.freeze(["3D.ROTATE", "3D.TRANSLATE"]),
  }),
]);

const ELEMENT_IDS = new Set(ELEMENTS_3D.map((e) => e.id));
const OPERATOR_IDS = new Set(OPERATORS_3D.map((o) => o.id));

export const element3d = (id) => ELEMENTS_3D.find((e) => e.id === id) ?? null;
export const operator3d = (id) => OPERATORS_3D.find((o) => o.id === id) ?? null;

/**
 * The author's 3D compositions. Terms that are not declared are held, the same
 * way 梯度 was held in 2D.
 */
export const COMPOSITION_3D = Object.freeze({
  "rain-3d": Object.freeze({
    elements: ["3D.POINT", "3D.TRAJECTORY"],
    operators: ["3D.TRANSLATE", "3D.RISE_SINK"],
  }),
  "typhoon-3d": Object.freeze({
    elements: ["3D.FIELD", "3D.VOLUME", "3D.BOUNDARY"],
    operators: ["3D.CONVERGE", "3D.ROTATE", "3D.RISE_SINK"],
    note: "the pressure field is recorded as 3D.FIELD; the three operators are exactly 3D.VORTEX spelled out",
  }),
  "cloud-3d": Object.freeze({
    elements: ["3D.VOLUME", "3D.SURFACE", "3D.FIELD", "3D.BOUNDARY"],
    operators: [],
    note: "the density field is recorded as 3D.FIELD",
    unresolved_terms: Object.freeze([
      Object.freeze({ term: "Particle distribution", note: "many 3D points with a spread; 2D drew this as a composite, not an element" }),
      Object.freeze({ term: "Internal flow", note: "no 3D flow operator is declared; possibly 3D.FIELD with 3D.TRANSLATE" }),
    ]),
  }),
});

/** Operators the author described as combinations, and whether the combination can be written yet. */
export function compositeCandidates() {
  return Object.freeze(OPERATORS_3D.filter((o) => o.composite_of).map((o) => {
    const missing = o.composite_of.filter((part) => !OPERATOR_IDS.has(part));
    return Object.freeze({
      id: o.id,
      composite_of: o.composite_of,
      missing_parts: Object.freeze(missing),
      verdict: missing.length ? "COMPOSITE_BUT_PARTS_UNDECLARED" : "REMOVABLE_AS_COMPOSITE",
    });
  }));
}

/**
 * 2D terms and what they became in 3D. A 2D operator with nothing lifting it
 * is either dropped, deferred, or meant to carry over unchanged — and the
 * draft does not yet say which.
 */
export function liftReport(vocabulary2d) {
  const ops2d = [...vocabulary2d.core_operators, ...vocabulary2d.extended_operators];
  const liftsOf = (list, id) => list.filter((t) => t.lifts_from_2d.includes(id)).map((t) => t.id);
  const elements = Object.fromEntries(vocabulary2d.elements.map((id) => [id, liftsOf(ELEMENTS_3D, id)]));
  const operators = Object.fromEntries(ops2d.map((id) => [id, liftsOf(OPERATORS_3D, id)]));
  return Object.freeze({
    elements: Object.freeze(elements),
    operators: Object.freeze(operators),
    split_on_lift: Object.freeze([
      ...Object.entries(elements), ...Object.entries(operators),
    ].filter(([, targets]) => targets.length > 1).map(([id, targets]) => Object.freeze({ id, into: Object.freeze(targets) }))),
    unlifted_operators: Object.freeze(ops2d.filter((id) => operators[id].length === 0)),
    new_in_3d: Object.freeze([...ELEMENTS_3D, ...OPERATORS_3D].filter((t) => t.lifts_from_2d.length === 0).map((t) => t.id)),
  });
}

/** Terms in 3D compositions that are not declared 3D terms. */
export function undeclared3d() {
  const out = [];
  for (const [name, c] of Object.entries(COMPOSITION_3D)) {
    for (const e of c.elements) if (!ELEMENT_IDS.has(e)) out.push(Object.freeze({ name, layer: "element", term: e }));
    for (const o of c.operators) if (!OPERATOR_IDS.has(o)) out.push(Object.freeze({ name, layer: "operator", term: o }));
  }
  return Object.freeze(out);
}

/** Compositions whose operators are exactly a composite candidate's parts. */
export function compositionsSpellingOut() {
  const out = [];
  for (const candidate of compositeCandidates()) {
    for (const [name, c] of Object.entries(COMPOSITION_3D)) {
      const ops = new Set(c.operators);
      if (candidate.composite_of.every((p) => ops.has(p))) out.push(Object.freeze({ name, spells_out: candidate.id }));
    }
  }
  return Object.freeze(out);
}

/**
 * What must be settled before 3D can be frozen. Each blocker is a decision
 * for the author; none is resolved here.
 */
export function freezeBlockers(vocabulary2d) {
  const blockers = [];
  const push = (kind, subject, detail) => blockers.push(Object.freeze({ kind, subject, detail }));

  for (const c of compositeCandidates()) {
    push("COMPOSITE_OPERATOR", c.id,
      c.verdict === "REMOVABLE_AS_COMPOSITE"
        ? `expressible as ${c.composite_of.join(" + ")}; keep as a named shorthand or remove`
        : `described as ${c.composite_of.join(" + ")}, but ${c.missing_parts.join(", ")} is not declared`);
  }
  for (const o of OPERATORS_3D) {
    if (o.near_duplicate_of) push("NEAR_DUPLICATE", o.id, `close to ${o.near_duplicate_of}; decide what separates them`);
    if (o.two_in_one) push("TWO_IN_ONE_SLOT", o.id, o.two_in_one);
  }
  for (const e of ELEMENTS_3D) {
    if (e.ambiguity) push("AMBIGUOUS_ELEMENT", e.id, e.ambiguity);
  }
  const lift = liftReport(vocabulary2d);
  if (lift.unlifted_operators.length) {
    push("UNLIFTED_2D_OPERATORS", "2D→3D",
      `${lift.unlifted_operators.length} frozen 2D operators have no 3D counterpart: ${lift.unlifted_operators.join(", ")}`);
  }
  for (const [name, c] of Object.entries(COMPOSITION_3D)) {
    for (const t of c.unresolved_terms ?? []) push("UNRESOLVED_TERM", name, `${t.term}: ${t.note}`);
  }
  push("PENDING_FAMILY", "sphere / curvature / topology",
    "sphere, great circle, geodesic, surface normal, curvature, hole, torus and connected volume are announced and not yet declared");

  return Object.freeze(blockers);
}

/** Whether 3D may be frozen now. It may not while any blocker remains. */
export function canFreeze3d(vocabulary2d) {
  return freezeBlockers(vocabulary2d).length === 0;
}
