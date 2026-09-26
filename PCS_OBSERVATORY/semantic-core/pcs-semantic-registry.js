/**
 * pcs-semantic-registry.js — the Semantic Registry: which senses a word can
 * have, which of them are geometric, and which registered rules may represent
 * the rest.
 *
 * AUTHORITY (human decision D5): this registry is canonical PCS specification.
 * A model may propose entries; a runtime may not extend it. The object below is
 * deep-frozen and nothing exports a way to add to it. Every entry in this first
 * version was proposed by a model in Phase 3A and carries
 * review_status PROPOSED — it becomes canonical only when a person reviews it.
 *
 * DEFAULT DENY. Safety does not come from the non-geometric entries (nilpotent
 * cone, cylinder set, …): those only let PCS say "known, not geometric" instead
 * of "unknown". A phrase that is not here is UNKNOWN, and UNKNOWN never binds.
 */

import { SPHERE_SPEC, sphere } from "../pcs-primitive-sphere.js";
import { ELLIPSOID_SPEC, ellipsoid } from "../pcs-primitive-ellipsoid.js";
import { CUBOID_SPEC, cuboid } from "../pcs-primitive-cuboid.js";
import { CYLINDER_SPEC, cylinder } from "../pcs-primitive-cylinder.js";
import { CONE_SPEC, cone } from "../pcs-primitive-cone.js";
import { deepFreeze } from "./pcs-semantic-schema.js";

export const REGISTRY_VERSION = "pcs-semantic-registry-v4"; // 3B final: SURFACE ≠ SOLID (solid sphere → GEOM.BALL, solid ellipsoid); entries remain PROPOSED
const PROPOSED = "PROPOSED";            // proposed by a model (Phase 3A); awaiting human review

/**
 * The frozen primitives a sense may realize as, with their own declared
 * dimensions and constructors. Nothing here changes a primitive: the gate only
 * calls the frozen constructor to learn whether stated values are valid.
 */
export const PRIMITIVES = deepFreeze({
  SPHERE: { id: "3D.PRIMITIVE.SPHERE", dims: SPHERE_SPEC.dimensions, parameters: ["radius"], build: (p) => sphere({ radius: p.radius }) },
  ELLIPSOID: { id: "3D.PRIMITIVE.ELLIPSOID", dims: ELLIPSOID_SPEC.dimensions, parameters: ["semi_axes"], build: (p) => ellipsoid({ semiAxes: p.semi_axes }) },
  CUBOID: { id: "3D.PRIMITIVE.CUBOID", dims: CUBOID_SPEC.dimensions, parameters: ["sides"], build: (p) => cuboid({ size: p.sides }) },
  CYLINDER: { id: "3D.PRIMITIVE.CYLINDER", dims: CYLINDER_SPEC.dimensions, parameters: ["radius", "height"], build: (p) => cylinder({ radius: p.radius, height: p.height }) },
  CONE: { id: "3D.PRIMITIVE.CONE", dims: CONE_SPEC.dimensions, parameters: ["radius", "height"], build: (p) => cone({ radius: p.radius, height: p.height }) },
});

/**
 * Modifiers that change nothing about which object is meant. They never
 * establish a sense; "unit" additionally fixes a size (radius or side 1).
 */
export const NEUTRAL_MODIFIERS = deepFreeze(["unit", "given", "same", "first", "second", "third", "two", "three", "four", "several", "single", "other", "new"]);

/**
 * Geometric senses. `establishing` modifiers are the semantic context D1
 * requires; a bare head with only neutral modifiers is a candidate, not an
 * identity. Other context that establishes a geometric sense is decided in the
 * gate: a stated ambient Euclidean ℝ³ and stated coordinates in 3-space.
 */
/**
 * `symbol_schema` (Phase 3A.2, PROPOSED): the conventional symbols of the sense's parameters. It is
 * consulted ONLY for a referent whose geometric sense is already established by other evidence, and
 * only for an assignment attached to that referent, and never when the source defines the symbol
 * otherwise. It is not evidence for the sense (BARE_SYMBOL_ASSIGNMENT ≠ GEOMETRIC_IDENTITY). A tuple
 * entry [name, i] fills component i of a tuple parameter. Parameter DOMAINS (radius > 0, …) are not here:
 * they stay with the frozen primitive constructors.
 *
 * `dims` (Phase 3A.2): the intrinsic / ambient dimension the SENSE itself defines, and whether it is a
 * surface or a solid. Reported with basis SENSE, separately from a dimension the source states.
 */
