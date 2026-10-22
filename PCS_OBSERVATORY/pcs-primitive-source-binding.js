/**
 * pcs-primitive-source-binding.js — from what a source says to a primitive.
 *
 * The 3D primitives know no artifact. This is the step where an artifact's
 * own words place one: a sentence that names a shape and gives its
 * parameters becomes a sphere, an ellipsoid, a cuboid, a cylinder or a cone
 * built from exactly those numbers.
 *
 * The rule is the author's: the data decides what a primitive stands for,
 * and nothing is invented to make a figure appear.
 *
 *   BOUND              shape and every parameter stated, centre stated
 *   BOUND_LOCAL_FRAME  shape and every parameter stated, centre not stated:
 *                      drawn in the primitive's own frame, and said so
 *   UNBOUND            the shape is named but cannot be built, with the reason
 *
 * A shape named without numbers is the common case in papers ("the unit
 * sphere S²", "a cylindrical domain"), and it is reported, not drawn.
 */

import { sphere } from "./pcs-primitive-sphere.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { ellipsoid } from "./pcs-primitive-ellipsoid.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { cuboid } from "./pcs-primitive-cuboid.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { cylinder } from "./pcs-primitive-cylinder.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { cone } from "./pcs-primitive-cone.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { pointCloud } from "./pcs-primitive-point-cloud.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { polyline } from "./pcs-primitive-curve.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { freeVector, boundVector, abstractFrame, STANDARD_BASIS, VECTOR_STATUS } from "./pcs-primitive-vector.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { mesh } from "./pcs-primitive-mesh.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { parametricSurface } from "./pcs-primitive-surface.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { implicitSolid } from "./pcs-primitive-volume.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { analyticDomain, analyticField, FIELD_STATUS } from "./pcs-primitive-vector-field.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { streamline, INTEGRATOR, STREAMLINE_STATUS } from "./pcs-primitive-streamline.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { analyticScalarField, levelSet, extract, ISO_STATUS, ISO_COMPARISON, AMBIGUITY_POLICY } from "./pcs-primitive-isosurface.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { analyticTrajectory, timeCoordinate, TRAJECTORY_STATUS } from "./pcs-primitive-trajectory.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { implicitRegion, ambientSpace, INTERIOR_SIDE, BOUNDARY_MEMBERSHIP, REGION_STATUS } from "./pcs-primitive-boundary-region.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { coordinate, pointState4D, linearProjection, project as project4D, projectionCollision, SEMANTIC_ROLE, SPACE_CLASS, PROVENANCE as STATE_PROVENANCE, STATE_STATUS } from "./pcs-primitive-4d-point-state.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { component as vectorComponent, vector4D, declaredMetric, SIGNATURE, VECTOR_4D_STATUS } from "./pcs-primitive-4d-vector.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import {
  trajectorySample, trajectory4D, PROGRESSION, CONTINUITY,
  TRAJECTORY_4D_STATUS,
} from "./pcs-primitive-4d-trajectory.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import {
  fieldSample, field4D, DOMAIN_KIND, VALUE_TYPE, ASSIGNMENT_KIND,
  FIELD_4D_STATUS,
} from "./pcs-primitive-4d-field.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import {
  dimension as ndDimension, coordinateRecord, basis as ndBasis,
  chart as ndChart, DIMENSION_SOURCE, ND_STATUS,
} from "./pcs-primitive-nd-coordinates.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import {
  projection as ndProjection, representationIntegrity,
  PROJECTION_PROVENANCE, PROJECTION_METHOD, PROJECTION_STATUS,
} from "./pcs-primitive-nd-projection.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import {
  sliceCondition, slice as ndSlice, SLICE_PROVENANCE, SLICE_STATUS,
  CONDITION_KIND, AGGREGATION_METHOD,
} from "./pcs-primitive-slice.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import {
  animationParameter, frameOrder, playbackMapping, animation as ndAnimation,
  PARAMETER_ROLE, MAPPING_KIND, OWNER, LOOP_KIND, ANIMATION_STATUS,
} from "./pcs-primitive-animation.js?v=closure-walks-offgraph-v45-ff5c8e6c";

export const PRIMITIVE_BINDING_VERSION = "pcs-primitive-source-binding-v1";

export const BINDING_STATUS = Object.freeze({
  BOUND: "BOUND",
  BOUND_LOCAL_FRAME: "BOUND_LOCAL_FRAME",
  UNBOUND: "UNBOUND",
});

export const UNBOUND_REASON = Object.freeze({
  PARAMETERS_NOT_IN_SOURCE: "PARAMETERS_NOT_IN_SOURCE",
  INCOMPLETE_PARAMETERS: "INCOMPLETE_PARAMETERS",
  CONFLICTING_PARAMETERS: "CONFLICTING_PARAMETERS",
  INVALID_PARAMETERS: "INVALID_PARAMETERS",
  // The source names an object of another dimension: S³ is a 3-manifold in
  // ℝ⁴, not the 2-sphere in ℝ³ this dictionary draws. Refusing it as "no
  // radius given" would file a dimension error as a missing parameter.
  DIMENSION_MISMATCH: "DIMENSION_MISMATCH",
  // The source states a representation this dictionary does not carry — a
  // general graph z = f(x, y), say, against a fixed list of surface families.
  // Filing that as a missing parameter would blame the source for a limit
  // that is the dictionary's own, and would hide which limit it is.
  REPRESENTATION_NOT_IN_DICTIONARY: "REPRESENTATION_NOT_IN_DICTIONARY",
  // The source declares a count and fewer items were read out of it. Which
  // side lost them is not decidable here: the text may be short, or this
  // binder may have stopped early — as it did, for months, at every line
  // break. Until extraction can prove it consumed the whole statement, this
  // is not the source's fault and must not be reported as one.
  EXTRACTION_SHORT_OF_DECLARED: "EXTRACTION_SHORT_OF_DECLARED",
  // One object is defined by naming another — a streamline of U — and the
  // name does not resolve to anything this source bound. Guessing which
  // field was meant would invent the object's identity, not its numbers.
  UNRESOLVED_REFERENCE: "UNRESOLVED_REFERENCE",
});

/**
 * Whose finding a refusal is. Reading someone else's manuscript, the
 * difference is the whole value: "your paper contradicts itself" and "this
 * dictionary does not draw that" are not the same sentence, and a system that
 * says NOT BUILDABLE to both has said neither.
 *
 *   SOURCE_CONTRADICTION  the manuscript states an object that cannot exist
 *                         as stated — a defect to take back to the author
 *   SOURCE_INCOMPLETE     the manuscript names an object and gives some but
 *                         not all of what that object needs
 *   SOURCE_SILENT         the manuscript simply gives no numbers. Prose says
 *                         "a cylindrical domain" all the time; this is not a
 *                         defect and must never be reported as one
 *   DICTIONARY_LIMIT      the manuscript is fine. This dictionary does not
 *                         carry the object, and the work to do is ours
 *   UNATTRIBUTED          nobody can be blamed yet. The evidence read does
 *                         not match the evidence declared, and until this
 *                         binder can show it consumed the whole statement,
 *                         the loss is as likely ours as the source's
 *
 * The last one exists because of a real fault: a coordinate list wrapped
 * across two lines was truncated here, and the binder then reported the
 * source as claiming nine points and writing four. A system must prove it
 * did not drop evidence before it may hold a contradiction against a paper.
 */
export const ATTRIBUTION = Object.freeze({
  SOURCE_CONTRADICTION: "SOURCE_CONTRADICTION",
  SOURCE_INCOMPLETE: "SOURCE_INCOMPLETE",
  SOURCE_SILENT: "SOURCE_SILENT",
  DICTIONARY_LIMIT: "DICTIONARY_LIMIT",
  UNATTRIBUTED: "UNATTRIBUTED",
});

const ATTRIBUTION_OF = Object.freeze({
  [UNBOUND_REASON.CONFLICTING_PARAMETERS]: ATTRIBUTION.SOURCE_CONTRADICTION,
  [UNBOUND_REASON.INVALID_PARAMETERS]: ATTRIBUTION.SOURCE_CONTRADICTION,
  [UNBOUND_REASON.INCOMPLETE_PARAMETERS]: ATTRIBUTION.SOURCE_INCOMPLETE,
  [UNBOUND_REASON.PARAMETERS_NOT_IN_SOURCE]: ATTRIBUTION.SOURCE_SILENT,
  [UNBOUND_REASON.REPRESENTATION_NOT_IN_DICTIONARY]: ATTRIBUTION.DICTIONARY_LIMIT,
  [UNBOUND_REASON.DIMENSION_MISMATCH]: ATTRIBUTION.DICTIONARY_LIMIT,
  [UNBOUND_REASON.EXTRACTION_SHORT_OF_DECLARED]: ATTRIBUTION.UNATTRIBUTED,
  [UNBOUND_REASON.UNRESOLVED_REFERENCE]: ATTRIBUTION.SOURCE_INCOMPLETE,
});


/**
 * The attribution split, and the sum that must equal it.
 *
 * Computed in one place because it used to be computed in two: a merge
 * downstream rebuilt these counts and dropped the split entirely, so a number
 * that was live in the code never reached the page. A schema test passes such
 * a merge. Conservation does not, and it also catches the quieter version —
 * a split that survives but loses three of its five entries.
 *
 *   Σ_a N_a = N_classified
 *
 * `holds` is carried rather than thrown, because a binder that refuses to
 * return leaves the reader with nothing at all; the picture is expected to say
 * out loud when it does not hold.
 */
export function attributionSplit(figures) {
  const classified = figures.filter((f) => f.attribution != null).length;
  const byAttribution = Object.fromEntries(
    Object.values(ATTRIBUTION).map((a) => [a, figures.filter((f) => f.attribution === a).length]),
  );
  const sum = Object.values(byAttribution).reduce((t, n) => t + n, 0);
  return Object.freeze({
    byAttribution: Object.freeze(byAttribution),
    conservation: Object.freeze({ classified, sum, holds: sum === classified }),
  });
}

/** Whose finding this refusal is. Every reason has one; none is left blank. */
export function attributionOf(reason) {
  const a = ATTRIBUTION_OF[reason];
  if (!a) throw new RangeError(`no attribution declared for ${reason} — a refusal without one would read as the source's fault by default`);
  return a;
}

/**
 * Why a cone with every parameter is still drawn only in its own frame: the
 * source gave a point, but not which point of the cone it is. A cone has
 * three reference points — axis midpoint C, base centre B, vertex V — and
 * "centered at (…)" in someone else's paper could mean any of them.
 */
export const REFERENCE_STATUS = Object.freeze({
  AMBIGUOUS_REFERENCE_POINT: "AMBIGUOUS_REFERENCE_POINT",
});

/**
 * Higher-dimensional relatives of the primitives, recognised so that they are
 * refused for the right reason. They are not drawable here: a projection from
 * their ambient space is the ND_PROJECTION stage of the roadmap.
 */
const HIGHER_DIMENSIONAL = Object.freeze([
  Object.freeze({
    // S² in ℝ³ is this dictionary's sphere and is not listed here.
    pattern: /\b(?:three|3|four|4|five|5|n)[-\s]?spheres?\b|\bhyper-?spheres?\b|\bS\s*\^\s*[3-9n]\b|\bS[³⁴ⁿ]|三維球面|超球面/gi,
    primitive: "SPHERE",
    of: (text) => {
      const m = /three|3|S\s*\^?\s*3|S³|三維/i.test(text) ? 3 : /four|4|S\s*\^?\s*4|S⁴/i.test(text) ? 4 : /five|5|S⁵/i.test(text) ? 5 : null;
      return m === null
        ? { intrinsic: "n", ambient: "(n+1)" }
        : { intrinsic: m, ambient: m + 1 };
    },
  }),
]);

/**
 * Pairs of entries that may both fire on one sentence.
 *
 * The overlap rule exists so that two readings of the same words do not both
 * produce a figure. "Sliced at q4 = 0 and then projected onto (q1, q2, q3)"
 * is not that: it is two operations the source performed, and entry 23 says
 * their *order* is part of what was done —
 *
 *     OPERATION ORDER IS REPRESENTATION PROVENANCE
 *
 * so a reading that kept only one of them would lose the very thing the
 * sentence is evidence for. The pair is declared rather than the rule being
 * relaxed: every undeclared overlap is still dropped.
 */
const OVERLAP_ALLOWED = Object.freeze({
  SLICE: Object.freeze(["ND_PROJECTION", "ANIMATION"]),
  ND_PROJECTION: Object.freeze(["SLICE", "ANIMATION"]),
  // Entry 24 is the one entry whose subject is a sequence of *other* entries'
  // objects, so its trigger word sits inside sentences that already belong to
  // someone. "The 9-dimensional vectors are projected onto (q2, q5, q7) and
  // animated over pressure" is one sentence reporting two operations, and
  // entry 22's pattern has a trailing window wide enough to cover the word
  // "animated" — which silently took the projection card away the first time
  // this pair met, exactly as entry 23's greedy pattern had taken its
  // neighbour's. The pairs are declared rather than the patterns widened.
  ANIMATION: Object.freeze(["ND_PROJECTION", "SLICE"]),
});