const GEOMETRIC = [
  // 3B final: SURFACE ≠ SOLID. "solid" is not a context for a surface sense: it names the solid sense
  // (`solid_sense`). 01 Sphere and 02 Ellipsoid are surfaces (their own declared intrinsic dimension is 2).
  { id: "GEOM.SPHERE", head: "SPHERE", primitive: "SPHERE", establishing: ["geometric", "euclidean", "round"], solid_sense: "GEOM.BALL",
    zh: { "球面": "BARE" }, note: "The Euclidean round sphere: the surface S² = ∂B³ (01 Sphere is intrinsic 2). 3B decision E: 球體 is the solid and moved to GEOM.BALL.",
    symbol_schema: { r: "radius", d: "diameter" }, dims: { intrinsic: "2", ambient: "3", carrier: "SURFACE" } },
  { id: "GEOM.ELLIPSOID", head: "ELLIPSOID", primitive: "ELLIPSOID", establishing: ["geometric", "euclidean", "triaxial", "tri-axial"], solid_sense: "GEOM.SOLID_ELLIPSOID",
    zh: { "橢球": "BARE", "橢球面": "BARE" },
    symbol_schema: { a: ["semi_axes", 0], b: ["semi_axes", 1], c: ["semi_axes", 2] }, dims: { intrinsic: "2", ambient: "3", carrier: "SURFACE" } },
  { id: "GEOM.SOLID_ELLIPSOID", head: "SOLID_ELLIPSOID", primitive: null, establishing: ["solid"],
    zh: { "橢球體": "ESTABLISHING" },
    note: "The solid ellipsoid (3B final: SURFACE ≠ SOLID). No solid-ellipsoid primitive exists: NOT_IMPLEMENTED, never drawn as the 02 Ellipsoid surface.",
    symbol_schema: { a: ["semi_axes", 0], b: ["semi_axes", 1], c: ["semi_axes", 2] }, dims: { intrinsic: "3", ambient: "3", carrier: "SOLID" } },
  { id: "GEOM.CUBE", head: "CUBE", primitive: "CUBOID", equal_sides: true, establishing: ["solid", "geometric", "euclidean"],
    zh: { "立方體": "ESTABLISHING", "正方體": "ESTABLISHING" }, symbol_schema: { s: "side" } },
  { id: "GEOM.CUBOID", head: "CUBOID", primitive: "CUBOID", establishing: ["solid", "geometric", "euclidean", "rectangular"],
    zh: { "長方體": "ESTABLISHING" }, symbol_schema: { a: ["sides", 0], b: ["sides", 1], c: ["sides", 2] } },
  { id: "GEOM.BOX", head: "BOX", primitive: "CUBOID", establishing: ["rectangular"], requires_establishing: true,
    symbol_schema: { a: ["sides", 0], b: ["sides", 1], c: ["sides", 2] } },
  { id: "GEOM.CYLINDER", head: "CYLINDER", primitive: "CYLINDER", establishing: ["right", "circular", "solid", "geometric", "euclidean"],
    zh: { "圓柱": "ESTABLISHING", "圓柱體": "ESTABLISHING" }, symbol_schema: { r: "radius", h: "height", d: "diameter" } },
  { id: "GEOM.CONE", head: "CONE", primitive: "CONE", establishing: ["right", "circular", "solid", "geometric", "euclidean"],
    zh: { "圓錐": "ESTABLISHING", "圓錐體": "ESTABLISHING", "錐": "BARE" }, symbol_schema: { r: "radius", h: "height", d: "diameter" } },
  { id: "GEOM.BALL", head: "BALL", primitive: null, establishing: ["solid", "geometric", "euclidean", "closed", "open"],
    zh: { "球體": "ESTABLISHING" },
    note: "The solid B³. No ball primitive exists in the frozen dictionary: an established ball (球體, 三維球) is NOT_IMPLEMENTED, never drawn as the 01 Sphere surface (3B decision E).",
    symbol_schema: { r: "radius", d: "diameter" }, dims: { intrinsic: "3", ambient: "3", carrier: "SOLID" } },
];