/** The primitives a source can place, and the words that name them. Longer names first. */
const SHAPES = Object.freeze([
  // Two-word names are claimed before the one-word shapes they contain, so
  // that "point cloud" is never read as a bare point and "spatial curve"
  // keeps its own kind.
  // "solid" and "voxel" are the discriminators. A bare "volume" is claimed
  // too, so that a stated grid with no values is reported rather than unseen.
  // "the isosurface is the level set f = …" names one object twice, and the
  // reader needs the whole statement, so the second name is not a second
  // figure. Shapes are not marked this way: two spheres in one sentence are
  // two spheres.
  // A sentence that says "a region is the spherical shell Ω = …" states one
  // set described twice. The solid and the surface in it are that same set,
  // so the region claims them rather than standing beside two duplicates.
  // The source has to call it one. Four numbers are not a four-coordinate
  // state: they may be four measurements, four parameters, a matrix row, a
  // quaternion or an index.
  { primitive: "POINT_STATE_4D", pattern: /\bfour[-\s]coordinate\s+(?:states?|points?)\b|\bfour[-\s]component\s+states?\b|\b4D\s+(?:points?|states?)\b|\bstates?\s+with\s+four\s+coordinates\b|四座標(?:狀態|點)|四維(?:點|狀態)/gi, oncePerSentence: true },
  // The word "vector" is the whole of the evidence. Four numbers in a row can
  // be a point, a state or a list, and entry 18 may not read one as a vector
  // because it would like to — so nothing here matches a bare tuple.
  // Entry 19. The words are the evidence, as in 18: a run of four-tuples is
  // a run of four-tuples until a source calls it a trajectory through four
  // coordinates. "Worldline" counts, and buys only the name — the direction
  // and the metric are still asked for separately.
  { primitive: "TRAJECTORY_4D", pattern: /\bworld[-\s]?lines?\b|\b4D\s+trajector(?:y|ies)\b|\bfour[-\s]dimensional\s+trajector(?:y|ies)\b|世界線|四維軌跡/gi, oncePerSentence: true },
  // Entry 20. The words must say four dimensions: a bare "vector field" is
  // entry 12 and stays entry 12. A phrase like "4D vector field" matches
  // here and, being earlier in this list, suppresses the 3D reading of the
  // same words — which is the right way round, because 20 is upstream of
  // the 3D representation rather than an upgrade of it.
  // Entry 21. The words must say a basis, a coordinate system or a
  // dimension — never a bare tuple, because reading n off a count is the
  // one thing this entry exists to refuse.
  // The first alternative starts at the brace so that "let {e₁, e₂, e₃} be a
  // basis of V, with e₁ = …" arrives as one chunk. Matching only the word
  // "basis" cut the named vectors off the front and the components off the
  // back, and the dimension the source had established went unknown.
  // Entry 23. Placed before ND_PROJECTION and deliberately *not* suppressing
  // it: one sentence may legitimately be both a slice and a projection, and
  // when it is, the order of the two is the thing entry 23 says must be
  // recorded. Two cards for that sentence is the correct reading, not a
  // double count.
  // Entry 24. Trigger words only, and suppressing nothing: an animation is a
  // sequence *of* objects some other entry admitted, so the sentence "the 4D
  // trajectory is animated over temperature" names two things and should
  // produce two cards. The spans do not overlap, so no pair has to be
  // declared — entry 23 paid for the lesson that a pattern wide enough to
  // swallow its neighbour's words takes the neighbour's figure away.
  //
  // "time series" earns its place here. It is not a word about playback, but
  // it is a source establishing an order over its own states, which is the
  // one thing entry 24 may not invent. A paper that never said any of these
  // words is SOURCE_SILENT, and the reader emits nothing rather than making
  // an animation out of a list.
  {
    primitive: "ANIMATION",
    pattern: /\banimations?\b|\banimated\b|\btime[-\s]series\b|\bframe\s+sequences?\b|\bsequences?\s+of\s+(?:frames|snapshots)\b|\btime\s+evolution\b|\bevolution\s+(?:over|with|in)\s+(?:time|temperature|pressure)\b|\bsnapshots?\s+(?:at|taken\s+at)\b|\bframes?\s+(?:are\s+)?(?:stored|named|numbered|labelled|labeled)\b|\bplayback\b|\bplayed\s+back\b|動畫|時間序列|時間演化|逐幀|影格序列/gi,
    oncePerSentence: true,
  },
  {
    primitive: "SLICE",
    // The match is only the trigger word. The reader is handed a window of
    // the sentence around it, so a pattern that swallowed the rest of the
    // clause would buy nothing and cost something real: overlapping matches
    // are dropped, and a greedy slice pattern ate the projection in
    // "sliced at q4 = 0 and then projected onto (q1, q2, q3)" — which is the
    // one sentence where both cards must appear, because the order of the two
    // is what entry 23 says has to be recorded.
    // "level set" is deliberately absent. A level set is a restriction in the
    // mathematics and entry 14 already owns it, so claiming the phrase here
    // took an isosurface's sentence away from the entry that holds it.
    pattern: /\bslic(?:e|es|ed|ing)\b|\brestricted\s+to\b|\bcross[-\s]?sections?\b|\bslabs?\b|\bevaluated\s+on\s+the\s+(?:plane|surface|set)\b|切片|截面|限制在/gi,
    oncePerSentence: true,
    suppresses: Object.freeze(["ND_COORDINATES"]),
  },
  // Entry 22. Placed before ND_COORDINATES and suppressing it, because a
  // sentence that declares a projection usually states its dimension too and
  // the projection card already carries that record — two cards for one
  // sentence would say the source wrote two things.
  //
  // The reader below emits nothing when the source declares no projection.
  // That is the entry's own rule enforced at the door: a paper that never
  // mentioned a projection is SOURCE_SILENT, and a binder that manufactured
  // one would be the undisclosed PCS representation the entry calls a
  // representation-integrity failure.
  {
    primitive: "ND_PROJECTION",
    // The first alternative starts at the dimensional phrase so that "the
    // 9-dimensional vectors are projected onto (q2, q5, q7)" arrives as one
    // chunk. Matching only "projected onto" cut the dimension off the front,
    // and a projection whose n the source had stated reported that it could
    // not say what it discarded — entry 21's brace trap, in a new sentence.
    pattern: /\b\d+[-\s]dimensional\b[^.。;；]{0,100}?\bproject\w*\s+(?:onto|into|to)\b[^.。;；]{0,60}|\bprojects?\s+(?:it|them|the\s+data)?\s*(?:onto|into|to)\b|\bprojected\s+(?:onto|into|to)\b|\bprojection\s+(?:matrix|map|onto)\b|\bprincipal\s+components?\s+analysis\b|\bPCA\b|\bt-?SNE\b|\bUMAP\b|\bmultidimensional\s+scaling\b|\bMDS\b|\bautoencoder\b|\bdimensionality\s+reduction\b|投影|降維|主成分/gi,
    oncePerSentence: true,
    suppresses: Object.freeze(["ND_COORDINATES"]),
  },
  { primitive: "ND_COORDINATES", pattern: /\{[^}]*\}\s*(?:be|is|are|as|form[s]?)\s+(?:an?\s+)?(?:ordered\s+)?bas[ei]s\b|\bbas[ei]s\s+of\b|\bbasis\s*\{|\bordered\s+basis\b|\bcoordinate\s+system\b|\b(?:\d+|n)[-\s]dimensional\b|\bspherical\s+coordinates\b|\bcylindrical\s+coordinates\b|基底|座標系|維空間/gi, oncePerSentence: true },
  { primitive: "FIELD_4D", pattern: /\b(?:4D|four[-\s]dimensional)\s+(?:scalar\s+|vector\s+|tensor\s+)?fields?\b|\bfields?\s+on\s+(?:a\s+)?(?:4D|four[-\s]dimensional)\b|\bfields?\s+over\s+four\s+coordinates\b|四維(?:純量|向量|張量)?場/gi, oncePerSentence: true },
  { primitive: "VECTOR_4D", pattern: /\bfour[-\s]component\s+vectors?\b|\bfour[-\s]vectors?\b|\b4D\s+vectors?\b|\bvectors?\s+with\s+four\s+components\b|四分量向量|四維向量/gi, oncePerSentence: true },
  { primitive: "REGION", pattern: /\bregions?\b|\bdomains?\s+Ω\b|\bΩ\b|區域|區間/gi, oncePerSentence: true, suppresses: Object.freeze(["SOLID", "SURFACE"]) },
  { primitive: "TRAJECTORY", pattern: /\btrajector(?:y|ies)\b|\borbital?\s+paths?\b|軌跡|軌道/gi, oncePerSentence: true },
  { primitive: "ISOSURFACE", pattern: /\biso-?surfaces?\b|\blevel\s+sets?\b|等值面|等位面/gi, oncePerSentence: true },
  { primitive: "STREAMLINE", pattern: /\bstream\s?lines?\b|\bintegral\s+curves?\b|流線|積分曲線/gi },
  { primitive: "VECTOR_FIELD", pattern: /\bvector\s+fields?\b|\bflow\s+fields?\b|向量場|矢量場/gi },
  { primitive: "SOLID", pattern: /\b(?:solid\s+(?:balls?|spheres?|cuboids?|boxe?s?)|balls?|(?:spherical\s+)?shells?|voxel\s+(?:grids?|solids?)|voxels?|volumes?)\b|實心球|球殼|體素|體積/gi },
  { primitive: "SURFACE", pattern: /\b(?:tor(?:us|i)|M(?:ö|o)bius\s+(?:strips?|bands?)|plane\s+patch(?:es)?|surfaces?)\b|環面|莫比烏斯(?:帶|環)?|平面片|曲面/gi },
  { primitive: "MESH", pattern: /\b(?:triangulated\s+|triangle\s+|polygon(?:al)?\s+|surface\s+)?meshe?s?\b|三角網格|網格/gi },
  { primitive: "POINT_CLOUD", pattern: /\bpoint[-\s]?clouds?\b|點雲|点云/gi },
  // "vector field" is entry 12 and is not a vector; the name is not claimed
  // here, so the field is left unseen rather than mislabelled.
  { primitive: "VECTOR", pattern: /\bvectors?\b(?!\s*fields?\b)|向量(?!場)|矢量(?!場)/gi },
  { primitive: "CURVE", pattern: /\b(?:ordered\s+)?(?:spatial\s+|space\s+)?(?:curves?|polylines?|paths?)\b|空間曲線|曲線|折線/gi },
  { primitive: "ELLIPSOID", pattern: /\b(?:tri-?axial\s+)?(?:ellipsoids?|spheroids?)\b|橢球(?:體|面)?/gi },
  { primitive: "CUBOID", pattern: /\b(?:cubes?|cuboids?|rectangular\s+(?:box|boxes|prisms?|parallelepipeds?))\b|立方體|長方體|正方體/gi },
  { primitive: "CYLINDER", pattern: /\b(?:right\s+circular\s+)?cylinders?\b|圓柱(?:體)?/gi },
  { primitive: "CONE", pattern: /\b(?:right\s+circular\s+)?cones?\b|圓錐(?:體)?/gi },
  { primitive: "SPHERE", pattern: /\bspheres?\b|球體|球面/gi },
]);

const NUM = String.raw`[-−+]?\d+(?:\.\d+)?(?:[eE][-+]?\d+)?`;
const UNIT = String.raw`(?:\s*(nm|µm|um|mm|cm|km|m|units?)\b)?`;
const SEP = String.raw`\s*(?:=|:|：|is|of|為|为|equal\s+to)?\s*`;
const num = (s) => Number(String(s).replace("−", "-"));
// Each coordinate may carry its own unit inside the tuple, because a state's
// coordinates need not share one: (1 m, 2 m, 3 m, 300 K) is entry 17's
// canonical heterogeneous witness.
const UNIT_WORD = String.raw`nm|µm|um|mm|cm|km|m|s|K|kg`;
const QUAD_PART = String.raw`(${NUM})\s*(${UNIT_WORD})?`;
const quadruple = String.raw`\(\s*${QUAD_PART}\s*,\s*${QUAD_PART}\s*,\s*${QUAD_PART}\s*,\s*${QUAD_PART}\s*\)`;
const triple = String.raw`\(\s*(${NUM})\s*,\s*(${NUM})\s*,\s*(${NUM})\s*\)`;

/** The first match of any pattern, as { value, unit, text }. */
function first(chunk, patterns) {
  for (const re of patterns) {
    const m = new RegExp(re, "i").exec(chunk);
    if (m) return { value: num(m[1]), unit: m[2] || null, text: m[0].trim() };
  }
  return null;
}

const RADIUS = [
  String.raw`\bradius(?:\s+of)?(?:\s*r)?${SEP}(${NUM})${UNIT}`,
  String.raw`(?:^|[^\w])r\s*=\s*(${NUM})${UNIT}`,
  String.raw`半徑(?:\s*r)?${SEP}(${NUM})${UNIT}`,
];
const DIAMETER = [
  String.raw`\bdiameter(?:\s+of)?(?:\s*d)?${SEP}(${NUM})${UNIT}`,
  String.raw`直徑(?:\s*d)?${SEP}(${NUM})${UNIT}`,
];
const HEIGHT = [
  String.raw`\bheight(?:\s+of)?(?:\s*h)?${SEP}(${NUM})${UNIT}`,
  String.raw`(?:^|[^\w])h\s*=\s*(${NUM})${UNIT}`,
  String.raw`高(?:度)?(?:\s*h)?${SEP}(${NUM})${UNIT}`,
];
const SIDE = [
  String.raw`\b(?:side|edge)(?:\s+length)?(?:\s+of)?(?:\s*[sa])?${SEP}(${NUM})${UNIT}`,
  String.raw`(?:^|[^\w])s\s*=\s*(${NUM})${UNIT}`,
  String.raw`邊長(?:\s*[sa])?${SEP}(${NUM})${UNIT}`,
];

/** "a = 2, b = c = 1" and the like: every assignment to a, b or c, chains included. */
function abcAssignments(chunk) {
  const out = {};
  const re = new RegExp(String.raw`(?:^|[^\w])((?:[abc]\s*=\s*)+)(${NUM})${UNIT}`, "gi");
  for (const m of chunk.matchAll(re)) {
    for (const letter of m[1].match(/[abc]/gi)) {
      const key = letter.toLowerCase();
      if (!(key in out)) out[key] = { value: num(m[2]), unit: m[3] || null, text: m[0].trim() };
    }
  }
  return out;
}

function tupleAfter(chunk, words) {
  const m = new RegExp(String.raw`(?:${words})[^()\d]{0,24}${triple}`, "i").exec(chunk);
  return m ? { values: [num(m[1]), num(m[2]), num(m[3])], text: m[0].trim() } : null;
}

function timesTriple(chunk) {
  const m = new RegExp(String.raw`(${NUM})\s*[×xX*]\s*(${NUM})\s*[×xX*]\s*(${NUM})${UNIT}`).exec(chunk);
  return m ? { values: [num(m[1]), num(m[2]), num(m[3])], unit: m[4] || null, text: m[0].trim() } : null;
}

function centerOf(chunk) {
  const at = new RegExp(String.raw`(?:\bcent(?:er|re)(?:ed|d)?(?:\s+(?:at|on))?${SEP}|中心(?:在|於|于|位於)?${SEP})${triple}`, "i").exec(chunk);
  if (at) return { value: [num(at[1]), num(at[2]), num(at[3])], source: "EXPLICIT", text: at[0].trim() };
  const origin = /\b(?:cent(?:er|re)d?\s+)?at\s+the\s+origin\b|(?:中心(?:在|於|于|位於)?|位於)原點/i.exec(chunk);
  if (origin) return { value: [0, 0, 0], source: "ORIGIN_STATED", text: origin[0].trim() };
  return null;
}

/** Radius from "radius", or half of "diameter"; a mismatch between the two is a conflict. */
function radiusOf(chunk) {
  const r = first(chunk, RADIUS), d = first(chunk, DIAMETER);
  if (r && d && Math.abs(2 * r.value - d.value) > 1e-9) return { conflict: `radius ${r.value} and diameter ${d.value} disagree` };
  if (r) return { value: r.value, unit: r.unit, source: "EXPLICIT", text: r.text };
  if (d) return { value: d.value / 2, unit: d.unit, source: "DERIVED_FROM_DIAMETER", text: d.text };
  if (/\bunit\s+(?:sphere|ball|circle|cylinder)\b|單位球/i.test(chunk)) return { value: 1, unit: null, source: "DEFINITION_UNIT", text: "unit" };
  return null;
}


/** Every (x, y, z) written out in a stretch of text, in the order written. */
function triplesIn(chunk) {
  const re = new RegExp(triple, "g");
  const out = [];
  for (const m of chunk.matchAll(re)) out.push([num(m[1]), num(m[2]), num(m[3])]);
  return out;
}

/** What the source says about the frame its coordinates are written in. */
function frameOf(chunk) {
  const sys = /\b(?:in|the)\s+(world|body|inertial|camera|local|ecliptic|equatorial)\s+frame\b/i.exec(chunk);
  const unit = new RegExp(String.raw`\b(?:in|of)?\s*(nm|µm|um|mm|cm|km|m|units?)\b`, "i").exec(chunk);
  return {
    columns: ["x", "y", "z"],
    coordinate_system: sys ? sys[1].toUpperCase() : null,
    units: unit ? unit[1] : null,
  };
}


/**
 * The field forms this binder recognises, each with an evaluator written
 * here rather than parsed from the source. The list is closed on purpose:
 * a paper that states a form outside it is refused by representation, which
 * says the limit is the dictionary's, and its formula is still recorded.
 */

/**
 * Scalar forms this binder recognises, on the same closed-list rule as the
 * vector fields: the evaluator is written here, the source's formula is kept
 * beside it, and a form outside the list is the dictionary's limit.
 */

/**
 * Trajectory forms, on the same closed-list rule. The derivatives are written
 * here beside r(t), because entry 15 keeps an analytic derivative and an
 * estimated one apart and will not pass one off as the other.
 */
const TRAJECTORY_FORMS = Object.freeze([
  {
    name: "UNIT_CIRCLE",
    pattern: /\(\s*cos\s*t\s*,\s*sin\s*t\s*,\s*0\s*\)/i,
    r: (t) => [Math.cos(t), Math.sin(t), 0],
    velocity: (t) => [-Math.sin(t), Math.cos(t), 0],
    acceleration: (t) => [-Math.cos(t), -Math.sin(t), 0],
  },
]);

const SCALAR_FORMS = Object.freeze([
  {
    name: "SUM_OF_SQUARES",
    pattern: /x\s*[²^]\s*2?\s*\+\s*y\s*[²^]\s*2?\s*\+\s*z\s*[²^]\s*2?/i,
    evaluator: (P) => P[0] ** 2 + P[1] ** 2 + P[2] ** 2,
    gradient: (P) => [2 * P[0], 2 * P[1], 2 * P[2]],
  },
]);

const FIELD_FORMS = Object.freeze([
  { name: "RIGID_ROTATION", pattern: /\(\s*[-−]\s*y\s*,\s*x\s*,\s*0\s*\)/i, evaluator: (P) => [-P[1], P[0], 0] },
  { name: "RADIAL", pattern: /\(\s*x\s*,\s*y\s*,\s*z\s*\)/i, evaluator: (P) => [...P] },
  { name: "UNIFORM_Z", pattern: /\(\s*0\s*,\s*0\s*,\s*1\s*\)/i, evaluator: () => [0, 0, 1] },
]);

/**
 * Read one shape's parameters out of the text around its name. Returns the
 * parameters found, or the reason they could not all be found.
 */