/**
 * Registered non-geometric senses, by full phrase. `comparable` names the
 * primitive whose dimension it would be confused with, so a dimension error is
 * reported as one.
 */
const NON_GEOMETRIC = [
  { id: "ALG.NILPOTENT_CONE", phrases: ["nilpotent cone"], zh: ["冪零錐"], note: "An algebraic variety in a Lie algebra." },
  { id: "CONVEX.CONE", phrases: ["convex cone", "convex cones"], note: "A set closed under positive scaling; unbounded." },
  { id: "PHYS.LIGHT_CONE", phrases: ["light cone", "null cone", "causal cone"], zh: ["光錐"], note: "A causal structure in Lorentzian spacetime." },
  { id: "DG.TANGENT_CONE", phrases: ["tangent cone"] },
  { id: "TOP.HILBERT_CUBE", phrases: ["hilbert cube"], intrinsic: Infinity, comparable: "CUBOID", note: "An infinite product of intervals." },
  { id: "MEAS.CYLINDER_SET", phrases: ["cylinder set"], note: "A measure-theoretic set in a product space." },
  { id: "ARITH.CUBE_POWER", phrases: ["cube of"], note: "x³ — 'cube of <operand>'." },
  { id: "CX.RIEMANN_SPHERE", phrases: ["riemann sphere"], rules: ["REP.RIEMANN_SPHERE.UNIT_MODEL"], note: "ℂ ∪ {∞}, a complex manifold." },
  { id: "ASTRO.CELESTIAL_SPHERE", phrases: ["celestial sphere"], rules: ["REP.CELESTIAL_SPHERE.DIRECTIONS"], note: "A sphere of directions; its radius is conventional." },
  { id: "QI.BLOCH_SPHERE", phrases: ["bloch sphere"], rules: ["REP.BLOCH_SPHERE"], note: "The pure states of a qubit." },
  { id: "PHYS.SPHERE_OF_INFLUENCE", phrases: ["sphere of influence"], note: "A region of gravitational dominance." },
  { id: "DYN.PERIODIC_ORBIT", phrases: ["periodic orbit", "closed orbit"], rules: ["REP.SKETCH.CLOSED_ORBIT"] },
];

/** The k-sphere family, read from notation (S^k, k-sphere). Intrinsic k, ambient ≥ k + 1. */
const SPHERE_K = { id: "TOP.SPHERE_K", comparable: "SPHERE", rules: ["REP.TOPOLOGICAL_S2.ROUND_REPRESENTATIVE"], note: "A topological k-sphere: a homeomorphism class, no metric." };

/** Manifolds: which modifiers keep the sense, and which name properties the source states. */
const MANIFOLD = {
  id: "TOP.MANIFOLD", head: "MANIFOLD", rules: ["REP.SKETCH.MANIFOLD_CONTRACTING_LOOP"],
  modifiers: ["compact", "closed", "open", "smooth", "connected", "simply", "oriented", "orientable", "riemannian", "topological",
    "differentiable", "complete", "boundaryless"],
  properties: { "simply connected": "SIMPLY_CONNECTED", "connected": "CONNECTED", "compact": "COMPACT", "closed": "CLOSED" },
};

/**
 * Registered representation rules (human decision D3). A rule may represent a
 * sense it lists, requires what `requires` names to be STATED and AFFIRMED,
 * and is refused if the source NEGATES anything it `asserts`.
 */