const READERS = {
  // Entry 17, bound to entry 17's own rule: the four-coordinate state is
  // established BEFORE the fourth coordinate is interpreted. Silence about
  // meaning is not absence of the coordinate. Nothing here names a coordinate
  // or gives it a role the source did not state — not x, y, z, t, and not
  // "the first three are space because they carry a length".
  TRAJECTORY_4D(chunk) {
    // Every four-tuple the sentence writes, in the order the sentence writes
    // them — which is evidence location and nothing more until the source says
    // they follow one another.
    // A metric declaration is written as a four-tuple and is not a state. The
    // first paper to carry both read diag(-1, 1, 1, 1) as a fourth state on a
    // three-state worldline, which is the source's own notation being counted
    // as its own data.
    const stateText = chunk.replace(/\bdiag\s*\([^)]*\)/gi, " ");
    const found = [...stateText.matchAll(new RegExp(quadruple, "g"))]
      .map((m) => [num(m[1]), num(m[3]), num(m[5]), num(m[7])]);

    // The source's own claim that one state follows another. Reading order is
    // not this, and never becomes it.
    const orientedM = /→|->|\bsuccessive\b|\bin\s+increasing\b|\bthen\b|\bfollowed\s+by\b|依序|接著/i.exec(chunk);
    const adjacentM = /\bordered\b|\bsequence\b|\bsampled\s+at\b|\badjacent\b|\bconsecutive\b|有序|相鄰/i.exec(chunk);
    const progression = orientedM ? PROGRESSION.ORIENTED : adjacentM ? PROGRESSION.ADJACENCY : PROGRESSION.NONE;

    if (progression === PROGRESSION.NONE) {
      return {
        // Silent, not incomplete. A source that writes several states and
        // never says they follow one another has answered a question PCS did
        // not ask; filing it as a missing parameter would blame the author for
        // a trajectory they never claimed.
        reason: found.length
          ? UNBOUND_REASON.PARAMETERS_NOT_IN_SOURCE
          : UNBOUND_REASON.INCOMPLETE_PARAMETERS,
        detail: found.length
          ? `${found.length} four-coordinate states are written and the source establishes no progression between them; the order they appear in is where the evidence sits, not a trajectory`
          : "a four-dimensional trajectory is named and no states are written for it",
      };
    }
    if (found.length < 2) {
      return {
        reason: UNBOUND_REASON.INCOMPLETE_PARAMETERS,
        detail: found.length === 1
          ? "a progression is established and one state is written; one state is a state"
          : "a four-dimensional trajectory is named and no states are written for it",
      };
    }

    // "continuous 4D trajectory" and "is continuous" are the same claim as
    // "continuous curve"; the first version of this only read the last and
    // answered a source that had said so plainly with adjacency marks.
    const continuousM = /\bcontinuous(?:\s+\S+){0,2}\s+(?:curve|trajectory|path)\b|\bis\s+continuous\b|γ\s*\(\s*λ\s*\)|連續曲線/i.exec(chunk);
    const interpM = /\b(linear|cubic|spline)(?:ly)?\s+interpolat/i.exec(chunk);
    const euclidean = /\bEuclidean\s+metric\b|歐氏度規/i.test(chunk);
    const minkowski = /\bMinkowski\s+metric\b|閔可夫斯基度規/i.test(chunk);
    const metric = euclidean && minkowski ? null : euclidean
      ? { diagonal: [1, 1, 1, 1], signature: SIGNATURE.POSITIVE_DEFINITE }
      : minkowski ? { diagonal: [-1, 1, 1, 1], signature: SIGNATURE.INDEFINITE } : null;
    // The word buys the name and nothing else. A source that says "worldline"
    // and leaves no temporal coordinate to resolve it against has said a word,
    // and the module refuses the identity rather than binding on vocabulary.
    const worldlineM = /\bworld[-\s]?lines?\b|世界線/i.test(chunk);
    const temporalM = /\bTIME\s+role\b|\btemporal\s+coordinate\b|\bq\s*1\s+is\s+time\b|時間座標/i.exec(chunk);

    const continuity = continuousM
      ? CONTINUITY.SOURCE_CONTINUOUS
      : interpM ? CONTINUITY.SOURCE_DECLARED_INTERPOLATION : CONTINUITY.SAMPLED;

    return {
      parameters: {
        states: {
          // The states themselves, not how many there are. Two different
          // three-state trajectories in one paper carry the same count, and
          // the binder keys a figure on its parameter values — so a count
          // here made the second one vanish into the first.
          value: found, unit: null, source: "EXPLICIT",
          text: found.map((v) => `(${v.join(", ")})`).join(" → "),
        },
        progression: {
          value: progression, unit: null, source: "EXPLICIT",
          text: progression === PROGRESSION.ORIENTED
            ? "the source states which way the progression runs"
            : "the source states adjacency and not a direction; no arrowhead is drawn",
        },
        continuity: {
          value: continuity, unit: null,
          source: continuity === CONTINUITY.SAMPLED ? "UNSTATED_IN_SOURCE" : "EXPLICIT",
          text: continuity === CONTINUITY.SAMPLED
            ? "nothing between the states was stated; a drawn path would be the picture's"
            : continuity === CONTINUITY.SOURCE_CONTINUOUS
              ? "the source gives a continuous curve"
              : `the source declares the interpolation · ${interpM[1].toUpperCase()}`,
        },
        metric: {
          value: metric ? (euclidean ? "EUCLIDEAN" : "MINKOWSKI") : "NOT_DECLARED",
          unit: null,
          source: metric ? "EXPLICIT" : "UNSTATED_IN_SOURCE",
          text: metric ? "declared by the source" : "no metric is declared, so no arc length and no causal class",
        },
      },
      center: null,
      extra: {
        trajectoryKind4D: continuity,
        worldlineClaimed: worldlineM,
        orientation: progression,
      },
      build: () => {
        const samples = found.map((v, i) => {
          const st = pointState4D({
            stateId: `TRAJ_${i}_${v.join("_")}`,
            coordinates: v.map((n, k) => coordinate({ index: k + 1, value: n })),
          });
          const sm = trajectorySample({ state: st, position: i });
          if (sm.status !== TRAJECTORY_4D_STATUS.TRAJECTORY_VALID) throw new TypeError(sm.detail || sm.reason);
          return sm;
        });
        const t = trajectory4D({
          samples,
          progression,
          progressionEvidence: (orientedM || adjacentM)[0],
          trajectoryhood: { stated: true },
          continuity,
          interpolationMethod: interpM ? interpM[1].toUpperCase() : null,
          metric: metric ? declaredMetric(metric) : null,
          worldlineClaim: worldlineM
            ? { spacetimeSemanticsStated: true, temporalCoordinate: temporalM ? 1 : null }
            : null,
          // The states, not their count. Two different three-state
          // trajectories in one paper share a count and are not the same
          // object; labelling them alike made one of them disappear.
          label: `SOURCE_TRAJECTORY_${found.map((v) => v.join("_")).join("__")}`,
        });
        if (t.status !== TRAJECTORY_4D_STATUS.TRAJECTORY_VALID) throw new TypeError(t.detail || t.reason);
        return t;
      },
    };
  },

  ND_COORDINATES(chunk) {
    // How the source established the dimension, which is never a count of
    // what the parser happened to read.
    const explicitN = /\b(\d+)[-\s]dimensional\b|\bdim\s*[A-Za-z]*\s*=\s*(\d+)|≅\s*(?:ℝ|R)\s*\^?\s*(\d+)/i.exec(chunk);
    const spanM = /\bspan\s*\{([^}]*)\}|\bbasis\s*\{([^}]*)\}|\bbasis\s+of\b/i.exec(chunk);
    const basisStated = /\bbas[ei]s\s+of\b|\bbasis\s*\{|\bordered\s+basis\b|基底/i.test(chunk);
    const systemM = /\b(spherical|cylindrical|Cartesian)\s+coordinates\b/i.exec(chunk);
    // A chart's domain is evidence, not disposable metadata. When the source
    // says where its own representation fails, that sentence is the chart's
    // singular set and belongs in the record — otherwise the picture reports
    // the object as broken wherever the coordinates are.
    const singularM = /\b(?:degenerat\w*|singular|undefined|ill[-\s]defined|break\w*\s+down)\s+(?:at|on|near)\s+(the\s+)?([^,.;]{1,40})/i.exec(chunk);
    const domainM = /\b(?:valid|defined|holds?)\s+(?:only\s+)?(?:for|on|in|where)\s+([^,.;]{1,60})/i.exec(chunk);

    // Basis vectors written as component tuples, if any were written at all.
    const vectorText = chunk.replace(/\bdim\s*[A-Za-z]*\s*=\s*\d+/gi, " ");
    const vectors = [...vectorText.matchAll(/\(\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*(?:,\s*(-?\d+(?:\.\d+)?)\s*)?\)/g)]
      .map((m) => [num(m[1]), num(m[2]), ...(m[3] !== undefined ? [num(m[3])] : [])]);

    const braceM = /\{([^}]*)\}/.exec(chunk);
    const listed = spanM && (spanM[1] || spanM[2]) ? (spanM[1] || spanM[2])
      : (basisStated && braceM ? braceM[1] : null);
    const namedCount = listed
      ? listed.split(",").filter((t) => t.trim()).length
      : null;

    // The basis is built here, before the dimension, because a dimension may
    // be derived from a basis only when that basis holds. A dependent set is
    // not a basis and establishes no dimension — deriving one from it would
    // take a number from a claim the evidence has already refuted.
    const probe = basisStated
      ? ndBasis({
        vectors: vectors.length ? vectors : null,
        basishood: { stated: true },
        declaredSize: namedCount ?? (vectors.length || null),
      })
      : null;
    const basisHolds = !!probe && probe.status === ND_STATUS.ND_VALID
      && probe.verification === "VERIFIED";

    let n = null;
    let from = null;
    if (explicitN) {
      n = num(explicitN[1] ?? explicitN[2] ?? explicitN[3]);
      from = DIMENSION_SOURCE.STATED;
    } else if (basisHolds && (probe.size || namedCount)) {
      n = probe.size ?? namedCount;
      from = DIMENSION_SOURCE.DERIVED_FROM_BASIS;
    }

    if (!basisStated && !systemM && n === null) {
      return {
        // Numbers were written and nothing established what they are. Not a
        // defect: most sources never say, and counting them is not deriving.
        reason: UNBOUND_REASON.PARAMETERS_NOT_IN_SOURCE,
        detail: "coordinates or a dimension are named and the source establishes neither a basis, a coordinate system nor a dimension; counting the numbers written is not a derivation",
      };
    }

    // A derivation has to be handed what it derives from. Omitting basisSize
    // made dimension() refuse every derived case, and the binder reported the
    // dimension as unknown for sources that had established it.
    const dim = n !== null
      ? ndDimension({
        n, from,
        basisSize: from === DIMENSION_SOURCE.DERIVED_FROM_BASIS ? n : null,
        evidence: explicitN ? explicitN[0] : spanM?.[0],
      })
      : null;

    return {
      parameters: {
        dimension: {
          value: n, unit: null,
          source: n === null ? "UNSTATED_IN_SOURCE" : "EXPLICIT",
          text: n === null
            ? "the source establishes no dimension; a count of written numbers is not one"
            : from === DIMENSION_SOURCE.STATED
              ? `stated by the source · n = ${n}`
              : `derived from the stated basis · n = ${n}`,
        },
        basis: {
          // The verification outcome belongs in the parameter value, not only
          // in the built object. The binder keys a figure on its parameter
          // values, so a stated basis PCS refuted and a stated basis PCS could
          // not check were the same key — and the second silently became a
          // mention of the first. Third time this class of bug has appeared:
          // a count in 19, a count in 20, and here a state left out entirely.
          value: basisStated
            ? `SOURCE_STATED:${probe ? probe.verification : "UNKNOWN"}:${vectors.map((v) => v.join("_")).join("|")}`
            : "NOT_STATED",
          unit: null,
          source: basisStated ? "EXPLICIT" : "UNSTATED_IN_SOURCE",
          text: basisStated
            ? (vectors.length
              ? `stated, with ${vectors.length} component tuple${vectors.length === 1 ? "" : "s"} to check it against`
              : "stated, and no components are written to check it against; PCS being unable to verify is not the source's failing")
            : "no basis is stated; coordinates without one are an ordinary state",
        },
        chart: {
          value: singularM ? `SINGULAR_AT:${singularM[2].trim()}` : domainM ? "DOMAIN_STATED" : "NOT_STATED",
          unit: null,
          source: singularM || domainM ? "EXPLICIT" : "UNSTATED_IN_SOURCE",
          text: singularM
            ? `the source states its representation degenerates at ${singularM[2].trim()}; the chart fails there and the object does not`
            : domainM
              ? `the source states where the chart holds: ${domainM[1].trim()}`
              : "no chart domain is stated; global coverage is not assumed",
        },
        system: {
          value: systemM ? systemM[1].toUpperCase() : "NOT_NAMED",
          unit: null,
          source: systemM ? "EXPLICIT" : "UNSTATED_IN_SOURCE",
          text: systemM
            ? `${systemM[1].toLowerCase()} coordinates · the name establishes the system and not its convention`
            : "no coordinate system is named",
        },
      },
      center: null,
      extra: {
        ndDimensionFrom: from,
        ndBasisStated: basisStated,
        ndVectorsWritten: vectors.length,
      },
      build: () => {
        const b = basisStated
          ? ndBasis({
            vectors: vectors.length ? vectors : null,
            basishood: { stated: true, evidence: spanM ? spanM[0] : "the source calls it a basis" },
            declaredSize: namedCount ?? (vectors.length || null),
            dimension: dim,
          })
          : null;
        if (b && b.status !== ND_STATUS.ND_VALID) throw new TypeError(b.detail || b.reason);
        // Coordinates only when the source wrote some. A stated basis with no
        // components, or a named system with no numbers, is a complete
        // representation record on its own — and manufacturing a tuple of
        // zeros to fill the slot would invent coordinates nobody wrote. The
        // first draft did exactly that and refused the one state this entry
        // exists to admit.
        const c = vectors.length
          ? coordinateRecord({
            values: vectors[0],
            dimension: dim,
            coordinatehood: { stated: true, evidence: "the source writes components in a stated system" },
            systemName: systemM ? systemM[1].toLowerCase() : null,
          })
          : null;
        if (c && c.status !== ND_STATUS.ND_VALID) throw new TypeError(c.detail || c.reason);
        const ch = (systemM || singularM || domainM)
          ? ndChart({
            name: systemM ? systemM[1].toLowerCase() : null,
            dimension: dim,
            domainStated: !!domainM,
            domainDescription: domainM ? domainM[1].trim() : null,
            // One stated position, named rather than computed: PCS does not
            // work out where a chart breaks, it records where the source said.
            singularAt: singularM ? [singularM[2].trim()] : null,
            conventionStated: false,
          })
          : null;
        return Object.freeze({
          // The object's kind matches the primitive's name. The scene
          // switches on this, and the suite asserts the two agree except for
          // two historical pairs — a third mismatch would have been a new
          // exception rather than a reason.
          kind: "ND_COORDINATES",
          status: ND_STATUS.ND_VALID,
          structureKind: "REPRESENTATION_RECORD",
          coordinates: c,
          statedBasis: b,
          dimension: dim && dim.status === ND_STATUS.ND_VALID ? dim : null,
          systemName: systemM ? systemM[1].toLowerCase() : null,
          conventionStated: false,
          chart: ch,
        });
      },
    };
  },

  ANIMATION(chunk) {
    // Entry 24 plays what other entries admitted and admits nothing itself,
    // so this reader never assembles a playable animation. It reads the three
    // records a source can actually state about one — what varies, what order
    // the frames are in, and how playback time maps onto the parameter — and
    // says plainly that frame admission belongs to whichever entry drew the
    // frames. Assembling here would have had the binder admit display states
    // on the strength of a sentence that only counted them.

    // How many frames. A count the source stated, never a count of what the
    // parser happened to read: entry 21's rule, which 22 and 23 both inherit.
    const countM = /\b(\d+)\s*(?:frames?|snapshots?|time\s*steps?|timesteps?|states?|images?|configurations?)\b|\b(?:series|sequence)\s+of\s+(\d+)\b/i.exec(chunk);
    let count = countM ? num(countM[1] ?? countM[2]) : null;

    // What λ is. The list is ordered so that a sentence naming both the word
    // "time" and a physical quantity resolves to the quantity: "a time series
    // over temperature" varies temperature, and reading it as time would be
    // the entry's own axiom broken in its own binder —
    //
    //     ANIMATION PARAMETER ≠ TIME
    //
    // TIME is last, and is reached only when nothing else is named.
    const ROLES = [
      [PARAMETER_ROLE.TEMPERATURE, /\btemperatures?\b|溫度/i, "T", /\bK\b|°C|℃/],
      [PARAMETER_ROLE.PRESSURE, /\bpressures?\b|壓力/i, "p", /\b(?:Pa|kPa|MPa|GPa|bar|atm)\b/],
      [PARAMETER_ROLE.PHASE, /\bphases?\b|相位/i, "φ", /\brad\b|°/],
      [PARAMETER_ROLE.SCALE, /\bscales?\b|\bzoom\s+levels?\b|尺度/i, "s", null],
      [PARAMETER_ROLE.SLICE_POSITION, /\bslice\s+positions?\b|\bdepths?\b|切片位置/i, "z", /\b(?:nm|µm|um|mm|cm|m)\b/],
      [PARAMETER_ROLE.EXPERIMENTAL_CONTROL, /\bcontrol\s+(?:parameters?|variables?)\b|\bapplied\s+(?:field|voltage|strain|stress)\b|控制參數/i, "c", null],
      [PARAMETER_ROLE.MODEL_PARAMETER, /\bmodel\s+parameters?\b|\bcoupling\s+(?:constants?|strengths?)\b|模型參數/i, "θ", null],
      [PARAMETER_ROLE.INDEX, /\bframe\s+(?:index|number)e?s?\b|\bindices\b|索引/i, "i", null],
      [PARAMETER_ROLE.TIME, /\btimes?\b|\btemporal\b|\bworld[-\s]?lines?\b|\bt\s*=\s*-?\d|時間/i, "t", /\b(?:s|ms|µs|us|ns|min|h)\b/],
    ];
    const hit = ROLES.find(([, re]) => re.test(chunk));
    const role = hit ? hit[0] : null;
    const unitM = hit && hit[3] ? hit[3].exec(chunk) : null;

    // The values, when the source listed them. "t = 0, 1, 2, 10" is a list the
    // source wrote; a range with a step count is arithmetic on what it wrote,
    // and is marked as derived so the two are never read as the same evidence.
    const listM = new RegExp(String.raw`\b[A-Za-zλτθφ]\s*=\s*((?:${NUM}\s*,\s*){2,}${NUM})`).exec(chunk);
    // "from 300 K to 500 K at 5 values" states five frames. "in 5 steps" does
    // not: five steps between two endpoints is five frames or six, depending
    // on whether the source counts intervals or samples, and it does not say.
    // The ambiguous phrasing is caught below and refused by name rather than
    // resolved by picking the reading that happens to parse.
    // A looser unit than the dictionary's own: a sweep parameter carries K,
    // Pa, rad or nothing at all, and the shared UNIT list is lengths. It is
    // read for the record, never used to decide anything.
    const SWEEP_UNIT = String.raw`(?:\s*([A-Za-zµ°Ω%][A-Za-zµ°Ω/·]*)\b)?`;
    const rangeM = new RegExp(String.raw`\bfrom\s+(${NUM})${SWEEP_UNIT}\s+to\s+(${NUM})${SWEEP_UNIT}\s+(?:at|in|over|across)\s+(\d+)\s+(?:equally\s+spaced\s+|equal\s+)?(?:values|points|samples|frames|snapshots)\b`, "i").exec(chunk);
    const stepsM = new RegExp(String.raw`\bfrom\s+(?:${NUM})${SWEEP_UNIT}\s+to\s+(?:${NUM})${SWEEP_UNIT}\s+in\s+(\d+)\s+(?:equal\s+)?steps?\b`, "i").exec(chunk);
    let values = null;
    let valuesSource = null;
    let listedSymbol = null;
    if (listM) {
      values = listM[1].split(/\s*,\s*/).map(num);
      valuesSource = "EXPLICIT";
      listedSymbol = listM[0].trim()[0];
    } else if (rangeM) {
      const a = num(rangeM[1]); const b = num(rangeM[3]); const n = num(rangeM[5]);
      if (n >= 2) {
        values = Array.from({ length: n }, (_, i) => a + ((b - a) * i) / (n - 1));
        valuesSource = "DERIVED_FROM_STATED_RANGE";
      }
    }

    // A stated range with a stated number of values has stated the frame count
    // as surely as the word "frames" would have.
    if (count === null && values) count = values.length;

    // The symbol the source itself wrote wins over the role's default letter:
    // a sweep written as T = 300, 400, 500 is called T on the card.
    const symbol = listedSymbol ?? (hit ? hit[2] : null);

    // Where the order came from. A file's order is not on the list, and the
    // sentence that only names files is the entry's own witness for it.
    const statedOrder = /\bin\s+(?:chronological|temporal|increasing|ascending|the\s+stated|the\s+given|the\s+listed)\s+order\b|\bordered\s+by\b|\bsequentially\b|\bin\s+the\s+order\s+(?:given|listed|stated)\b|依序|按順序/i.test(chunk);
    const storageOrderOnly = /\bframe_?\d|\bfile\s*names?\b|\bstorage\s+order\b|\bdirectory\s+(?:order|listing)\b|檔名順序/i.test(chunk);

    // Pre-flight, so that each refusal reaches its own attribution class
    // rather than falling through build() to INVALID_PARAMETERS, whose class
    // is SOURCE_CONTRADICTION. Entry 22 filed "the source never stated its
    // dimension" as the source contradicting itself, and the cost of that is
    // not paid again here.
    if (!role) {
      return {
        reason: UNBOUND_REASON.PARAMETERS_NOT_IN_SOURCE,
        detail: "an animation is spoken of and the source does not say what varies between the frames · PCS does not assume it is time",
      };
    }
    if (stepsM && !rangeM && count === null) {
      return {
        reason: UNBOUND_REASON.INCOMPLETE_PARAMETERS,
        detail: `the source sweeps a range in ${stepsM[3]} steps · ${stepsM[3]} steps between two endpoints is ${stepsM[3]} frames or ${num(stepsM[3]) + 1}, and the source does not say which`,
      };
    }
    if (count === null) {
      return {
        reason: UNBOUND_REASON.PARAMETERS_NOT_IN_SOURCE,
        detail: "an animation is spoken of and the source states no number of frames",
      };
    }
    if (values && values.length !== count) {
      return {
        reason: UNBOUND_REASON.EXTRACTION_SHORT_OF_DECLARED,
        detail: `the source declares ${count} frames and ${values.length} parameter values were read out of it · which side lost them is not decidable here`,
      };
    }
    if (!statedOrder && !values) {
      return {
        reason: UNBOUND_REASON.PARAMETERS_NOT_IN_SOURCE,
        detail: storageOrderOnly
          ? "the frames are named by file and the source states no order · a file order is not a source order"
          : "the source gives a number of frames and no order among them · an order is a claim and PCS does not make this one",
      };
    }

    // The playback mapping always exists, because PCS is the one playing it.
    // What varies is whose it is. A source that states its own rate owns it;
    // otherwise PCS owns it and the card says so, because the integrity
    // failure this entry names is an *undisclosed* PCS representation, not a
    // disclosed one.
    const fpsM = /\b(\d+(?:\.\d+)?)\s*(?:fps|frames\s+per\s+second)\b/i.exec(chunk);
    const realTime = /\breal[-\s]?time\b|\bin\s+real\s+time\b|即時播放/i.test(chunk);
    const mappingKind = realTime ? MAPPING_KIND.PARAMETER_PROPORTIONAL : MAPPING_KIND.UNIFORM_FRAME;
    const mappingOwner = (fpsM || realTime) ? OWNER.SOURCE_EVIDENCE : OWNER.PCS_REPRESENTATION;
    const secondsPerFrame = fpsM ? 1 / num(fpsM[1]) : null;

    const periodicityStated = /\bperiodic\b|\bwith\s+period\b|\bperiod\s+T\b|週期性|具週期/i.test(chunk);
    const loopWord = /\bloops?\b|\brepeats?\b|\breplay\w*\b|循環|重播/i.test(chunk);
    const loop = periodicityStated ? LOOP_KIND.SOURCE_PERIODICITY
      : loopWord ? LOOP_KIND.UI_REPLAY : LOOP_KIND.NONE;

    // A sentence that reads a rate off the playback. Recorded on the card
    // rather than refused: the source said it, and what the card must not do
    // is let it pass as established.
    const dynamicsWord = /\bspeeds?\s+up\b|\baccelerat\w+|\bslows?\s+down\b|\bfaster\b|\bslower\b|\bspeeding\s+up\b|加速|減速/i.exec(chunk);
    const lawStated = /\bgoverned\s+by\b|\bobeys\b|\bequation\s+of\s+motion\b|\brate\s+law\b|\bd[A-Za-z]\s*\/\s*d[A-Za-z]\s*=/i.test(chunk);

    return {
      parameters: {
        frameCount: {
          value: count, unit: null, source: "EXPLICIT",
          text: `${count} frames · a frame set is not a sequence until something orders it`,
        },
        parameterRole: {
          value: role, unit: unitM ? unitM[0] : null, source: "EXPLICIT",
          text: role === PARAMETER_ROLE.TIME
            ? "the source varies time · it is one of eleven roles and was read, not assumed"
            : `the source varies ${role.toLowerCase().replace(/_/g, " ")} · playing it does not make it a clock`,
        },
        parameterValues: {
          value: values ? values.join(", ") : "NOT_LISTED",
          unit: unitM ? unitM[0] : null,
          source: values ? valuesSource : "UNSTATED_IN_SOURCE",
          text: values
            ? (valuesSource === "EXPLICIT"
              ? "the source lists the parameter values"
              : "the values follow from a range and a step count the source stated · derived, and marked as derived")
            : "the source states an order without listing the values · the order stands and the spacing is unknown",
        },
        orderSource: {
          value: statedOrder ? "SOURCE_STATED" : "SOURCE_PARAMETER_VALUES",
          unit: null, source: "EXPLICIT",
          text: statedOrder
            ? "the source states the order"
            : "the order follows from the parameter values the source gave",
        },
        playbackMapping: {
          value: mappingKind, unit: null,
          source: mappingOwner === OWNER.SOURCE_EVIDENCE ? "EXPLICIT" : "UNSTATED_IN_SOURCE",
          text: mappingOwner === OWNER.SOURCE_EVIDENCE
            ? `the source states its own playback rate · ${fpsM ? `${fpsM[1]} frames per second` : "real time"}`
            : "the source says nothing about playback · PCS plays one frame per step and this card says so",
        },
        playbackOwner: {
          // Its own row, for the same reason the schematic's (H) gives the
          // owner its own row: it is the distinguishing fact, not a footnote
          // on the kind. It is also what the figure key is built from, and
          // without it a 30 fps mapping the source stated and a uniform
          // mapping PCS chose were one figure, because both are UNIFORM_FRAME.
          value: mappingOwner, unit: null,
          source: mappingOwner === OWNER.SOURCE_EVIDENCE ? "EXPLICIT" : "UNSTATED_IN_SOURCE",
          text: mappingOwner === OWNER.SOURCE_EVIDENCE
            ? "the rate is the source's and is evidence"
            : "the rate is PCS's own representation · it is disclosed here rather than left quiet",
        },
        dynamics: {
          // In `parameters` rather than only on the card, because this is one
          // of the things that makes two otherwise identical declarations two
          // declarations — and because the figure key is built from these
          // values. Entry 19 lost a figure to a key that could not tell two
          // objects apart, and the cost is not paid a second time.
          value: dynamicsWord ? (lawStated ? "STATED_LAW" : "READ_OFF_THE_PLAYBACK") : "NONE",
          unit: null,
          source: dynamicsWord ? "EXPLICIT" : "UNSTATED_IN_SOURCE",
          text: !dynamicsWord
            ? "the source makes no claim about how fast anything happens"
            : lawStated
              ? "the source states a law · the rate is the source's claim and is answerable to it"
              : "a rate is read off the playback · the source said it and nothing establishes it",
        },
        loop: {
          value: loop, unit: null,
          source: periodicityStated ? "EXPLICIT" : "UNSTATED_IN_SOURCE",
          text: loop === LOOP_KIND.SOURCE_PERIODICITY
            ? "the source declares its own periodicity · the loop is evidence"
            : loop === LOOP_KIND.UI_REPLAY
              ? "a replay restarts the frames · it does not join the last to the first"
              : "nothing loops",
        },
      },
      center: null,
      extra: {
        animationParameterRole: role,
        animationFrameCount: count,
        animationMappingOwner: mappingOwner,
        animationLoop: loop,
        // Said on the card rather than thrown away, and said as not established.
        animationDynamicsClaimed: Boolean(dynamicsWord),
        animationDynamicsEstablished: Boolean(dynamicsWord) && lawStated,
      },
      build() {
        const p = animationParameter({
          symbol, role, values, unit: unitM ? unitM[0] : null,
        });
        if (p.status !== ANIMATION_STATUS.ANIMATION_VALID) throw new TypeError(p.detail || p.reason);
        const o = frameOrder({
          count, stated: statedOrder,
          parameterValues: values, storageOrderOnly,
        });
        if (o.status !== ANIMATION_STATUS.ANIMATION_VALID) throw new TypeError(o.detail || o.reason);
        const mp = playbackMapping({
          kind: mappingKind, owner: mappingOwner,
          secondsPerFrame, secondsPerUnit: realTime ? 1 : null,
        });
        if (mp.status !== ANIMATION_STATUS.ANIMATION_VALID) throw new TypeError(mp.detail || mp.reason);
        return Object.freeze({
          // The object's kind matches the primitive's name, as the scene
          // requires and the suite asserts.
          kind: "ANIMATION",
          status: ANIMATION_STATUS.ANIMATION_VALID,
          structureKind: "DISPLAY_EVOLUTION_DECLARATION",
          parameter: p,
          order: o,
          mapping: mp,
          frameCount: count,
          loop,
          periodicityStated,
          // The line this binder will not cross. ndAnimation() requires every
          // frame to be an admitted display state, and one sentence counting
          // its frames is not that admission. The declaration is complete and
          // the assembly is left to whichever entry drew the frames.
          assembled: false,
          framesAdmittedHere: false,
          assemblyNote: "the three records are read · the frames are admitted by the entry that draws them, not by this one",
          dynamicsClaimed: Boolean(dynamicsWord),
          dynamicsEstablished: Boolean(dynamicsWord) && lawStated,
        });
      },
    };
  },

  SLICE(chunk) {
    // Which coordinate is cut, and at what. A slice is a restriction, so the
    // reader's whole job is to find the condition the source stated and to
    // refuse rather than guess when it did not state one.
    const eqM = /\b([qxyzt]_?\d*|[a-z])\s*=\s*(-?\d+(?:\.\d+)?)/i.exec(chunk);
    const bandM = /\|\s*([qxyzt]_?\d*)\s*(?:−|-)\s*(-?\d+(?:\.\d+)?)\s*\|\s*(?:≤|<=)\s*(\d+(?:\.\d+)?)|\bwithin\s+(\d+(?:\.\d+)?)\s+of\s+([qxyzt]_?\d*)\s*=\s*(-?\d+(?:\.\d+)?)/i.exec(chunk);
    const freeM = /\b([A-Z])\s*\(\s*[x𝑥]\s*\)\s*=\s*(-?\d+(?:\.\d+)?)/.exec(chunk);
    const categoricalM = /\b([a-z][a-z_]{2,})\s*=\s*"([^"]+)"|\b([a-z][a-z_]{2,})\s*=\s*'([^']+)'/i.exec(chunk);

    // A slab that is collapsed to one value is a different object from a slab
    // whose records are all kept. The words that collapse it are the only
    // thing that tells them apart.
    const aggM = /\b(average[ds]?|averaging|mean|median|maximum|minimum|summed|collapsed)\b[^.。]{0,40}\b(?:over|across|within|through)\b|\b(?:over|across)\s+the\s+slab\b[^.。]{0,30}\b(average[ds]?|mean|median|max\w*|min\w*|sum\w*)\b/i.exec(chunk);
    const aggMethod = aggM
      ? (/median/i.test(aggM[0]) ? AGGREGATION_METHOD.MEDIAN
        : /max/i.test(aggM[0]) ? AGGREGATION_METHOD.MAX
          : /min/i.test(aggM[0]) ? AGGREGATION_METHOD.MIN
            : /sum/i.test(aggM[0]) ? AGGREGATION_METHOD.SUM
              : AGGREGATION_METHOD.MEAN)
      : null;

    // The dimension, by entry 21's rule: established or derived, never a
    // count of what the parser happened to read.
    const dimM = /\b(\d+)[-\s]dimensional\b|\bdim\s*[A-Za-z]*\s*=\s*(\d+)/i.exec(chunk);

    // Whose cut it is. A source that says it took one has taken one; PCS
    // choosing a display cut is not what a paper's sentence reports.
    const provenance = SLICE_PROVENANCE.SOURCE_DECLARED;

    let kind = null;
    let coordinate = null;
    let value = null;
    let thickness = 0;
    let expression = null;
    if (bandM) {
      kind = CONDITION_KIND.COORDINATE_EQUALITY;
      coordinate = (bandM[1] || bandM[5] || "").toLowerCase();
      value = num(bandM[2] ?? bandM[6]);
      thickness = num(bandM[3] ?? bandM[4]);
    } else if (freeM && freeM[1]) {
      kind = CONDITION_KIND.COORDINATE_FREE;
      expression = `${freeM[1]}(x) = ${freeM[2]}`;
    } else if (categoricalM) {
      kind = CONDITION_KIND.CATEGORICAL;
      coordinate = (categoricalM[1] || categoricalM[3] || "").toLowerCase();
      value = categoricalM[2] ?? categoricalM[4];
    } else if (eqM) {
      kind = CONDITION_KIND.COORDINATE_EQUALITY;
      coordinate = eqM[1].toLowerCase();
      value = num(eqM[2]);
    }

    // Pre-flight, so each refusal reaches the right attribution rather than
    // falling to INVALID_PARAMETERS, whose class is SOURCE_CONTRADICTION.
    if (!kind) {
      return {
        reason: UNBOUND_REASON.PARAMETERS_NOT_IN_SOURCE,
        detail: "a slice is spoken of and the source states no condition for it · PCS does not choose one on its behalf",
      };
    }
    if (kind !== CONDITION_KIND.COORDINATE_FREE && (value === null || value === undefined)) {
      return {
        reason: UNBOUND_REASON.INCOMPLETE_PARAMETERS,
        detail: `the source restricts ${coordinate} and does not say to what`,
      };
    }

    const conditionText = kind === CONDITION_KIND.COORDINATE_FREE
      ? expression
      : thickness > 0 ? `|${coordinate} − ${value}| ≤ ${thickness}` : `${coordinate} = ${value}`;

    return {
      // Keyed on what distinguishes one cut from another. Two slices of one
      // dataset share a dimension and are not the same restriction; a key
      // built from a count made a figure disappear at 19, and the cost is not
      // paid a fifth time.
      parameters: {
        condition: {
          value: conditionText,
          unit: null,
          source: "EXPLICIT",
          text: `the source restricts the object to ${conditionText}`,
        },
        thickness: {
          value: thickness === 0 ? "EXACT" : thickness,
          unit: null,
          source: thickness === 0 ? "EXPLICIT" : "EXPLICIT",
          text: thickness === 0
            ? "a cut at one value · zero thickness is legal and is not the same as being evaluable"
            : `a band of half-width ${thickness} · a thickness is not permission to average`,
        },
        aggregation: {
          value: aggMethod ?? "NONE",
          unit: null,
          source: aggMethod ? "EXPLICIT" : "UNSTATED_IN_SOURCE",
          text: aggMethod
            ? `the slab is collapsed by ${aggMethod} · that is a derived representation and a claim`
            : "every included record is kept as it stands · no value was synthesised",
        },
        sourceDimension: {
          value: dimM ? num(dimM[1] ?? dimM[2]) : "NOT_ESTABLISHED",
          unit: null,
          source: dimM ? "EXPLICIT" : "UNSTATED_IN_SOURCE",
          text: dimM
            ? `${num(dimM[1] ?? dimM[2])} source dimensions`
            : "no source dimension is established · a slice does not require one",
        },
      },
      center: null,
      extra: {
        sliceConditionKind: kind,
        sliceAggregates: Boolean(aggMethod),
        sliceThickness: thickness,
      },
      build() {
        const c = sliceCondition({
          kind,
          coordinate,
          coordinateAdmitted: kind !== CONDITION_KIND.COORDINATE_FREE,
          value,
          thickness,
          expression,
          // The source named the coordinate and gave it a value; what it did
          // not give is recorded below rather than used to refuse the cut.
          semanticsStated: true,
        });
        if (c.status !== SLICE_STATUS.SLICE_VALID) throw new TypeError(c.detail || c.reason);
        const s = ndSlice({
          sourceObject: { id: "SOURCE_OBJECT" },
          condition: c,
          provenance,
          aggregation: aggMethod ? { method: aggMethod } : null,
          declaredBy: "the source",
        });
        if (s.status !== SLICE_STATUS.SLICE_VALID) throw new TypeError(s.detail || s.reason);
        return Object.freeze({
          // The object's kind matches the primitive's name, as the scene
          // requires and the suite asserts.
          kind: "SLICE",
          status: SLICE_STATUS.SLICE_VALID,
          slice: s,
          sourceDimension: dimM ? num(dimM[1] ?? dimM[2]) : null,
          // Recorded rather than refused: a unit the source never gave is a
          // silence about the unit, not a reason to throw the cut away.
          unitStated: false,
        });
      },
    };
  },

  ND_PROJECTION(chunk) {
    // The dimension the source established, never a count of what the parser
    // happened to read. Entry 21's rule, and entry 22 depends on it: a
    // projection out of n dimensions cannot state its own loss without n.
    const explicitN = /\b(\d+)[-\s]dimensional\b|\bdim\s*[A-Za-z]*\s*=\s*(\d+)|\b(\d+)\s*(?:features|variables|coordinates)\b|≅\s*(?:ℝ|R)\s*\^?\s*(\d+)/i.exec(chunk);
    const n = explicitN
      ? num(explicitN[1] ?? explicitN[2] ?? explicitN[3] ?? explicitN[4])
      : null;

    // Which method, read from the words rather than assumed. The order
    // matters only in that "principal components" and "PCA" are one method.
    const method = /\bt-?SNE\b/i.test(chunk) ? PROJECTION_METHOD.TSNE
      : /\bUMAP\b/i.test(chunk) ? PROJECTION_METHOD.UMAP
        : /\bautoencoder\b/i.test(chunk) ? PROJECTION_METHOD.AUTOENCODER
          : /\bPCA\b|\bprincipal\s+components?\b|主成分/i.test(chunk) ? PROJECTION_METHOD.PCA
            : /\bMDS\b|\bmultidimensional\s+scaling\b/i.test(chunk) ? PROJECTION_METHOD.MDS
              : /\bprojection\s+matrix\b|\blinear\s+projection\b/i.test(chunk) ? PROJECTION_METHOD.LINEAR_MAP
                : /\bproject\w*\s+(?:onto|into|to)\b|投影/i.test(chunk) ? PROJECTION_METHOD.COORDINATE_SUBSET
                  : null;

    // A named selection: "onto (q2, q5, q7)" or "onto q1, q3 and q8". The
    // names are one-based in prose and zero-based in the record.
    const selectionM = /\b(?:onto|into|to)\s*\(?\s*((?:[qxe]_?\d+\s*(?:,|and|、|\s)\s*){1,}[qxe]_?\d+)\s*\)?/i.exec(chunk);
    const selection = selectionM
      ? [...selectionM[1].matchAll(/[qxe]_?(\d+)/gi)].map((m) => num(m[1]) - 1)
      : null;

    // A stated shape is not the matrix. "a 3×7 projection matrix" tells PCS
    // the map exists and nothing about what it does, so nothing is invented
    // to fill it — the entry has a place for exactly that.
    const shapeM = /\b(\d+)\s*[×x]\s*(\d+)\s+projection\s+matrix\b/i.exec(chunk);

    const seedM = /\b(?:seed|random[_\s]state)\s*(?:=|:|\s)\s*(\d+)/i.exec(chunk);
    const preM = /\b(centred|centered|standardi[sz]ed|z-?scored|normali[sz]ed|log[-\s]?transformed|unit\s+variance)\b/i.exec(chunk);
    const perplexityM = /\bperplexity\s*(?:=|:|\s+of\s+|\s)\s*(\d+)/i.exec(chunk);
    const neighboursM = /\bn_?neighbou?rs\s*(?:=|:|\s)\s*(\d+)/i.exec(chunk);

    // Whose projection it is, and the default matters. A method name in a
    // paper is the paper declaring what it did; PCS has not chosen anything
    // here, and a reading that quietly filed the source's own analysis as a
    // PCS display choice would misattribute it in the other direction.
    const provenance = method === PROJECTION_METHOD.COORDINATE_SUBSET
      || method === PROJECTION_METHOD.LINEAR_MAP
      ? PROJECTION_PROVENANCE.SOURCE_DECLARED
      : PROJECTION_PROVENANCE.PCS_DERIVED;

    const parameters = {};
    if (perplexityM || neighboursM) {
      parameters.hyperparameters = {
        ...(perplexityM ? { perplexity: num(perplexityM[1]) } : {}),
        ...(neighboursM ? { nNeighbors: num(neighboursM[1]) } : {}),
      };
    }
    if (method === PROJECTION_METHOD.PCA && /\bfirst\s+three\b|\bthree\s+components?\b|\bPC1\b/i.test(chunk)) {
      parameters.components = [1, 2, 3];
    }

    // Pre-flight, so that each refusal reaches the right attribution.
    //
    // Everything that fails inside build() is reported as INVALID_PARAMETERS,
    // whose attribution is SOURCE_CONTRADICTION. A source that simply did not
    // state its dimension would then be recorded as contradicting itself,
    // which is the exact mistake this dictionary exists to refuse. So the
    // silences and the gaps are named here, before build() is reached.
    if (!method) {
      return {
        reason: UNBOUND_REASON.INCOMPLETE_PARAMETERS,
        detail: "a projection is mentioned and no method is named; a projection without a method has no definition",
      };
    }
    if (n === null) {
      return {
        reason: UNBOUND_REASON.PARAMETERS_NOT_IN_SOURCE,
        detail: "the source states no dimension to project out of, so this projection cannot say what it discards · a count of coordinates is not a dimension",
      };
    }
    if (method === PROJECTION_METHOD.LINEAR_MAP && !shapeM) {
      return {
        reason: UNBOUND_REASON.INCOMPLETE_PARAMETERS,
        detail: "a linear projection is declared and neither its shape nor its entries are stated",
      };
    }
    if (method === PROJECTION_METHOD.LINEAR_MAP) {
      return {
        // The shape is stated and the entries are not. The map is declared,
        // incompletely — not contradicted, and not silent either.
        reason: UNBOUND_REASON.INCOMPLETE_PARAMETERS,
        detail: `the source declares a ${shapeM[1]}×${shapeM[2]} projection matrix and does not give its entries · a stated shape is not a matrix, and no entries are invented to fill it`,
      };
    }
    if (method === PROJECTION_METHOD.COORDINATE_SUBSET && !selection) {
      return {
        reason: UNBOUND_REASON.INCOMPLETE_PARAMETERS,
        detail: "a projection onto coordinates is declared and the coordinates are not named",
      };
    }

    return {
      // The figure key is built from these parameter *values*, so they have
      // to carry what distinguishes one projection from another. Two
      // projections of one dataset share a count and are not the same map;
      // keying on a count made a figure disappear in entry 19, and the
      // method, the dimension and the selection are all here so the cost is
      // not paid a fourth time.
      parameters: {
        method: {
          value: method || "NOT_NAMED",
          unit: null,
          source: method ? "EXPLICIT" : "UNSTATED_IN_SOURCE",
          text: method
            ? `the source names ${method} · the method is part of the projection's identity, not metadata`
            : "a projection is mentioned and no method is named",
        },
        sourceDimension: {
          value: n ?? "NOT_ESTABLISHED",
          unit: null,
          source: n ? "EXPLICIT" : "UNSTATED_IN_SOURCE",
          text: n
            ? `${n} source dimensions · n − rank of them will be invisible in the picture`
            : "no source dimension is established, so this projection cannot state what it discards",
        },
        selection: {
          value: selection ? selection.map((i) => i + 1).join(",") : shapeM ? `${shapeM[1]}x${shapeM[2]}` : "NOT_STATED",
          unit: null,
          source: selection || shapeM ? "EXPLICIT" : "UNSTATED_IN_SOURCE",
          text: selection
            ? `the source selects coordinates ${selection.map((i) => `q${i + 1}`).join(", ")} · a selection is not a preference`
            : shapeM
              ? `the source states a ${shapeM[1]}×${shapeM[2]} matrix and not its entries · a stated shape is not a matrix`
              : "no selection is stated",
        },
        provenance: {
          value: provenance,
          unit: null,
          source: "DERIVED",
          text: provenance === PROJECTION_PROVENANCE.SOURCE_DECLARED
            ? "the source declared this projection · PCS records the relation, never the projected geometry as source geometry"
            : "this is a derived transform and a representation, both of them PCS's",
        },
      },
      center: null,
      extra: {
        ndProjectionMethod: method,
        ndProjectionProvenance: provenance,
        ndProjectionSeedStated: Boolean(seedM),
      },
      build() {
        if (!method) {
          // A sentence matched the pattern and names no method. Nothing is
          // built: the alternative is PCS inventing a projection the source
          // did not declare.
          throw new TypeError("a projection is mentioned and no method is named");
        }
        const p = ndProjection({
          sourceDimension: n,
          provenance,
          method,
          selection,
          preprocessing: preM ? preM[1].toLowerCase() : null,
          seed: seedM ? num(seedM[1]) : null,
          parameters: Object.keys(parameters).length > 0 ? parameters : null,
          declaredBy: provenance === PROJECTION_PROVENANCE.SOURCE_DECLARED ? "the source" : null,
        });
        if (p.status !== PROJECTION_STATUS.PROJECTION_VALID) {
          throw new TypeError(p.detail || p.reason);
        }
        return Object.freeze({
          // The object's kind matches the primitive's name, as the scene
          // requires and the suite asserts.
          kind: "ND_PROJECTION",
          status: PROJECTION_STATUS.PROJECTION_VALID,
          projection: p,
          // Both axes travel together from here. The card shows the source's
          // attribution and PCS's own integrity side by side, because a
          // reader who sees only one of them learns the wrong thing from
          // every row where they disagree.
          integrity: representationIntegrity(p, {
            provenanceShown: true,
            lossShown: p.loss.disclosed === true,
            claimsMade: [],
          }),
          // A stated shape without entries, kept as the source's words and
          // not promoted to a matrix.
          declaredShape: shapeM ? Object.freeze([num(shapeM[1]), num(shapeM[2])]) : null,
        });
      },
    };
  },

  FIELD_4D(chunk) {
    // Positions the source wrote. A metric declaration is written the same way
    // and is not a position — the lesson entry 19 paid for.
    const domainText = chunk.replace(/\bdiag\s*\([^)]*\)/gi, " ");
    const positions = [...domainText.matchAll(new RegExp(quadruple, "g"))]
      .map((m) => [num(m[1]), num(m[3]), num(m[5]), num(m[7])]);

    const continuousM = /\bcontinuous\b|連續/i.test(chunk);
    const typeM = /\b(scalar|vector|tensor)\s+field\b/i.exec(chunk)
      || (/純量場/.test(chunk) ? [null, "scalar"] : /向量場/.test(chunk) ? [null, "vector"] : /張量場/.test(chunk) ? [null, "tensor"] : null);
    // Values are read from the clause that announces them, with any
    // parenthesised group removed first: a tuple written after the word
    // "values" is a position being restated, not a fifth value.
    const valuesM = /\bvalues?\s+(?:of\s+)?/i.exec(chunk);
    const valuesText = valuesM
      ? chunk.slice(valuesM.index + valuesM[0].length).split(/[.。;；]/)[0].replace(/\([^)]*\)/g, " ")
      : "";
    const values = [...valuesText.matchAll(/[-+−]?\d+(?:\.\d+)?/g)].map((m) => num(m[0]));

    if (!positions.length && !continuousM) {
      return {
        reason: UNBOUND_REASON.INCOMPLETE_PARAMETERS,
        detail: "a four-dimensional field is named and no domain is established for it to be defined on",
      };
    }
    if (!values.length) {
      return {
        reason: UNBOUND_REASON.INCOMPLETE_PARAMETERS,
        detail: positions.length
          ? `a four-dimensional field is named over ${positions.length} stated position${positions.length === 1 ? "" : "s"} and no values are written for it`
          : "a four-dimensional field is named and no values are written for it",
      };
    }
    if (positions.length && values.length !== positions.length) {
      return {
        reason: UNBOUND_REASON.INCOMPLETE_PARAMETERS,
        detail: `${positions.length} positions are stated and ${values.length} value${values.length === 1 ? " is" : "s are"} written for them`,
      };
    }

    // The renderer exists now: the text was sealed, the schematic settled over
    // three rounds, and the two things it owed — membership marks that assert
    // no extent, and three distinct marks for present, undefined and missing —
    // are implemented. So the figure is built rather than refused for want of
    // a picture.
    // A source that says its samples come from a continuous field has not
    // declared a finite domain — it has given a sample support on a domain
    // whose extent it never stated. Reading the written positions as the
    // domain would draw membership marks that say "the domain is these three
    // places", which is the very assertion those marks exist to avoid.
    const domainKind = continuousM || !positions.length
      ? DOMAIN_KIND.CONTINUOUS
      : DOMAIN_KIND.DISCRETE;
    const valueType = typeM ? typeM[1].toUpperCase() : VALUE_TYPE.UNTYPED;
    return {
      parameters: {
        domain: {
          value: positions, unit: null, source: "EXPLICIT",
          text: positions.map((v) => `(${v.join(", ")})`).join(", "),
        },
        values: {
          value: values, unit: null, source: "EXPLICIT",
          text: values.join(", "),
        },
        valueType: {
          value: valueType, unit: null,
          source: typeM ? "EXPLICIT" : "UNSTATED_IN_SOURCE",
          text: typeM
            ? `the source calls it a ${typeM[1].toLowerCase()} field`
            : "the source writes numbers and does not say what they are; arity is not type",
        },
        continuity: {
          value: continuousM ? "STATED" : "NOT_STATED", unit: null,
          source: continuousM ? "EXPLICIT" : "UNSTATED_IN_SOURCE",
          text: continuousM
            ? "the source says the field is continuous; this adds no mark, because it supplies no value between the samples"
            : "nothing between the stated positions was claimed",
        },
      },
      center: null,
      extra: {
        fieldDomainKind: domainKind,
        fieldValueType: valueType,
        continuityStated: continuousM,
      },
      build: () => {
        const samples = positions.map((pos, i) => {
          const st = pointState4D({
            stateId: `FIELD_${i}_${pos.join("_")}`,
            coordinates: pos.map((n, k) => coordinate({ index: k + 1, value: n })),
          });
          const sm = fieldSample({ at: st, value: values[i] });
          if (sm.status !== FIELD_4D_STATUS.FIELD_VALID) throw new TypeError(sm.detail || sm.reason);
          return sm;
        });
        const f = field4D({
          samples,
          fieldhood: { stated: true, evidence: "the source calls it a four-dimensional field" },
          domain: { kind: domainKind, size: positions.length },
          valueTypeClaim: typeM ? { stated: true, type: valueType, evidence: typeM[0] } : null,
          assignmentKind: ASSIGNMENT_KIND.SAMPLED,
          continuityStated: continuousM,
          label: `SOURCE_FIELD_${positions.map((v) => v.join("_")).join("__")}`,
        });
        if (f.status !== FIELD_4D_STATUS.FIELD_VALID) throw new TypeError(f.detail || f.reason);
        return f;
      },
    };
  },

  VECTOR_4D(chunk) {
    const q = new RegExp(quadruple).exec(chunk);
    const t3 = new RegExp(triple).exec(chunk);
    if (!q) {
      // Entry 18's spec parts company with entry 17 here. Seventeen calls a
      // sentence that declares four coordinates and writes three a source
      // contradiction; eighteen's spec calls the same shape SOURCE_INCOMPLETE.
      // The difference is recorded in the comparison note rather than settled
      // by whichever module was written last — 17 is frozen and is not touched.
      return t3
        ? { reason: UNBOUND_REASON.INCOMPLETE_PARAMETERS, detail: `a four-component vector is named and three components are written: ${t3[0].trim()}` }
        : { reason: UNBOUND_REASON.INCOMPLETE_PARAMETERS, detail: "a four-component vector is named and no components are written for it" };
    }
    const values = [num(q[1]), num(q[3]), num(q[5]), num(q[7])];
    const units = [q[2] ?? null, q[4] ?? null, q[6] ?? null, q[8] ?? null];

    // A metric is read only where the source declares one. Matching units are
    // not a declaration, and neither is the reader's convenience.
    const euclidean = /\bEuclidean\s+metric\b|\bg\s*=\s*diag\s*\(\s*1\s*,\s*1\s*,\s*1\s*,\s*1\s*\)|歐氏度規/i.test(chunk);
    const minkowski = /\bMinkowski\s+metric\b|\bg\s*=\s*diag\s*\(\s*-\s*1\s*,\s*1\s*,\s*1\s*,\s*1\s*\)|閔可夫斯基度規/i.test(chunk);
    // Two incompatible metrics do not make the components illegal. The
    // contradiction stops the metric and everything derived from it; the
    // vector the source wrote is still the vector the source wrote, and
    // answering with a blank frame would say otherwise.
    const metricContradiction = euclidean && minkowski;
    const metric = metricContradiction ? null : euclidean
      ? { diagonal: [1, 1, 1, 1], signature: SIGNATURE.POSITIVE_DEFINITE }
      : minkowski ? { diagonal: [-1, 1, 1, 1], signature: SIGNATURE.INDEFINITE } : null;

    // A tail the source gives. Without one the vector is free, and any tail the
    // picture later uses is the picture's own.
    const anchorM = new RegExp(String.raw`(?:anchored|applied|based)\s+at\s*${quadruple}`, "i").exec(chunk);
    const tail = anchorM ? [num(anchorM[1]), num(anchorM[3]), num(anchorM[5]), num(anchorM[7])] : null;

    // The renderer exists now: the schematic was drawn, compared against the
    // sealed text, three disagreements settled, and Alvin looked at the result
    // and passed it. So the figure is built rather than refused for want of a
    // picture.
    return {
      parameters: {
        components: { value: values, unit: units[0], source: "EXPLICIT", text: q[0].trim() },
        placement: {
          value: tail ? "SOURCE_ANCHORED" : "FREE",
          unit: null,
          source: tail ? "EXPLICIT" : "UNSTATED_IN_SOURCE",
          text: tail ? `anchored at (${tail.join(", ")})` : "the source does not place it; any drawn tail is the picture's",
        },
        metric: {
          value: metricContradiction ? "CONTRADICTORY" : metric ? (euclidean ? "EUCLIDEAN" : "MINKOWSKI") : "NOT_DECLARED",
          unit: null,
          source: metricContradiction ? "EXPLICIT" : metric ? "EXPLICIT" : "UNSTATED_IN_SOURCE",
          // The sentence a reader most needs: no metric is not a fault, it is
          // simply a vector that has components and no length.
          text: metricContradiction
            ? "the source declares two incompatible metrics; no norm, angle or metric classification is computed, and the components stand as written"
            : metric ? "declared by the source" : "no metric is declared, so this vector has components and no source norm",
        },
      },
      center: null,
      extra: {
        vectorKind: tail ? "SOURCE_ANCHORED" : "FREE",
        metricDeclared: !!metric,
        metricContradiction,
        sourceNormClaimed: false,
        representationProjection: Object.freeze({
          name: "P123",
          matrix: Object.freeze([[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0]]),
          shows: Object.freeze([1, 2, 3]),
          hides: 4,
          provenance: STATE_PROVENANCE.PCS_REPRESENTATION,
        }),
      },
      build: () => {
        const components = values.map((v, i) => {
          const c = vectorComponent({ index: i + 1, symbol: `v${i + 1}`, value: v, unit: units[i] });
          if (c.status !== VECTOR_4D_STATUS.VECTOR_VALID) throw new TypeError(c.detail || c.reason);
          return c;
        });
        const g = metric ? declaredMetric(metric) : null;
        if (g && g.status !== VECTOR_4D_STATUS.VECTOR_VALID) throw new TypeError(g.detail || g.reason);
        const v = vector4D({
          components,
          // The pattern matched on the word "vector"; that match is the
          // source's own statement and is what is passed as evidence here.
          vectorhood: { stated: true, evidence: q.input?.slice(0, 120) ?? "the source calls it a vector" },
          tail,
          metric: g,
          label: `SOURCE_VECTOR_${values.join("_")}`,
        });
        if (v.status !== VECTOR_4D_STATUS.VECTOR_VALID) throw new TypeError(v.detail || v.reason);
        return v;
      },
    };
  },

  POINT_STATE_4D(chunk) {
    const q = new RegExp(quadruple).exec(chunk);
    const t3 = new RegExp(triple).exec(chunk);
    if (!q) {
      // Declaring four and writing three is the source contradicting itself.
      // Writing none at all is only incompleteness.
      return t3
        ? { reason: UNBOUND_REASON.CONFLICTING_PARAMETERS, detail: `four coordinates are declared and three are written: ${t3[0].trim()}` }
        : { reason: UNBOUND_REASON.INCOMPLETE_PARAMETERS, detail: "a four-coordinate state is named and no coordinate values are written for it" };
    }
    const values = [num(q[1]), num(q[3]), num(q[5]), num(q[7])];
    // Units are read where the source attaches them and left null where it
    // does not. They are not an identity requirement.
    const units = [q[2] ?? null, q[4] ?? null, q[6] ?? null, q[8] ?? null];
    // Nothing said about the fourth coordinate stays UNKNOWN: q₄ is not time
    // because a picture would find time convenient.
    const saysTime = /\bfourth\s+coordinate\s+is\s+(?:the\s+)?time\b|\bq\s*4\s*=\s*t\b|第四(?:個)?座標(?:是|為)時間/i.test(chunk);
    const role = saysTime ? SEMANTIC_ROLE.TIME : SEMANTIC_ROLE.UNKNOWN;
    const claimsR4 = /\bpoint\s+of\s+(?:ℝ|R)\s*\^?\s*4\b|\bEuclidean\s+(?:ℝ|R)\s*\^?\s*4\b|歐氏\s*ℝ⁴/i.test(chunk);
    const homogeneous = units.every((u) => u === units[0]);
    if (claimsR4 && !homogeneous) {
      return {
        reason: UNBOUND_REASON.CONFLICTING_PARAMETERS,
        detail: `a Euclidean ℝ⁴ point needs one unit across all four coordinates; the source writes ${units.map((u) => u ?? "—").join(", ")} and claims ℝ⁴`,
      };
    }
    const spaceClass = claimsR4 ? SPACE_CLASS.EUCLIDEAN_R4_POINT : SPACE_CLASS.FOUR_COORDINATE_STATE;
    const frameM = /\b(?:in|the)\s+(world|body|inertial)\s+frame\b/i.exec(chunk);
    return {
      parameters: {
        coordinates: { value: values, unit: units[0], source: "EXPLICIT", text: q[0].trim() },
        fourthRole: { value: role, unit: null, source: saysTime ? "EXPLICIT" : "UNSTATED_IN_SOURCE", text: saysTime ? "stated as time" : "the source does not say" },
        identity: { value: spaceClass, unit: null, source: claimsR4 ? "EXPLICIT" : "FOUR_COORDINATES_ONLY", text: claimsR4 ? "claimed a point of ℝ⁴" : "four coordinates, no ℝ⁴ claim" },
      },
      center: null,
      extra: {
        fourthCoordinateRole: role,
        spaceClass,
        sourceProjection: null,
        // Entry 17 takes a declared 3×4 matrix, and a coordinate selection IS
        // one. Writing it out keeps the frozen contract intact and keeps the
        // choice attributable: it is this picture's, not the manuscript's.
        representationProjection: Object.freeze({
          name: "P123",
          matrix: Object.freeze([[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0]]),
          shows: Object.freeze([1, 2, 3]),
          hides: 4,
          provenance: STATE_PROVENANCE.PCS_REPRESENTATION,
        }),
      },
      build: () => {
        const coords = values.map((v, i) => {
          const c = coordinate({
            index: i + 1,
            symbol: `q${i + 1}`,
            value: v,
            unit: units[i],
            semanticRole: i === 3 ? role : SEMANTIC_ROLE.UNKNOWN,
            frame: frameM ? frameM[1].toUpperCase() : null,
          });
          if (c.status !== STATE_STATUS.STATE_VALID) throw new TypeError(c.detail || c.reason);
          return c;
        });
        const state = pointState4D({
          stateId: `SOURCE_STATE_${values.join("_")}`,
          coordinates: coords,
          frame: frameM ? frameM[1].toUpperCase() : null,
          spaceClass,
        });
        if (state.status !== STATE_STATUS.STATE_VALID) throw new TypeError(state.detail || state.reason);
        return state;
      },
    };
  },

  // Entry 16 stores a relation, not a shape: a set, its boundary, and which
  // of three states a point is in. f = 0 is a level set, and which side is
  // the interior is a declaration — f < 0 is a common convention, not a
  // universal one — so a source that does not say is refused in those words.
  REGION(chunk) {
    const shell = /\bshells?\b|殼/i.test(chunk);
    const ball = /\bballs?\b|\bsolid\s+spheres?\b|實心球/i.test(chunk);
    const declared = /\binterior\s+is\s+(?:declared|stated|taken)\b|\bthe\s+interior\s+is\b|內部(?:被)?(?:宣告|指定)/i.test(chunk);
    if (!shell && !ball) {
      return { reason: UNBOUND_REASON.PARAMETERS_NOT_IN_SOURCE, detail: "a region is named and the set it stands for is not written in a form this binder carries" };
    }
    if (!declared) {
      return {
        reason: UNBOUND_REASON.INCOMPLETE_PARAMETERS,
        detail: "f = 0 is a level set; which side is the interior is a declaration, and f < 0 is a common convention rather than a universal one — this source does not make it",
      };
    }
    const center = centerOf(chunk) || (new RegExp(String.raw`\bc\s*=\s*` + triple, "i").exec(chunk)
      ? (() => { const m = new RegExp(String.raw`\bc\s*=\s*` + triple, "i").exec(chunk); return { value: [num(m[1]), num(m[2]), num(m[3])], source: "EXPLICIT", text: m[0].trim() }; })()
      : null);
    const frameM = /\b(?:in|the)\s+(world|body|inertial)\s+frame\b/i.exec(chunk);
    const radii = [...chunk.matchAll(new RegExp(String.raw`(${NUM})\s*(?:<|≤|<=)\s*(?:‖|\|\||\|)`, "gi"))].map((m) => num(m[1]));
    const outer = [...chunk.matchAll(new RegExp(String.raw`(?:‖|\|\||\|)[^<≤]*(?:<|≤|<=)\s*(${NUM})`, "gi"))].map((m) => num(m[1]));
    const rIn = shell ? (radii[0] ?? first(chunk, [String.raw`\binner\s+radius${SEP}(${NUM})${UNIT}`])?.value ?? null) : 0;
    const rOut = shell
      ? (outer[0] ?? first(chunk, [String.raw`\bouter\s+radius${SEP}(${NUM})${UNIT}`])?.value ?? null)
      : (outer[0] ?? radiusOf(chunk)?.value ?? null);
    if (rOut == null || (shell && rIn == null)) {
      return { reason: UNBOUND_REASON.INCOMPLETE_PARAMETERS, detail: shell ? "a shell region needs both radii" : "a ball region needs its radius" };
    }
    if (shell && !(rOut > rIn)) {
      return { reason: UNBOUND_REASON.CONFLICTING_PARAMETERS, detail: `the shell's inner radius ${rIn} is not less than its outer radius ${rOut}` };
    }
    const c = center ? center.value : [0, 0, 0];
    const name = shell ? `SHELL_REGION` : `BALL_REGION`;
    // Strict inequalities put ∂Ω outside the set and non-strict ones put it
    // inside. The source writes which it means, so this is read, not chosen;
    // notation that says neither leaves it UNSPECIFIED.
    const strict = /(?:‖|\|\||\|)[^<≤]*<\s*[-−+]?\d/.test(chunk) || /\d\s*<\s*(?:‖|\|\||\|)/.test(chunk);
    const nonStrict = /(?:≤|<=)/.test(chunk);
    const membership = nonStrict ? BOUNDARY_MEMBERSHIP.INCLUDED : strict ? BOUNDARY_MEMBERSHIP.EXCLUDED : BOUNDARY_MEMBERSHIP.UNSPECIFIED;
    return {
      parameters: {
        set: { value: name, unit: null, source: "RECOGNISED_FORM", text: shell ? "spherical shell" : "ball" },
        ...(shell ? { innerRadius: { value: rIn, unit: null, source: "EXPLICIT", text: `${rIn}` } } : {}),
        radius: { value: rOut, unit: null, source: "EXPLICIT", text: `${rOut}` },
        interior: { value: "DECLARED_BY_THE_SOURCE", unit: null, source: "EXPLICIT", text: "the interior is declared" },
      },
      center,
      extra: { regionForm: name, declaredInterior: true, boundaryMembership: membership },
      build: (at) => {
        const ambient = ambientSpace({ dimension: 3, frame: frameM ? frameM[1].toUpperCase() : "WORLD", characteristicLength: rOut });
        if (ambient.status !== REGION_STATUS.REGION_VALID) throw new TypeError(ambient.detail || ambient.reason);
        const o = center ? at : c;
        // Distances, not squares. Entry 16's display band is a width in f's
        // own units, so a squared f makes |f| near ∂Ω far larger than the
        // band and the lattice never lands in it — the picture would then
        // claim to show samples near the boundary and show none.
        const d = (P) => Math.hypot(P[0] - o[0], P[1] - o[1], P[2] - o[2]);
        // Negative inside: for the shell, both walls must be cleared at once.
        const f = shell
          ? (P) => Math.max(rIn - d(P), d(P) - rOut)
          : (P) => d(P) - rOut;
        // Entry 16 uses the sign of f for which side, and ∇f only for the
        // narrower question of whether a point is too near ∂Ω to trust that
        // sign. Without a gradient the band is never evaluated, and the
        // picture would go on saying it shows samples near ∂Ω while showing
        // none — so the gradient is supplied rather than left out.
        const unit = (P) => { const L = d(P); return L > 0 ? [(P[0] - o[0]) / L, (P[1] - o[1]) / L, (P[2] - o[2]) / L] : null; };
        const gradient = shell
          ? (P) => { const u = unit(P); if (!u) return null; return rIn - d(P) >= d(P) - rOut ? u.map((c) => -c) : u; }
          : (P) => unit(P);
        const region = implicitRegion({
          f, gradient, ambient, name,
          interiorSide: INTERIOR_SIDE.NEGATIVE,
          boundaryMembership: membership,
        });
        if (region.status !== REGION_STATUS.REGION_VALID) throw new TypeError(region.detail || region.reason);
        return region;
      },
    };
  },

  // A trajectory is a path IN TIME. Entry 15 refuses a bare number as time —
  // that is a curve parameter, which is entry 07 — and refuses positions with
  // no spatial frame. Both refusals are carried here in the primitive's own
  // words rather than flattened into "a parameter is missing".
  TRAJECTORY(chunk) {
    const rhs = /=\s*(\([^()]*\))/.exec(chunk)?.[1] ?? null;
    const named = rhs ? TRAJECTORY_FORMS.find((f) => f.pattern.test(rhs)) : null;
    if (!named) {
      return rhs
        ? { reason: UNBOUND_REASON.REPRESENTATION_NOT_IN_DICTIONARY, detail: `${rhs} is not one of the trajectory forms this binder carries (${TRAJECTORY_FORMS.map((f) => f.name).join(", ")}); a formula is never compiled from the source's own text` }
        : { reason: UNBOUND_REASON.PARAMETERS_NOT_IN_SOURCE, detail: "a trajectory is named and no r(t) is written for it" };
    }
    const span = new RegExp(String.raw`\bt\s*(?:from|=)\s*(${NUM})\s*(?:to|…|\.\.\.|-|–)\s*(${NUM})${UNIT}`, "i").exec(chunk);
    if (!span) return { reason: UNBOUND_REASON.INCOMPLETE_PARAMETERS, detail: "a trajectory needs the time interval it runs over" };
    const unitM = new RegExp(String.raw`\b(seconds?|s|minutes?|min|hours?|h|days?|d|years?|yr)\b`, "i").exec(chunk);
    if (!unitM || !/\b(?:physical\s+time|time\s+in|in\s+(?:seconds?|minutes?|hours?|days?|years?))\b/i.test(chunk)) {
      return {
        reason: UNBOUND_REASON.INCOMPLETE_PARAMETERS,
        detail: "physical time must carry a unit; a bare number is a curve parameter, which is entry 07 — this source states neither a unit nor that its parameter is time",
      };
    }
    const frameM = /\b(?:in|the)\s+(world|body|inertial|barycentric|heliocentric|geocentric)\s+frame\b/i.exec(chunk);
    if (!frameM) {
      return { reason: UNBOUND_REASON.INCOMPLETE_PARAMETERS, detail: "positions without a spatial frame do not name any place; the source states no frame for this trajectory" };
    }
    const samplesM = first(chunk, [String.raw`\b(?:sampled\s+at\s+)?(${NUM})\s*(?:instants?|samples?|epochs?|points?)\b`]);
    const samples = samplesM ? Math.round(samplesM.value) : 128;
    const unit = unitM[1].toLowerCase();
    const frame = frameM[1].toUpperCase();
    return {
      parameters: {
        form: { value: named.name, unit: null, source: "RECOGNISED_FORM", text: rhs },
        interval: { value: [num(span[1]), num(span[2])], unit, source: "EXPLICIT", text: span[0].trim() },
        timeUnit: { value: unit, unit: null, source: "EXPLICIT", text: unitM[0] },
        frame: { value: frame, unit: null, source: "EXPLICIT", text: frameM[0].trim() },
        samples: { value: samples, unit: null, source: samplesM ? "EXPLICIT" : "CHOSEN_BY_THIS_PICTURE", text: samplesM ? samplesM.text : "128" },
      },
      center: null,
      extra: { trajectoryForm: named.name, sourceFormula: rhs },
      build: () => {
        const time = timeCoordinate({ unit });
        if (time.status === TRAJECTORY_STATUS.TRAJECTORY_REFUSED) throw new TypeError(time.detail || time.reason);
        const traj = analyticTrajectory({
          name: named.name, r: named.r, velocity: named.velocity, acceleration: named.acceleration,
          domain: [num(span[1]), num(span[2])], time, frame, samples,
        });
        if (traj.status === TRAJECTORY_STATUS.TRAJECTORY_REFUSED) throw new TypeError(traj.detail || traj.reason);
        return traj;
      },
    };
  },

  // An isosurface is a level set of a scalar field at a stated value, and
  // entry 14 will not extract one until the comparison and ambiguity policies
  // are declared — identical data resolves to different topology under
  // different policies. The source never states them, so this picture
  // declares them and the card says they are the picture's, not the paper's.
  ISOSURFACE(chunk) {
    const rhs = /=\s*([^,.;]+?)(?:\s+(?:at|on|over)\b|[,.;]|$)/.exec(chunk)?.[1]?.trim() ?? null;
    const named = rhs ? SCALAR_FORMS.find((f) => f.pattern.test(rhs)) : null;
    const iso = first(chunk, [String.raw`\b(?:isovalue|level|value)\s*(?:c\s*)?=?\s*(${NUM})`, String.raw`\bc\s*=\s*(${NUM})`]);
    if (!named) {
      return rhs
        ? { reason: UNBOUND_REASON.REPRESENTATION_NOT_IN_DICTIONARY, detail: `${rhs} is not one of the scalar forms this binder carries (${SCALAR_FORMS.map((f) => f.name).join(", ")}); a formula is never compiled from the source's own text` }
        : { reason: UNBOUND_REASON.PARAMETERS_NOT_IN_SOURCE, detail: "an isosurface is named and no scalar field is written for it" };
    }
    if (!iso) return { reason: UNBOUND_REASON.INCOMPLETE_PARAMETERS, detail: "an isosurface needs its isovalue; without one the surface is not identified, and a value chosen here would be this picture's level, not the paper's" };
    const box = new RegExp(String.raw`(${NUM})\s*(?:≤|<=|<)\s*[xyz](?:\s*,\s*[xyz])*\s*(?:≤|<=|<)\s*(${NUM})`, "i").exec(chunk);
    if (!box) return { reason: UNBOUND_REASON.INCOMPLETE_PARAMETERS, detail: "an isosurface needs the region it is extracted over; a grid count alone says how finely, not where" };
    const cells = timesTriple(chunk);
    const lo = num(box[1]), hi = num(box[2]);
    const counts = cells ? cells.values.map((n) => Math.max(2, Math.round(n))) : [16, 16, 16];
    return {
      parameters: {
        field: { value: named.name, unit: null, source: "RECOGNISED_FORM", text: rhs },
        isovalue: { value: iso.value, unit: iso.unit, source: "EXPLICIT", text: iso.text },
        grid: { value: counts, unit: null, source: cells ? "EXPLICIT" : "CHOSEN_BY_THIS_PICTURE", text: cells ? cells.text : "16 × 16 × 16" },
        region: { value: [lo, hi], unit: null, source: "EXPLICIT", text: box[0].trim() },
      },
      center: null,
      extra: {
        scalarForm: named.name,
        sourceFormula: rhs,
        // Declared here because entry 14 refuses to extract without them, and
        // recorded as this picture's declaration so nobody reads them as the
        // manuscript's.
        declaredByThePicture: Object.freeze({ comparison: ISO_COMPARISON.ABOVE, ambiguity: AMBIGUITY_POLICY.DIAGONAL_0_7 }),
      },
      build: () => {
        const domain = analyticDomain({
          contains: (P) => P.every((x) => x >= lo && x <= hi),
          bounds: [[lo, lo, lo], [hi, hi, hi]],
          name: `box ${lo} ≤ x, y, z ≤ ${hi}`,
        });
        if (domain.status !== FIELD_STATUS.FIELD_VALID) throw new TypeError(domain.detail || domain.reason);
        const field = analyticScalarField(domain, named.evaluator, { gradient: named.gradient, name: named.name, formula: rhs });
        if (field.status !== ISO_STATUS.ISO_VALID) throw new TypeError(field.detail || field.reason);
        const ls = levelSet(field, iso.value);
        if (ls.status !== ISO_STATUS.ISO_VALID) throw new TypeError(ls.detail || ls.reason);
        const ex = extract(ls, { counts, comparison: ISO_COMPARISON.ABOVE, ambiguity: AMBIGUITY_POLICY.DIAGONAL_0_7 });
        if (ex.status !== ISO_STATUS.ISO_VALID) throw new TypeError(ex.detail || ex.reason);
        return ex;
      },
    };
  },

  // A streamline is an integral curve OF something. The field it integrates
  // is named in another sentence, so the name is resolved against what this
  // source has already bound — and when it does not resolve, the refusal
  // says so instead of quietly integrating whichever field was handy.
  STREAMLINE(chunk, _name, context) {
    const named = /\b(?:of|for)\s+(?:the\s+(?:field|vector\s+field)\s+)?([A-Za-z])\b/.exec(chunk);
    const discrete = /\bsampled\s+only\s+at\s+grid\s+points\b|\bonly\s+at\s+(?:the\s+)?grid\s+points\b|只在格點/i.test(chunk);
    const noInterp = /\bno\s+interpolation\b|\bwithout\s+(?:a\s+|an\s+)?(?:declared\s+)?interpolation\b|未宣告內插|沒有(?:宣告)?內插/i.test(chunk);
    if (discrete || noInterp) {
      return {
        reason: UNBOUND_REASON.INCOMPLETE_PARAMETERS,
        detail: "the field is discrete and no reconstruction is declared; between the samples the field says nothing, and an integral curve cannot be drawn through what is not stated",
      };
    }
    if (!named) {
      return { reason: UNBOUND_REASON.UNRESOLVED_REFERENCE, detail: "the streamline does not name the field it integrates" };
    }
    const field = context?.byName?.get(named[1]);
    if (!field) {
      return { reason: UNBOUND_REASON.UNRESOLVED_REFERENCE, detail: `the field ${named[1]} is named here and is not bound anywhere in this source` };
    }
    const seed = new RegExp(String.raw`(?:seed(?:\s+point)?|from|starting\s+at)\s*(?:the\s+point\s*)?` + triple, "i").exec(chunk);
    if (!seed) return { reason: UNBOUND_REASON.INCOMPLETE_PARAMETERS, detail: "a streamline needs the point it is seeded from" };
    const stepM = first(chunk, [String.raw`\bstep(?:\s+size)?${SEP}(${NUM})${UNIT}`]);
    if (!stepM) return { reason: UNBOUND_REASON.INCOMPLETE_PARAMETERS, detail: "a streamline needs the step the source integrated with; a step chosen here would be this picture's number, not the paper's" };
    const stepsM = first(chunk, [String.raw`\b(?:at\s+most\s+|up\s+to\s+|maximum\s+of\s+)?(${NUM})\s*steps\b`]);
    const integrator = /\bRK4\b|Runge[-\s]?Kutta/i.test(chunk) ? INTEGRATOR.RK4 : /\bEuler\b/i.test(chunk) ? INTEGRATOR.EULER : null;
    if (!integrator) return { reason: UNBOUND_REASON.INCOMPLETE_PARAMETERS, detail: "a streamline needs the integrator the source used; the curve depends on it and it is not guessed" };
    const point = [num(seed[1]), num(seed[2]), num(seed[3])];
    const maxSteps = stepsM ? Math.round(stepsM.value) : 2000;
    return {
      parameters: {
        field: { value: named[1], unit: null, source: "RESOLVED_IN_SOURCE", text: named[0].trim() },
        seed: { value: point, unit: null, source: "EXPLICIT", text: seed[0].trim() },
        step: { value: stepM.value, unit: stepM.unit, source: "EXPLICIT", text: stepM.text },
        integrator: { value: integrator, unit: null, source: "EXPLICIT", text: integrator },
        ...(stepsM ? { maxSteps: { value: maxSteps, unit: null, source: "EXPLICIT", text: stepsM.text } } : {}),
      },
      center: null,
      extra: { integratesField: field.id ?? named[1], fieldForm: field.fieldForm ?? null },
      build: () => {
        const line = streamline(field.object, point, { integrator, step: stepM.value, maxSteps });
        if (line.status !== STREAMLINE_STATUS.STREAMLINE_VALID) throw new TypeError(line.detail || line.reason);
        return line;
      },
    };
  },

  // A source states a field as a formula. This binder never turns that text
  // into an executable evaluator: compiling a manuscript's own words into
  // running code is the same mistake as taking a control word out of an
  // uploaded document. It recognises a closed list of named forms instead,
  // supplies the evaluator itself, and keeps the source's formula as
  // provenance. Anything else is refused as this dictionary's limit.
  VECTOR_FIELD(chunk) {
    // The right-hand side only. A field written U(x, y, z) = … carries its own
    // argument list on the left, and matching a form against the whole chunk
    // read "U(x, y, z)" as the radial field (x, y, z) — the parameters of the
    // function mistaken for its value.
    const stated = /([A-Za-z]\s*\([^)]*\))?\s*=\s*(\([^()]*\))/.exec(chunk);
    const rhs = stated ? stated[2] : null;
    const formula = stated ? stated[0].trim() : null;
    const box = new RegExp(String.raw`(${NUM})\s*(?:≤|<=|<)\s*[xyz](?:\s*,\s*[xyz])*\s*(?:≤|<=|<)\s*(${NUM})`, "i").exec(chunk);
    const named = rhs ? FIELD_FORMS.find((f) => f.pattern.test(rhs)) : null;
    if (!named) {
      return rhs
        ? {
            reason: UNBOUND_REASON.REPRESENTATION_NOT_IN_DICTIONARY,
            detail: `${rhs} is not one of the forms this binder carries (${FIELD_FORMS.map((f) => f.name).join(", ")}); a formula is never compiled from the source's own text`,
          }
        : { reason: UNBOUND_REASON.PARAMETERS_NOT_IN_SOURCE, detail: "a vector field is named and no formula for it is written in the source" };
    }
    if (!box) {
      return { reason: UNBOUND_REASON.INCOMPLETE_PARAMETERS, detail: "a field needs the region it is defined on; the source states the formula and not the domain" };
    }
    const lo = num(box[1]), hi = num(box[2]);
    if (!(hi > lo)) return { reason: UNBOUND_REASON.INVALID_PARAMETERS, detail: `the stated box ${lo} … ${hi} is empty or inverted` };
    return {
      parameters: {
        form: { value: named.name, unit: null, source: "RECOGNISED_FORM", text: formula || named.name },
        box: { value: [lo, hi], unit: null, source: "EXPLICIT", text: box[0].trim() },
      },
      center: null,
      extra: { fieldForm: named.name, sourceFormula: formula, symbol: stated?.[1]?.match(/^\s*([A-Za-z])/)?.[1] ?? null },
      build: () => {
        const domain = analyticDomain({
          contains: (P) => P.every((x) => x >= lo && x <= hi),
          bounds: [[lo, lo, lo], [hi, hi, hi]],
          name: `box ${lo} ≤ x, y, z ≤ ${hi}`,
        });
        if (domain.status !== FIELD_STATUS.FIELD_VALID) throw new TypeError(domain.detail || domain.reason);
        const field = analyticField(domain, named.evaluator, { name: named.name, formula });
        if (field.status !== FIELD_STATUS.FIELD_VALID) throw new TypeError(field.detail || field.reason);
        return field;
      },
    };
  },

  // Entry 10 has two representations and they fail differently. An implicit
  // solid is a family and its numbers. A voxel solid IS its occupancy: a grid
  // without values is a container, and the values are what makes it a volume.
  SOLID(chunk) {
    const gridded = /\b(?:grid|cells?|spacing|voxels?|sampled)\b|格點|間距|體素/i.test(chunk);
    const ball = /\bballs?\b|實心球|\bsolid\s+spheres?\b/i.test(chunk);
    const shell = /\bshells?\b|殼/i.test(chunk);
    const box = /\bsolid\s+(?:cuboids?|boxe?s?)\b/i.test(chunk);
    const radius = radiusOf(chunk);
    if (radius?.conflict) return { reason: UNBOUND_REASON.CONFLICTING_PARAMETERS, detail: radius.conflict };
    const center = centerOf(chunk);

    if (shell) {
      const outer = first(chunk, [String.raw`\b(?:outer\s+radius)${SEP}(${NUM})${UNIT}`]) || radius;
      const inner = first(chunk, [String.raw`\b(?:inner\s+radius)${SEP}(${NUM})${UNIT}`]);
      if (!outer || !inner) return { reason: UNBOUND_REASON.INCOMPLETE_PARAMETERS, detail: "a shell needs both an outer and an inner radius" };
      return {
        parameters: { radius: { value: outer.value, unit: outer.unit, source: "EXPLICIT", text: outer.text }, innerRadius: { value: inner.value, unit: inner.unit, source: "EXPLICIT", text: inner.text } },
        center,
        extra: { solidFamily: "SHELL" },
        build: (at) => implicitSolid("SHELL", { center: at, radius: outer.value, innerRadius: inner.value }),
      };
    }
    if (ball) {
      if (!radius) return { reason: UNBOUND_REASON.PARAMETERS_NOT_IN_SOURCE, detail: "a ball is named and no radius is written in the source" };
      return {
        parameters: { radius: { value: radius.value, unit: radius.unit, source: radius.source, text: radius.text } },
        center,
        extra: { solidFamily: "BALL" },
        build: (at) => implicitSolid("BALL", { center: at, radius: radius.value }),
      };
    }
    if (box) {
      const t = timesTriple(chunk);
      if (!t) return { reason: UNBOUND_REASON.INCOMPLETE_PARAMETERS, detail: "a solid cuboid needs its three sizes" };
      return {
        parameters: { halfSizes: { value: t.values.map((x) => x / 2), unit: t.unit, source: "DERIVED_FROM_SIZES", text: t.text } },
        center,
        extra: { solidFamily: "CUBOID" },
        build: (at) => implicitSolid("CUBOID", { center: at, halfSizes: t.values.map((x) => x / 2) }),
      };
    }
    if (gridded) {
      return {
        reason: UNBOUND_REASON.PARAMETERS_NOT_IN_SOURCE,
        detail: "the grid is stated and the occupancy is not; a sampled volume is its values, and a grid without them is a container",
      };
    }
    return { reason: UNBOUND_REASON.PARAMETERS_NOT_IN_SOURCE, detail: "a volume is named but the source does not say which solid it is" };
  },

  // Entry 08 carries a fixed list of families. A source that states a surface
  // outside it is refused by representation, not by a missing number: the
  // limit is this dictionary's, and saying "no parameters" would hide that.
  SURFACE(chunk) {
    const graph = /\bz\s*=\s*f\s*\(\s*x\s*,\s*y\s*\)|\bgraph\s+of\b|\bz\s*=\s*[^,;]*\bx\b/i.test(chunk);
    const torus = /\btor(?:us|i)\b|環面/i.test(chunk);
    const mobius = /\bM(?:ö|o)bius\b|莫比烏斯/i.test(chunk);
    const patch = /\bplane\s+patch(?:es)?\b|平面片/i.test(chunk);
    if (!torus && !mobius && !patch) {
      return graph
        ? {
            reason: UNBOUND_REASON.REPRESENTATION_NOT_IN_DICTIONARY,
            detail: "a general graph z = f(x, y) is not one of entry 08's families (plane patch, sphere, cylinder, torus, Möbius, implicit sphere, implicit cone)",
          }
        : { reason: UNBOUND_REASON.PARAMETERS_NOT_IN_SOURCE, detail: "a surface is named but the source does not say which surface it is" };
    }
    const center = centerOf(chunk);
    const c = center ? center.value : [0, 0, 0];
    const numberNamed = (words) => first(chunk, [String.raw`\b(?:${words})(?:\s+of)?${SEP}(${NUM})${UNIT}`]);
    if (torus) {
      const major = numberNamed("major\\s+radius|outer\\s+radius|R");
      const minor = numberNamed("minor\\s+radius|tube\\s+radius|r");
      if (!major || !minor) {
        return { reason: UNBOUND_REASON.INCOMPLETE_PARAMETERS, detail: `a torus needs both radii; the source gives ${major ? "only the major" : minor ? "only the minor" : "neither"}` };
      }
      return {
        parameters: { majorRadius: { value: major.value, unit: major.unit, source: "EXPLICIT", text: major.text }, minorRadius: { value: minor.value, unit: minor.unit, source: "EXPLICIT", text: minor.text } },
        center,
        extra: { surfaceFamily: "TORUS" },
        build: (at) => parametricSurface("TORUS", { center: center ? at : c, majorRadius: major.value, minorRadius: minor.value }),
      };
    }
    if (mobius) {
      const radius = numberNamed("radius");
      const half = numberNamed("half-?width|halfWidth");
      if (!radius || !half) {
        return { reason: UNBOUND_REASON.INCOMPLETE_PARAMETERS, detail: "a Möbius band needs a radius and a half-width" };
      }
      return {
        parameters: { radius: { value: radius.value, unit: radius.unit, source: "EXPLICIT", text: radius.text }, halfWidth: { value: half.value, unit: half.unit, source: "EXPLICIT", text: half.text } },
        center,
        extra: { surfaceFamily: "MOBIUS" },
        build: (at) => parametricSurface("MOBIUS", { center: center ? at : c, radius: radius.value, halfWidth: half.value }),
      };
    }
    const w = numberNamed("half-?width|halfWidth"), h = numberNamed("half-?height|halfHeight");
    if (!w || !h) return { reason: UNBOUND_REASON.INCOMPLETE_PARAMETERS, detail: "a plane patch needs a half-width and a half-height" };
    return {
      parameters: { halfWidth: { value: w.value, unit: w.unit, source: "EXPLICIT", text: w.text }, halfHeight: { value: h.value, unit: h.unit, source: "EXPLICIT", text: h.text } },
      center,
      extra: { surfaceFamily: "PLANE_PATCH" },
      build: (at) => parametricSurface("PLANE_PATCH", { center: center ? at : c, halfWidth: w.value, halfHeight: h.value }),
    };
  },

  // A mesh is a vertex list and a face list, and the second is not optional:
  // vertices alone are a point set. Whether the result is closed, oriented or
  // watertight is measured from the faces, never taken from the prose.
  MESH(chunk) {
    const vAt = /\b(?:vertices|vertexes|points|頂點)\b/i.exec(chunk);
    const fAt = /\b(?:faces|triangles|facets|面|三角形)\b/i.exec(chunk);
    if (!vAt) return { reason: UNBOUND_REASON.PARAMETERS_NOT_IN_SOURCE, detail: "the mesh is named but no vertex is written in the source" };
    const vEnd = fAt && fAt.index > vAt.index ? fAt.index : chunk.length;
    const vertices = triplesIn(chunk.slice(vAt.index, vEnd));
    if (vertices.length === 0) return { reason: UNBOUND_REASON.PARAMETERS_NOT_IN_SOURCE, detail: "the vertex list is named but not written out" };
    if (!fAt || fAt.index < vAt.index) {
      return { reason: UNBOUND_REASON.INCOMPLETE_PARAMETERS, detail: `${vertices.length} vertices are written and no face is; a vertex list is a point set, not a mesh` };
    }
    const faces = triplesIn(chunk.slice(fAt.index)).map((f) => f.map((x) => x));
    if (faces.length === 0) return { reason: UNBOUND_REASON.INCOMPLETE_PARAMETERS, detail: "the face list is named but not written out" };
    return {
      parameters: {
        vertices: { value: vertices, unit: null, source: "EXPLICIT", text: `${vertices.length} vertices` },
        faces: { value: faces, unit: null, source: "EXPLICIT", text: `${faces.length} faces` },
      },
      center: null,
      extra: { frame: frameOf(chunk) },
      build: () => mesh(vertices, faces),
    };
  },

  // A vector's components are its identity; where it is applied is a second,
  // separate claim. A free vector has no place, and drawing it from the
  // origin is the picture's choice, never the source's statement.
  VECTOR(chunk) {
    const named = new RegExp(String.raw`(?:\b[a-zA-Z]\s*=\s*|\bcomponents${SEP}|\bis${SEP})?` + triple, "i").exec(chunk);
    if (!named) return { reason: UNBOUND_REASON.PARAMETERS_NOT_IN_SOURCE, detail: "the vector is named but its components are not written in the source" };
    const components = [num(named[1]), num(named[2]), num(named[3])];
    const applied = new RegExp(String.raw`(?:applied\s+at|at\s+the\s+point|acts?\s+at|作用(?:點|於))\s*(?:the\s+point\s*)?` + triple, "i").exec(chunk);
    const label = /\b([a-zA-Z])\s*=\s*\(/.exec(chunk)?.[1] ?? null;
    const unitMatch = new RegExp(String.raw`\b(nm|µm|um|mm|cm|km|m|units?)\b`, "i").exec(chunk);
    const unit = unitMatch ? unitMatch[1] : null;
    const point = applied ? [num(applied[1]), num(applied[2]), num(applied[3])] : null;
    // Entry 11's own rule: three numbers are components in a basis. A source
    // that does not name the frame has not stated a vector, and the frame it
    // does name may be one this picture cannot realise — which is a different
    // outcome from not having one.
    const frame = frameOf(chunk).coordinate_system;
    if (!frame) {
      return {
        reason: UNBOUND_REASON.INCOMPLETE_PARAMETERS,
        detail: "three numbers are components in a basis, not a vector — the source does not say which frame they are written in",
      };
    }
    const declared = frame === "WORLD" ? STANDARD_BASIS : abstractFrame(frame);
    const parameters = {
      components: { value: components, unit, source: "EXPLICIT", text: named[0].trim() },
      ...(point ? { appliedAt: { value: point, unit: null, source: "EXPLICIT", text: applied[0].trim() } } : {}),
    };
    return {
      parameters,
      // A bound vector is placed by its point of application, which is not a
      // centre; a free vector is placed by nothing at all.
      center: point ? { value: point, source: "POINT_OF_APPLICATION", text: applied[0].trim() } : null,
      extra: { vectorKind: point ? "BOUND_VECTOR" : "FREE_VECTOR", declaredFrame: frame },
      build: () => {
        const v = point ? boundVector(point, components, declared, { unit, label }) : freeVector(components, declared, { unit, label });
        if (v.status === VECTOR_STATUS.VECTOR_REFUSED) throw new TypeError(v.detail || v.reason);
        return v;
      },
    };
  },

  // A point cloud IS its points. A sentence that says how many there are and
  // how wide they spread states a summary, not a cloud: the positions are
  // absent, and 500 of them are not invented to make a figure appear.
  POINT_CLOUD(chunk) {
    const pts = triplesIn(chunk);
    const stated = /\b(\d+)\s*(?:samples?|points?|rows?)\b|(\d+)\s*(?:個)?(?:樣本|點)/i.exec(chunk);
    // A cloud is read from a list, and two is the fewest that reads as one.
    // A lone triple after "recorded at" names a place, not a member point,
    // and calling that a conflict would misname the refusal.
    if (pts.length < 2) {
      const claim = stated ? `${stated[1] || stated[2]} points are claimed, but ` : "";
      return {
        reason: UNBOUND_REASON.PARAMETERS_NOT_IN_SOURCE,
        detail: pts.length === 0
          ? `${claim}not one coordinate is written in the source; a cloud is its points`
          : `${claim}the single coordinate written reads as a location, not a list of points`,
      };
    }
    const claimed = stated ? Number(stated[1] || stated[2]) : null;
    if (claimed !== null && claimed !== pts.length) {
      // More written than claimed is the source's own contradiction: this
      // binder cannot invent a coordinate, so the extra ones were in the text.
      // Fewer written than claimed proves nothing about the source — the
      // reader may have stopped early, which is exactly what it used to do.
      return pts.length > claimed
        ? { reason: UNBOUND_REASON.CONFLICTING_PARAMETERS, detail: `the source claims ${claimed} points and writes ${pts.length}; a coordinate cannot be invented, so the text holds more than it declares` }
        : { reason: UNBOUND_REASON.EXTRACTION_SHORT_OF_DECLARED, detail: `${claimed} points are declared and ${pts.length} were read; whether the rest are absent from the source or were missed here is not settled, so neither side is blamed` };
    }
    return {
      parameters: { points: { value: pts, unit: null, source: "EXPLICIT", text: `${pts.length} coordinates written out` } },
      center: null,
      extra: { frame: frameOf(chunk) },
      build: () => pointCloud(pts),
    };
  },

  // A curve is an ordered list of positions. Two are the fewest that can be
  // ordered; one names a place, not a path.
  CURVE(chunk) {
    const pts = triplesIn(chunk);
    if (pts.length === 0) {
      return { reason: UNBOUND_REASON.PARAMETERS_NOT_IN_SOURCE, detail: "the curve is named but no point on it is written in the source" };
    }
    if (pts.length === 1) {
      return { reason: UNBOUND_REASON.INCOMPLETE_PARAMETERS, detail: "one point is written; a curve needs at least two, in order" };
    }
    const ordered = /\bin\s+that\s+order\b|\bordered\b|\bpasses?\s+through\b|\bthen\b|依序|按順序/i.test(chunk);
    return {
      parameters: { points: { value: pts, unit: null, source: "EXPLICIT", text: `${pts.length} ordered points` } },
      center: null,
      extra: {
        frame: frameOf(chunk),
        // Order is only recorded when the source states it. Written order is
        // not the same claim as declared order, and the difference is kept.
        order: ordered ? { by: "SOURCE_TEXT", declared_in: "the sentence that lists the points", range: [0, pts.length - 1], unit: null, time: false } : null,
      },
      build: () => polyline(pts),
    };
  },

  SPHERE(chunk) {
    const r = radiusOf(chunk);
    if (!r) return { reason: UNBOUND_REASON.PARAMETERS_NOT_IN_SOURCE };
    if (r.conflict) return { reason: UNBOUND_REASON.CONFLICTING_PARAMETERS, detail: r.conflict };
    return { parameters: { radius: r }, build: (center) => sphere({ center, radius: r.value }) };
  },
  ELLIPSOID(chunk) {
    const tuple = tupleAfter(chunk, String.raw`semi-?axes|semi-?axis\s+lengths|半軸`);
    let axes;
    if (tuple) axes = tuple.values.map((value) => ({ value, unit: null, source: "EXPLICIT", text: tuple.text }));
    else {
      const abc = abcAssignments(chunk);
      const found = ["a", "b", "c"].filter((k) => k in abc);
      if (found.length === 0) return { reason: UNBOUND_REASON.PARAMETERS_NOT_IN_SOURCE };
      if (found.length < 3) return { reason: UNBOUND_REASON.INCOMPLETE_PARAMETERS, detail: `only ${found.join(", ")} stated` };
      axes = ["a", "b", "c"].map((k) => ({ ...abc[k], source: "EXPLICIT" }));
    }
    return {
      parameters: { a: axes[0], b: axes[1], c: axes[2] },
      build: (center) => ellipsoid({ center, semiAxes: axes.map((x) => x.value) }),
    };
  },
  CUBOID(chunk, name) {
    const isCube = /\bcubes?\b|立方體|正方體/i.test(name);
    const t = tupleAfter(chunk, String.raw`dimensions|size|side\s+lengths|sides|尺寸|邊長`) || timesTriple(chunk);
    let sides;
    if (t) sides = t.values.map((value) => ({ value, unit: t.unit || null, source: "EXPLICIT", text: t.text }));
    else {
      const abc = abcAssignments(chunk);
      const found = ["a", "b", "c"].filter((k) => k in abc);
      if (found.length === 3) sides = ["a", "b", "c"].map((k) => ({ ...abc[k], source: "EXPLICIT" }));
      else if (isCube) {
        const s = first(chunk, SIDE) || (/\bunit\s+cube\b|單位立方/i.test(chunk) ? { value: 1, unit: null, text: "unit cube" } : null);
        if (!s) return { reason: UNBOUND_REASON.PARAMETERS_NOT_IN_SOURCE };
        const source = s.text === "unit cube" ? "DEFINITION_UNIT" : "EXPLICIT";
        sides = [0, 1, 2].map(() => ({ ...s, source }));
      } else if (found.length) return { reason: UNBOUND_REASON.INCOMPLETE_PARAMETERS, detail: `only ${found.join(", ")} stated` };
      else return { reason: UNBOUND_REASON.PARAMETERS_NOT_IN_SOURCE };
    }
    if (isCube && new Set(sides.map((s) => s.value)).size > 1) {
      return { reason: UNBOUND_REASON.CONFLICTING_PARAMETERS, detail: "called a cube but its sides differ" };
    }
    return {
      parameters: { a: sides[0], b: sides[1], c: sides[2] },
      build: (center) => cuboid({ center, size: sides.map((s) => s.value) }),
    };
  },
  CYLINDER(chunk) {
    const r = radiusOf(chunk), h = first(chunk, HEIGHT);
    if (r?.conflict) return { reason: UNBOUND_REASON.CONFLICTING_PARAMETERS, detail: r.conflict };
    if (!r && !h) return { reason: UNBOUND_REASON.PARAMETERS_NOT_IN_SOURCE };
    if (!r || !h) return { reason: UNBOUND_REASON.INCOMPLETE_PARAMETERS, detail: r ? "height not stated" : "radius not stated" };
    const height = { ...h, source: "EXPLICIT" };
    return {
      parameters: { radius: r, height },
      build: (center) => cylinder({ center, radius: r.value, height: h.value }),
    };
  },
};

/**
 * A cone's reference point, by role. "base centered at" names B and "apex /
 * vertex at" names V; both place the cone, with C derived. A bare "centered
 * at" names a point without saying which, and is reported as ambiguous.
 */
function coneReference(chunk) {
  const roleAt = (words) => {
    const m = new RegExp(String.raw`(?:${words})[^()\d]{0,24}${triple}`, "i").exec(chunk);
    return m ? { value: [num(m[1]), num(m[2]), num(m[3])], text: m[0].trim() } : null;
  };
  const base = roleAt(String.raw`\bbase\s+(?:is\s+)?cent(?:er|re)(?:ed|d)?|\bbase\s+cent(?:er|re)|底面?中心|底部中心`);
  const apex = roleAt(String.raw`\b(?:apex|vertex|tip)\b|頂點|錐頂`);
  if (base || apex) return { base, apex };
  const generic = centerOf(chunk);
  return generic ? { ambiguous: generic } : {};
}

READERS.CONE = function readCone(chunk) {
  const r = radiusOf(chunk), h = first(chunk, HEIGHT);
  if (r?.conflict) return { reason: UNBOUND_REASON.CONFLICTING_PARAMETERS, detail: r.conflict };
  if (!r && !h) return { reason: UNBOUND_REASON.PARAMETERS_NOT_IN_SOURCE };
  if (!r || !h) return { reason: UNBOUND_REASON.INCOMPLETE_PARAMETERS, detail: r ? "height not stated" : "radius not stated" };
  const height = { ...h, source: "EXPLICIT" };
  const ref = coneReference(chunk);
  let center = null, reference = null;
  if (ref.base && ref.apex) {
    const d = ref.apex.value.map((x, i) => x - ref.base.value[i]);
    if (Math.abs(d[0]) > 1e-9 || Math.abs(d[1]) > 1e-9 || Math.abs(d[2] - h.value) > 1e-9) {
      return { reason: UNBOUND_REASON.CONFLICTING_PARAMETERS, detail: "base centre and apex are not h apart along +z" };
    }
  }
  if (ref.base) center = { value: [ref.base.value[0], ref.base.value[1], ref.base.value[2] + h.value / 2], source: "DERIVED_FROM_BASE_CENTER", text: ref.base.text, from: ref.base.value };
  else if (ref.apex) center = { value: [ref.apex.value[0], ref.apex.value[1], ref.apex.value[2] - h.value / 2], source: "DERIVED_FROM_VERTEX", text: ref.apex.text, from: ref.apex.value };
  else if (ref.ambiguous) reference = { status: REFERENCE_STATUS.AMBIGUOUS_REFERENCE_POINT, value: ref.ambiguous.value, text: ref.ambiguous.text };
  return {
    parameters: { radius: r, height },
    center,
    reference,
    build: (c) => cone({ center: c, radius: r.value, height: h.value }),
  };
};