const RULES = [
  { id: "REP.RIEMANN_SPHERE.UNIT_MODEL", primitive: "SPHERE", assumed: { radius: 1 },
    asserts: [], does_not_assert: ["a Euclidean object of physical size"], losses: ["the complex structure", "the point at infinity is drawn as an ordinary point"] },
  { id: "REP.CELESTIAL_SPHERE.DIRECTIONS", primitive: "SPHERE", assumed: { radius: 1 },
    asserts: [], does_not_assert: ["a radius", "distances"], losses: ["distances to objects are not represented"] },
  { id: "REP.BLOCH_SPHERE", primitive: "SPHERE", assumed: { radius: 1 },
    asserts: [], does_not_assert: ["a physical size"], losses: ["global phase", "mixed states lie inside and are not drawn"] },
  { id: "REP.TOPOLOGICAL_S2.ROUND_REPRESENTATIVE", primitive: "SPHERE", applies_when_k: 2, assumed: { radius: 1 },
    asserts: ["HOMEOMORPHIC_TO_S2"], does_not_assert: ["a metric", "a radius", "an embedding"], losses: ["any metric the source may have"] },
  { id: "REP.SKETCH.MANIFOLD_CONTRACTING_LOOP", primitive: "SKETCH:SURFACE_OUTLINE+CONTRACTING_LOOP", requires: ["SIMPLY_CONNECTED"],
    asserts: ["SIMPLY_CONNECTED"], does_not_assert: ["a proof of simple connectedness"], losses: ["dimension", "every other topological property"] },
  { id: "REP.SKETCH.CLOSED_ORBIT", primitive: "SKETCH:CLOSED_ORBIT", asserts: ["PERIODIC"], does_not_assert: ["a period", "a shape"], losses: ["the phase space it lives in"] },
];

/**
 * Phenomenon senses (Phase 3A.1). The phenomenon layer turns keywords into physical phenomenon
 * families ("rotation" → ROTATION, "singularity" → INSTABILITY). These entries recognise the
 * MATHEMATICAL use of such a word from its own phrase. They can only mark a family as not a
 * physical phenomenon; nothing here can make a family KNOWN physical — unmatched stays UNKNOWN.
 * Patterns are source strings (a frozen RegExp with /g would break), compiled where used.
 */
const PHENOMENON_SENSES = [
  { id: "MATH.ROTATION_TRANSFORMATION", family: "ROTATION", physical: false, phase: "3A.1",
    pattern: String.raw`\brotations?\s+(?:matrix|matrices|group|groups|operator|operators|representation|representations|transformation|transformations|map|maps)\b|\b(?:SO|SU|O)\s*\(\s*\d+\s*\)|\bspin[- ](?:1\/2|½|\d+)\b|\bspin(?:or)?\s+representations?\b`,
    note: "Rotation as a linear map or group element, not a physical motion." },
  { id: "MATH.SINGULARITY", family: "INSTABILITY", physical: false, phase: "3A.1",
    pattern: String.raw`\b(?:coordinate|removable|essential|isolated|conical|apparent)\s+singularit(?:y|ies)\b|\bsingular\s+(?:point|points|matrix|matrices|value|values|locus|set|cohomology|homology)\b|\bsingularit(?:y|ies)\s+(?:of|in)\s+the\s+(?:metric|function|map|curve|surface|variety|chart|coordinates)\b`,
    note: "A singularity of a function, chart or variety, not a physical instability." },
];

const withReview = (entry) => ({ ...entry, review_status: PROPOSED, proposed_by: entry.phase === "3A.1" ? "model (Phase 3A.1)" : "model (Phase 3A)" });

export const REGISTRY = deepFreeze({
  version: REGISTRY_VERSION,
  authority: "PCS_SPECIFICATION",
  review_status: PROPOSED,
  neutral_modifiers: NEUTRAL_MODIFIERS,
  geometric: GEOMETRIC.map(withReview),
  non_geometric: NON_GEOMETRIC.map(withReview),
  sphere_k: withReview(SPHERE_K),
  manifold: withReview(MANIFOLD),
  rules: RULES.map(withReview),
  phenomenon_senses: PHENOMENON_SENSES.map(withReview),
});

/** Length units the gate recognizes. Anything else is kept verbatim as UNRECOGNIZED. */
export const LENGTH_UNITS = deepFreeze({
  nm: "nm", "µm": "um", "μm": "um", um: "um", mm: "mm", cm: "cm", m: "m", km: "km",
  AU: "au", au: "au", pc: "pc", kpc: "kpc", Mpc: "Mpc", Gpc: "Gpc", ly: "ly",
  "light-year": "ly", "light-years": "ly", unit: "unit", units: "unit",
});

export const geometricSenseFor = (head, registry = REGISTRY) => registry.geometric.find((s) => s.head === head) ?? null;
export const ruleById = (id, registry = REGISTRY) => registry.rules.find((r) => r.id === id) ?? null;
export function nonGeometricByPhrase(phrase, registry = REGISTRY) {
  return registry.non_geometric.find((s) => s.phrases.includes(phrase) || (s.zh || []).includes(phrase)) ?? null;
}