/**
 * A hard-wrapped paragraph is one sentence. Every line break inside one
 * becomes a space of the same width, so offsets into the result are offsets
 * into the source; a blank line stays a break. Without this a list of
 * coordinates that wraps loses its tail, and a cloud of nine points is read
 * as four.
 */
function unwrap(text) {
  // A markdown heading is the manuscript's own scaffolding, not a sentence the
  // source wrote about a shape. Left in, "## Four-component vectors" bound as a
  // figure and was refused for having no components — a card about a heading.
  // The line is blanked rather than deleted so every offset after it still
  // points where it did.
  const withoutHeadings = text.replace(/^[ \t]*#{1,6}[ \t].*$/gm, (line) => " ".repeat(line.length));
  return withoutHeadings.replace(/\n/g, (m, i) => (/\n[ \t]*$/.test(withoutHeadings.slice(0, i)) || /^[ \t]*\n/.test(withoutHeadings.slice(i + 1)) ? "\n" : " "));
}

/** Sentences, with their offsets. Decimal points do not end a sentence. */
function sentences(text) {
  const out = [];
  const flat = unwrap(text);
  // A semicolon joins clauses of one statement; it does not end it. Treating
  // it as a full stop cut "r(t) = …; t is physical time in seconds" in two and
  // the binder then reported the source as stating no unit — the same fault
  // as the line break, and the same rule: do not blame a source for a
  // statement this reader declined to finish reading.
  const re = /[^.。!?！？\n]+(?:\.(?=\d)[^.。!?！？\n]*)*[.。!?！？]?/g;
  for (const m of flat.matchAll(re)) if (m[0].trim()) out.push({ text: m[0], offset: m.index });
  return out;
}

/** Every shape name in a sentence, longest-pattern kinds first, overlaps removed. */
function mentions(sentence) {
  const found = [];
  // Higher-dimensional names are claimed first, so that "the three-sphere S³"
  // is never read as this dictionary's sphere.
  for (const kind of HIGHER_DIMENSIONAL) {
    for (const m of sentence.matchAll(kind.pattern)) {
      found.push({ primitive: kind.primitive, name: m[0], span: [m.index, m.index + m[0].length], higherDimensional: kind.of(m[0]) });
    }
  }
  for (const { primitive, pattern, oncePerSentence, mayOverlap } of SHAPES) {
    for (const m of sentence.matchAll(pattern)) {
      const span = [m.index, m.index + m[0].length];
      // Overlapping matches are dropped, because two readings of the *same
      // words* must not both produce a figure. But some entries describe two
      // different operations in one sentence, and one of the two patterns is
      // wide enough to cover the other's words. Those pairs declare each
      // other, and only each other: an undeclared overlap is still dropped.
      const clash = found.find((f) => span[0] < f.span[1] && f.span[0] < span[1]);
      if (clash && !(mayOverlap || []).includes(clash.primitive)
        && !((OVERLAP_ALLOWED[clash.primitive] || []).includes(primitive))) continue;
      if (oncePerSentence && found.some((f) => f.primitive === primitive)) continue;
      found.push({ primitive, name: m[0], span });
    }
  }
  const suppressed = new Set();
  for (const { primitive, suppresses } of SHAPES) {
    if (!suppresses || !found.some((f) => f.primitive === primitive)) continue;
    for (const p of suppresses) suppressed.add(p);
  }
  return found.filter((f) => !suppressed.has(f.primitive)).sort((a, b) => a.span[0] - b.span[0]);
}

const excerpt = (s) => { const t = s.replace(/\s+/g, " ").trim(); return t.length > 240 ? `${t.slice(0, 237)}…` : t; };



/**
 * A following sentence that continues the one before it about the same object.
 *
 * "Ω = … centred at c. Its interior is declared to be the shell material."
 * states one thing across two sentences, and a reader that stops at the full
 * stop reports the declaration as absent — the source's own words held against
 * it. The join is deliberately narrow, because the alternative is guessing:
 *
 *   the next sentence must open with an anaphor — Its, The … of it, 它的, 其
 *   the current sentence must name the primitive exactly once, so that the
 *     anaphor has one possible referent and not a choice
 *
 * Anything looser and the binder would be deciding which object a pronoun
 * means, which is not reading. Where the rule does not apply the attribute
 * stays unread, and the refusal says so.
 */
const ANAPHORIC_OPENING = /^\s*(?:its\b|it\s+is\b|the\s+\w+\s+of\s+it\b|它的|其(?![他它])|該)/i;

function continuationOf(sentenceList, index, primitive, sentenceText) {
  const next = sentenceList[index + 1];
  if (!next || !ANAPHORIC_OPENING.test(next.text)) return null;
  // Counted in the raw sentence, not in the collapsed mentions: a primitive
  // marked oncePerSentence reports one mention for two objects, and counting
  // those would make the ambiguity invisible at exactly the moment it matters.
  const entry = SHAPES.find((sh) => sh.primitive === primitive);
  if (!entry) return null;
  const occurrences = [...sentenceText.matchAll(entry.pattern)].length;
  return occurrences === 1 ? next.text : null;
}

/**
 * Which 4D states land on the same 3D point once the picture's projection is
 * applied. A property of the whole source rather than of any one statement,
 * so it is computed after every figure is bound.
 *
 * Two distinct states sharing a projected position is a fact about the
 * projection and never a reason to merge them — entry 17 says so in its own
 * words, and the card repeats them. The picture draws each state alone, so
 * without this a reader sees two cards and no hint that they occupy one point
 * on screen.
 */
function annotateProjectionCollisions(figures) {
  const states = figures.filter((f) => f.primitive === "POINT_STATE_4D" && f.object);
  if (states.length < 2) return;
  const P = linearProjection([[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0]], { name: "P123" });
  if (P.status !== STATE_STATUS.STATE_VALID) return;
  const report = projectionCollision(states.map((f) => f.object), (st) => project4D(st, P));
  if (report.status !== STATE_STATUS.STATE_VALID || !report.collision) return;
  const byId = new Map(states.map((f) => [f.object.stateId, f]));
  for (const group of report.groups) {
    if (group.count < 2) continue;
    for (const id of group.stateIds) {
      const f = byId.get(id);
      if (!f) continue;
      f.projectionCollision = Object.freeze({
        position: Object.freeze([...group.position]),
        sharesWith: Object.freeze(group.stateIds.filter((x) => x !== id)),
        merged: false,
        note: report.note,
      });
    }
  }
}

/**
 * Bind every shape a source names. Each mention reads its parameters from its
 * own stretch of the sentence — from the end of the previous shape name to
 * the start of the next — so two shapes in one sentence do not share numbers.
 */
export function bindSourcePrimitives(text) {
  const source = typeof text === "string" ? text : "";
  const bound = new Map();
  const unbound = new Map();
  // What the document has bound so far. One object may be defined by naming
  // another, and a name is resolved against what the source itself stated —
  // never against a guess.
  const context = { bound: [], byName: new Map() };

  const sentenceList = sentences(source);
  // A sentence read as a continuation is not read again on its own. "Its
  // interior is declared to be the shell material" carries the word shell,
  // and reading it twice produced a second figure the source never stated.
  const consumed = new Set();
  sentenceList.forEach((s, sentenceIndex) => {
    if (consumed.has(sentenceIndex)) return;
    const ms = mentions(s.text);
    ms.forEach((m, i) => {
      const from = i === 0 ? 0 : ms[i - 1].span[1];
      const to = i + 1 < ms.length ? ms[i + 1].span[0] : s.text.length;
      // A shape's numbers are the ones that FOLLOW its name. What sits before
      // it is read only when nothing follows — "the unit sphere" puts its
      // radius in front, while "a sphere of radius 1 … and a sphere of radius
      // 2" puts each shape's numbers after its own name. Reading the whole
      // stretch in written order gave the second sphere the first one's
      // radius and collapsed the two into one figure: one object wearing
      // another's numbers, which is the one thing this binder must not do.
      // The name stays attached to both stretches, because some readings need
      // the phrase whole: "the unit sphere" puts the radius in the word before
      // the name, and cutting the name off splits it.
      const after = s.text.slice(m.span[0], to);
      const before = `${s.text.slice(from, m.span[0])}${m.name}`;
      // Only an unambiguous anaphoric continuation is joined, judged per
      // mention: "its" is resolvable when the sentence names that primitive
      // exactly once, and not otherwise.
      const continuation = continuationOf(sentenceList, sentenceIndex, m.primitive, s.text);
      if (continuation) consumed.add(sentenceIndex + 1);
      const chunk = `${after} ${before}${continuation ? ` ${continuation}` : ""}`;
      const evidence = Object.freeze({ excerpt: excerpt(s.text), offset: s.offset + m.span[0], name: m.name });
      const read = m.higherDimensional
        ? {
            reason: UNBOUND_REASON.DIMENSION_MISMATCH,
            detail: `${m.name.trim()} is ${m.higherDimensional.intrinsic}-dimensional in ℝ^${m.higherDimensional.ambient}; this dictionary draws ${m.primitive.toLowerCase()}s in ℝ³ · ND_PROJECTION_REQUIRED`,
          }
        : READERS[m.primitive](chunk, m.name, context);

      const reject = (reason, detail = null) => {
        const key = `${m.primitive}|${reason}`;
        const prior = unbound.get(key);
        if (prior) prior.mentions += 1;
        else unbound.set(key, { primitive: m.primitive, status: BINDING_STATUS.UNBOUND, reason, attribution: attributionOf(reason), detail, evidence, mentions: 1 });
      };

      if (read.reason) { reject(read.reason, read.detail); return; }
      // A reader that resolves its own reference point (the cone) says so;
      // the others take the generic centre.
      const center = "center" in read ? read.center : centerOf(chunk);
      let object;
      try { object = read.build(center ? center.value : [0, 0, 0]); }
      catch (error) { reject(UNBOUND_REASON.INVALID_PARAMETERS, error.message); return; }

      const key = JSON.stringify([m.primitive, Object.values(read.parameters).map((p) => p.value), center?.value ?? null]);
      if (bound.has(key)) { bound.get(key).mentions += 1; return; }
      const figure = {
        primitive: m.primitive,
        status: center ? BINDING_STATUS.BOUND : BINDING_STATUS.BOUND_LOCAL_FRAME,
        reason: null,
        parameters: read.parameters,
        center: center ? { value: center.value, source: center.source, text: center.text, ...(center.from ? { from: center.from } : {}) } : null,
        reference: read.reference || null,
        object,
        ...(read.extra || {}),
        evidence,
        mentions: 1,
      };
      if (continuation) figure.attributeFromNextSentence = excerpt(continuation);
      bound.set(key, figure);
      context.bound.push(figure);
      if (figure.symbol) context.byName.set(figure.symbol, figure);
    });
  });

  const collected = [...bound.values(), ...unbound.values()];
  // After everything is bound, because a collision belongs to the document.
  annotateProjectionCollisions(collected);
  const figures = collected.map((f, i) => deepFreeze({ id: `primitive-${i + 1}`, ...f }));
  return deepFreeze({
    schema_version: PRIMITIVE_BINDING_VERSION,
    figures,
    counts: {
      bound: figures.filter((f) => f.status !== BINDING_STATUS.UNBOUND).length,
      unbound: figures.filter((f) => f.status === BINDING_STATUS.UNBOUND).length,
      // Split by whose finding it is, so a reader of someone else's paper can
      // tell a defect to report from a limit of ours, with the sum that must
      // equal the number classified.
      ...attributionSplit(figures),
    },
  });
}

function deepFreeze(o) {
  if (o && typeof o === "object" && !Object.isFrozen(o)) {
    Object.freeze(o);
    for (const v of Object.values(o)) deepFreeze(v);
  }
  return o;
}
