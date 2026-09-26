/**
 * pcs-semantic-gate.js — the one semantic admission contract.
 *
 * PHASE 3A: SHADOW ONLY. This gate is computed beside the production pipeline
 * and controls nothing. It is meant to become the single authority later; until
 * that cutover, the eight existing admission rules keep deciding what is drawn.
 *
 * Order, and why it is the order:
 *
 *   1. SEMANTIC IDENTITY  what the referent is: KNOWN | AMBIGUOUS | UNKNOWN
 *   2. IDENTITY BINDING   is the object itself a registered primitive?     DIRECT_BIND | NOT_BOUND
 *   3. REPRESENTATION     only if (2) did not bind: may a registered rule represent it?
 *   4. BUILDABILITY       only after (2) or (3) admitted something — never before (a light cone is not asked for a radius)
 *   5. PLACEMENT          only after (4): canonical primitive orientation is not source evidence (D8)
 *
 * Rules that decide (each can be ablated in tests with `ablate`):
 *
 *   FULL_PHRASE_SENSE      the sense belongs to the whole phrase; no head-noun fallback
 *   GEOMETRIC_CONTEXT      a shape word plus dimensions does not establish identity (D1)
 *   REFERENT_OVERRIDE      resolved referent semantics > a later bare-term match
 *   SCOPE                  supposition and negation are not assertions (D4)
 *   DIMENSION              intrinsic/ambient dimension must match the primitive's own
 *   RULE_CONTRADICTION     a representation the source contradicts is refused
 *   UNIT_IN_COMPARISON     1 m and 1 km are different values
 *   ORIENTATION_SEPARATION the +z of 05 Cone is placement, never a source constraint
 *   COMPATIBLE_PARAMETER   (3A.1, corrected D1) sphere + radius is geometric context; a bare term is not
 */

import {
  SEMANTIC_STATUS, SENSE_BASIS, IDENTITY_STATUS, REPRESENTATION_STATUS, BIND_REASON, BUILDABILITY, BUILD_REASON, PLACEMENT,
  CLAIM_KIND, ORIGIN, SCOPE, POLARITY, IDENTITY_PARAMETER_ORIGINS, deepFreeze,
} from "./pcs-semantic-schema.js";
import { REGISTRY, PRIMITIVES, geometricSenseFor, ruleById, nonGeometricByPhrase } from "./pcs-semantic-registry.js";
import { extractSemantics } from "./pcs-semantic-extract.js";

export const GATE_VERSION = "pcs-semantic-gate-v1";
export const GATE_MODE = "SHADOW";

const claimsOf = (referent, extraction) => referent.claim_ids.map((id) => extraction.claims.find((c) => c.id === id)).filter(Boolean);

/**
 * Geometric context for D1 (as corrected in Phase 3A.1).
 *
 *   ordinary geometric head + compatible geometric parameter relation, or other geometric context,
 *   + no conflicting specialised identity  →  geometric sense (identity-eligible)
 *
 * The parameter relation is the evidence, never its unit: "sphere of radius 1 m" and "sphere of
 * radius 1" establish the same sense. What does NOT count as a stated parameter relation:
 *   - a size fixed by the word "unit" (D7: "unit sphere" needs its ambient space),
 *   - a bare symbol read by convention ("r = 2" is a PCS_ASSUMPTION),
 *   - a negated parameter ("… cannot both be true").
 * Specialised semantics (modifier, compound, notation, resolved referent) are decided before this
 * and are never overridden by it.
 */
const COMPATIBLE_PARAMETERS = Object.freeze({
  SPHERE: ["radius", "diameter"], BALL: ["radius", "diameter"],
  CONE: ["radius", "diameter", "height"], CYLINDER: ["radius", "diameter", "height"],
  CUBE: ["side", "sides"], CUBOID: ["sides", "side"], ELLIPSOID: ["semi_axes"], BOX: [],
});

function contextFor(referent, claims) {
  const evidence = [];
  if (claims.some((c) => c.kind === CLAIM_KIND.RELATION && c.payload.property === "AMBIENT_R3" && c.polarity === POLARITY.AFFIRMED)) evidence.push("AMBIENT_R3_STATED");
  if (claims.some((c) => c.kind === CLAIM_KIND.POSITION && c.polarity === POLARITY.AFFIRMED)) evidence.push("COORDINATES_STATED");
  return evidence;
}

/** Parameter names the source relates to this referent, in a way that can establish a geometric sense. */
function statedParameterRelations(claims) {
  return new Set(claims.filter((c) => c.kind === CLAIM_KIND.PARAMETER && c.polarity === POLARITY.AFFIRMED
    && (c.origin === ORIGIN.STATED || (c.origin === ORIGIN.DERIVED && c.method !== "UNIT_MODIFIER"))).map((c) => c.payload.name));
}

/** The context for one head: shared context plus any compatible stated parameter relation. */
function headContext(head, context, relations, off) {
  if (off.has("COMPATIBLE_PARAMETER")) return context;
  const compatible = (COMPATIBLE_PARAMETERS[head] || []).filter((name) => relations.has(name));
  return [...context, ...compatible.map((name) => `COMPATIBLE_PARAMETER:${name}`)];
}

/** The sense one mention supports, on its own. */
function senseOfMention(mention, sharedContext, off, registry, relations = new Set()) {
  const context = headContext(mention.head, sharedContext, relations, off);
  const neutral = new Set(registry.neutral_modifiers);
  const mods = (mention.modifiers || []).filter((m) => !neutral.has(m));
  const all = mention.modifiers || [];

  // Notation: the k-sphere family. k = 2 with a sphere phrase is metric-or-topological, and needs context to be metric.
  if (mention.notation != null) {
    const k = mention.notation;
    if (mention.notationKind === "APPOSITIVE" && k === "2") {
      const geom = geometricSenseFor("SPHERE", registry);
      const establishing = mods.some((m) => geom.establishing.includes(m)) || context.length > 0;
      if (establishing) return { status: SEMANTIC_STATUS.KNOWN, sense: geom, basis: SENSE_BASIS.PHRASE };
      return { status: SEMANTIC_STATUS.AMBIGUOUS, candidates: [geom.id, registry.sphere_k.id], insufficient: true, basis: SENSE_BASIS.NOTATION };
    }
    return { status: SEMANTIC_STATUS.KNOWN, sense: registry.sphere_k, k, basis: SENSE_BASIS.NOTATION };
  }

  if (mention.lang === "zh") {
    const ng = nonGeometricByPhrase(mention.term, registry);
    if (ng) return { status: SEMANTIC_STATUS.KNOWN, sense: ng, basis: SENSE_BASIS.PHRASE };
    const geom = registry.geometric.find((s) => s.zh && mention.term in s.zh);
    if (!geom) return { status: SEMANTIC_STATUS.UNKNOWN, basis: SENSE_BASIS.NONE, detail: `"${mention.term}" is not in the registry` };
    const establishing = geom.zh[mention.term] === "ESTABLISHING" || context.length > 0 || off.has("GEOMETRIC_CONTEXT");
    return establishing ? { status: SEMANTIC_STATUS.KNOWN, sense: geom, basis: SENSE_BASIS.PHRASE }
      : { status: SEMANTIC_STATUS.AMBIGUOUS, candidates: [geom.id], insufficient: true, basis: SENSE_BASIS.NONE };
  }

  const head = mention.head;
  const singular = mention.term.split(" ").filter((w) => !(mention.modifiers || []).includes(w))[0];
  if (mention.compound) {
    const phrase = `${singular} ${mention.compound}`;
    const ng = nonGeometricByPhrase(phrase, registry) ?? (mention.compound.startsWith("of ") ? nonGeometricByPhrase(`${singular} of`, registry) : null);
    if (ng && !off.has("FULL_PHRASE_SENSE")) return { status: SEMANTIC_STATUS.KNOWN, sense: ng, basis: SENSE_BASIS.PHRASE };
    if (!off.has("FULL_PHRASE_SENSE")) return { status: SEMANTIC_STATUS.UNKNOWN, basis: SENSE_BASIS.NONE, detail: `"${mention.term}" is not in the registry` };
  }

  if (head === "MANIFOLD") {
    const allowed = new Set(registry.manifold.modifiers);
    const ok = mods.every((m) => allowed.has(m) || /-dimensional$/.test(m));
    return ok || off.has("FULL_PHRASE_SENSE") ? { status: SEMANTIC_STATUS.KNOWN, sense: registry.manifold, basis: SENSE_BASIS.PHRASE }
      : { status: SEMANTIC_STATUS.UNKNOWN, basis: SENSE_BASIS.NONE, detail: `"${mention.term}" is not in the registry` };
  }
  if (head === "ORBIT") {
    const ng = mods.length ? nonGeometricByPhrase(`${mods.join(" ")} orbit`, registry) : null;
    if (ng) return { status: SEMANTIC_STATUS.KNOWN, sense: ng, basis: SENSE_BASIS.PHRASE };
    return mods.length ? { status: SEMANTIC_STATUS.UNKNOWN, basis: SENSE_BASIS.NONE, detail: `"${mention.term}" is not in the registry` }
      : { status: SEMANTIC_STATUS.AMBIGUOUS, candidates: ["DYN.PERIODIC_ORBIT", "GROUP.ORBIT"], basis: SENSE_BASIS.NONE };
  }

  const geom = geometricSenseFor(head, registry);
  if (!geom) return { status: SEMANTIC_STATUS.UNKNOWN, basis: SENSE_BASIS.NONE };
  const nonEstablishing = mods.filter((m) => !geom.establishing.includes(m));
  if (nonEstablishing.length && !off.has("FULL_PHRASE_SENSE")) {
    const ng = nonGeometricByPhrase(`${nonEstablishing.join(" ")} ${singular}`, registry)
      ?? nonGeometricByPhrase(`${mods.join(" ")} ${singular}`, registry)
      ?? nonGeometricByPhrase(`${all.join(" ")} ${singular}`, registry);
    if (ng) return { status: SEMANTIC_STATUS.KNOWN, sense: ng, basis: SENSE_BASIS.PHRASE };
    return { status: SEMANTIC_STATUS.UNKNOWN, basis: SENSE_BASIS.NONE, detail: `"${mention.term}" is not in the registry; the bare head is never a fallback` };
  }
  const establishingMod = mods.some((m) => geom.establishing.includes(m));
  if (establishingMod || context.length || off.has("GEOMETRIC_CONTEXT")) {
    return { status: SEMANTIC_STATUS.KNOWN, sense: geom, basis: SENSE_BASIS.PHRASE, context: establishingMod ? ["ESTABLISHING_MODIFIER", ...context] : context };
  }
  const alternatives = registry.non_geometric.filter((s) => s.phrases.some((p) => p.endsWith(` ${singular}`) || p.startsWith(`${singular} `))).map((s) => s.id);
  return { status: SEMANTIC_STATUS.AMBIGUOUS, candidates: [geom.id, ...alternatives], insufficient: true, basis: SENSE_BASIS.NONE,
    detail: "a shape word, with or without dimensions, does not establish a geometric object (D1)" };
}

/** The referent's sense: sense-bearing mentions first; later bare mentions do not reinterpret it. */
function senseOfReferent(referent, claims, off, registry) {
  const context = contextFor(referent, claims);
  const mentions = referent.mentions.filter((m) => m.head || m.notation != null);
  const affirmed = mentions.filter((m) => m.polarity !== POLARITY.NEGATED || off.has("SCOPE"));
  if (!affirmed.length) {
    return { status: SEMANTIC_STATUS.UNKNOWN, basis: SENSE_BASIS.NONE, negated_only: mentions.length > 0,
      detail: mentions.length ? "the source only says what this is not" : "no sense-bearing mention" };
  }
  const bare = (m) => m.lang === "en" && !m.compound && m.notation == null && !(m.modifiers || []).some((x) => !registry.neutral_modifiers.includes(x));
  const defining = affirmed.filter((m) => m.via === "DEFINITION" || m.via === "COPULA" || !bare(m));
  let considered;
  if (off.has("REFERENT_OVERRIDE")) {
    considered = [affirmed[affirmed.length - 1]];     // the old behaviour: the local mention decides
  } else {
    considered = defining.length ? defining : [affirmed[0]];
    // A later bare mention that names a different head is a conflict, not a reinterpretation.
    const heads = new Set(considered.map((m) => m.head));
    for (const m of affirmed) if (bare(m) && !heads.has(m.head) && considered.length) considered = [...considered, m];
  }
  const relations = statedParameterRelations(claims);
  const results = considered.map((m) => ({ mention: m, ...senseOfMention(m, context, off, registry, relations) }));
  const known = results.filter((r) => r.status === SEMANTIC_STATUS.KNOWN);
  const ids = new Set(known.map((r) => r.sense.id));
  if (ids.size > 1) {
    return { status: SEMANTIC_STATUS.AMBIGUOUS, candidates: [...ids], basis: SENSE_BASIS.SOURCE_DEFINITION, conflict: true,
      detail: "the source states more than one kind for this object" };
  }
  const first = results.find((r) => r.status === SEMANTIC_STATUS.KNOWN) ?? results[0];
  const basis = first.status === SEMANTIC_STATUS.KNOWN && ["DEFINITION", "COPULA"].includes(first.mention.via) ? SENSE_BASIS.SOURCE_DEFINITION : first.basis;
  return { ...first, basis, context: first.context ?? context };
}

const affirmedParams = (claims) => claims.filter((c) => c.kind === CLAIM_KIND.PARAMETER && c.polarity === POLARITY.AFFIRMED);

function primitiveFor(sense) {
  return sense?.primitive ? PRIMITIVES[sense.primitive] : null;
}

/** Stated or derived values of one parameter, as distinct facts. */
function factsFor(name, params, off) {
  const out = [];
  for (const c of params) {
    if (c.payload.name !== name || !IDENTITY_PARAMETER_ORIGINS.includes(c.origin)) continue;
    const key = JSON.stringify([c.payload.value, off.has("UNIT_IN_COMPARISON") ? null : c.payload.unit_text]);
    if (!out.some((f) => f.key === key)) out.push({ key, claim: c });
  }
  // radius from diameter is derived, and compared as a radius
  if (name === "radius") {
    for (const c of params) {
      if (c.payload.name !== "diameter" || !IDENTITY_PARAMETER_ORIGINS.includes(c.origin)) continue;
      const value = c.payload.value / 2;
      const key = JSON.stringify([value, off.has("UNIT_IN_COMPARISON") ? null : c.payload.unit_text]);
      if (!out.some((f) => f.key === key)) out.push({ key, claim: c, derived: { value, method: "DIAMETER_HALF", inputs: [c.id] } });
    }
  }
  return out;
}

function buildability(sense, claims, positions, off) {
  const prim = primitiveFor(sense);
  const reasons = [];
  const used = {};
  const params = affirmedParams(claims);
  const units = new Set();
  const need = prim.parameters;
  const values = {};
  for (const name of need) {
    if (name === "sides") {
      const tuple = factsFor("sides", params, off);
      const side = factsFor("side", params, off);
      if (tuple.length > 1 || side.length > 1) reasons.push(BUILD_REASON.CONFLICTING_PARAMETERS);
      else if (tuple.length) { values.sides = tuple[0].claim.payload.value; used.sides = tuple[0]; }
      else if (side.length) { const s = side[0].claim.payload.value; values.sides = [s, s, s]; used.sides = side[0]; }
      else reasons.push(BUILD_REASON.MISSING_PARAMETER);
      if (sense.equal_sides && values.sides && new Set(values.sides).size > 1) reasons.push(BUILD_REASON.CONFLICTING_PARAMETERS);
      continue;
    }
    const facts = factsFor(name, params, off);
    if (!facts.length) { reasons.push(BUILD_REASON.MISSING_PARAMETER); continue; }
    const byUnit = new Set(facts.map((f) => f.claim.payload.unit_text));
    if (facts.length > 1) reasons.push(byUnit.size > 1 && !off.has("UNIT_IN_COMPARISON") ? BUILD_REASON.UNIT_INCONSISTENT : BUILD_REASON.CONFLICTING_PARAMETERS);
    const f = facts[0];
    values[name] = f.derived ? f.derived.value : f.claim.payload.value;
    used[name] = f;
    if (f.claim.payload.unit_text) units.add(f.claim.payload.unit_text);
  }
  if (units.size > 1 && !off.has("UNIT_IN_COMPARISON")) reasons.push(BUILD_REASON.UNIT_INCONSISTENT);
  // A cone whose base and apex are both stated: they must be h apart. The direction is placement, not a constraint.
  if (sense.primitive === "CONE" && positions.BASE_CENTER && positions.APEX && Number.isFinite(values.height)) {
    const axis = positions.APEX.map((x, i) => x - positions.BASE_CENTER[i]);
    const length = Math.hypot(...axis);
    if (Math.abs(length - values.height) > 1e-9 * Math.max(1, values.height)) reasons.push(BUILD_REASON.CONFLICTING_PARAMETERS);
    if (off.has("ORIENTATION_SEPARATION") && (Math.abs(axis[0]) > 1e-9 || Math.abs(axis[1]) > 1e-9)) reasons.push(BUILD_REASON.CONFLICTING_PARAMETERS);
  }
  if (!reasons.length) {
    try { prim.build(values); } catch { reasons.push(BUILD_REASON.INVALID_PARAMETERS); }
  }
  return {
    status: reasons.length ? BUILDABILITY.NOT_BUILDABLE : BUILDABILITY.BUILDABLE,
    reasons: [...new Set(reasons)],
    values,
    parameters_used: Object.entries(used).map(([name, f]) => ({ name, value: values[name], unit_text: f.claim.payload.unit_text,
      origin: f.derived ? ORIGIN.DERIVED : f.claim.origin, method: f.derived?.method ?? f.claim.method ?? null, claim_id: f.claim.id })),
  };
}

function positionsOf(claims) {
  const out = {};
  for (const c of claims) if (c.kind === CLAIM_KIND.POSITION && c.polarity === POLARITY.AFFIRMED && !out[c.payload.role]) out[c.payload.role] = c.payload.value;
  return out;
}

function placement(sense, positions) {
  const assumptions = [];
  if (sense.primitive === "CONE") {
    if (positions.BASE_CENTER && positions.APEX) {
      const axis = positions.APEX.map((x, i) => x - positions.BASE_CENTER[i]);
      const n = Math.hypot(...axis);
      const unit = axis.map((x) => x / n);
      const alongZ = Math.abs(unit[0]) < 1e-9 && Math.abs(unit[1]) < 1e-9 && unit[2] > 0;
      return { status: alongZ ? PLACEMENT.PLACED : PLACEMENT.ROTATION_REQUIRED, source_axis: unit, canonical_axis: [0, 0, 1], assumptions };
    }
    if (positions.BASE_CENTER || positions.APEX) {
      assumptions.push({ what: "axis orientation", value: [0, 0, 1], origin: ORIGIN.PCS_ASSUMPTION, why: "the source gives one reference point and no axis; 05 Cone's canonical +z is assumed and said so" });
      return { status: PLACEMENT.PLACED, assumptions };
    }
    if (positions.CENTER) return { status: PLACEMENT.REFERENCE_AMBIGUOUS, detail: "a bare 'centered at' does not say which of C, B, V it names", assumptions };
    return { status: PLACEMENT.LOCAL_FRAME, assumptions };
  }
  return positions.CENTER ? { status: PLACEMENT.PLACED, assumptions } : { status: PLACEMENT.LOCAL_FRAME, assumptions };
}

function dimensionReasons(semantic, off) {
  if (off.has("DIMENSION")) return [];
  const sense = semantic.sense;
  if (sense?.id === REGISTRY.sphere_k.id) {
    const k = semantic.k;
    if (k !== "2") return [{ code: BIND_REASON.DIMENSION_MISMATCH, detail: `a ${k}-sphere is ${k}-dimensional in ℝ^${/^\d+$/.test(k) ? Number(k) + 1 : `${k}+1`}; 01 Sphere is 2 in ℝ³${/^\d+$/.test(k) ? "" : " — a symbolic dimension is never resolved to 2"}` }];
  }
  if (sense?.comparable && Number.isFinite(sense.intrinsic) === false && sense.intrinsic !== undefined) {
    return [{ code: BIND_REASON.DIMENSION_MISMATCH, detail: `${sense.id} is ${sense.intrinsic}-dimensional; ${sense.comparable} is ${PRIMITIVES[sense.comparable].dims.intrinsic}` }];
  }
  return [];
}

function representation(semantic, claims, scopeReasons, off, registry) {
  if (scopeReasons.length) return { status: REPRESENTATION_STATUS.NOT_BOUND, reasons: scopeReasons.map((r) => r.code) };
  if (semantic.status === SEMANTIC_STATUS.UNKNOWN) return { status: REPRESENTATION_STATUS.NOT_BOUND, reasons: [BIND_REASON.UNKNOWN] };
  if (semantic.status === SEMANTIC_STATUS.AMBIGUOUS) return { status: REPRESENTATION_STATUS.NOT_BOUND, reasons: [BIND_REASON.AMBIGUOUS] };
  const ruleIds = semantic.sense.rules || [];
  const applicable = ruleIds.map((id) => ruleById(id, registry)).filter(Boolean)
    .filter((r) => r.applies_when_k === undefined || off.has("DIMENSION") || semantic.k === String(r.applies_when_k));
  if (!applicable.length) return { status: REPRESENTATION_STATUS.NOT_BOUND, reasons: [BIND_REASON.NO_REGISTERED_RULE] };
  const props = claims.filter((c) => c.kind === CLAIM_KIND.RELATION && c.payload.property);
  const reasons = [];
  for (const rule of applicable) {
    const contradicted = !off.has("RULE_CONTRADICTION") && [...(rule.asserts || []), ...(rule.requires || [])]
      .some((p) => props.some((c) => c.payload.property === p && c.polarity === POLARITY.NEGATED));
    if (contradicted) { reasons.push(BIND_REASON.REPRESENTATION_CONTRADICTS_SOURCE); continue; }
    const missing = (rule.requires || []).filter((p) => !props.some((c) => c.payload.property === p && c.polarity === POLARITY.AFFIRMED && c.origin === ORIGIN.STATED));
    if (missing.length) { reasons.push(BIND_REASON.INSUFFICIENT_EVIDENCE); continue; }
    return { status: REPRESENTATION_STATUS.REPRESENTATION_BIND, rule, reasons: [] };
  }
  return { status: REPRESENTATION_STATUS.NOT_BOUND, reasons: [...new Set(reasons)] };
}

function representationBuild(rule, claims) {
  if (!String(rule.primitive).startsWith("SKETCH:")) {
    const prim = PRIMITIVES[rule.primitive];
    const stated = affirmedParams(claims).find((c) => c.payload.name === "radius" && c.origin === ORIGIN.STATED);
    const values = { ...(rule.assumed || {}) };
    const assumed = Object.keys(values).map((name) => ({ name, value: values[name], origin: ORIGIN.PCS_ASSUMPTION, method: rule.id }));
    if (stated) values.radius = stated.payload.value;
    try { prim.build(values); } catch { return { status: BUILDABILITY.NOT_BUILDABLE, reasons: [BUILD_REASON.INVALID_PARAMETERS], assumed }; }
    return { status: BUILDABILITY.BUILDABLE, reasons: [], values, assumed, stated_parameters: stated ? [{ name: "radius", value: stated.payload.value, unit_text: stated.payload.unit_text, note: "stated, but on a representation it is a size of the drawing, not a property of the object" }] : [] };
  }
  return { status: BUILDABILITY.BUILDABLE, reasons: [], values: {}, assumed: [] };
}

function decideReferent(referent, extraction, off, registry) {
  const claims = claimsOf(referent, extraction);
  const semantic = senseOfReferent(referent, claims, off, registry);
  const intro = referent.mentions.find((m) => m.head || m.notation != null) ?? referent.mentions[0];
  const scope = intro?.scope ?? SCOPE.ASSERTED;

  const scopeReasons = [];
  if (!off.has("SCOPE")) {
    if (scope === SCOPE.SUPPOSITION) scopeReasons.push({ code: BIND_REASON.SCOPE_NOT_ASSERTED, detail: "introduced as a supposition" });
    if (semantic.negated_only) scopeReasons.push({ code: BIND_REASON.SCOPE_NOT_ASSERTED, detail: "the source says what this is not" });
    // "A cylinder … is not a valid solid": the source denies that this object is a (valid) geometric body (D4).
    const denial = claims.find((c) => c.kind === CLAIM_KIND.TYPE && c.polarity === POLARITY.NEGATED && c.payload.predicate
      && /\b(?:solid|sphere|cone|cube|cuboid|cylinder|ellipsoid|ball|shape|body)s?\b/i.test(c.payload.predicate));
    if (denial) scopeReasons.push({ code: BIND_REASON.SCOPE_NOT_ASSERTED, detail: `the source says it is not a ${denial.payload.predicate}` });
  }

  const reasons = [...scopeReasons];
  if (semantic.status === SEMANTIC_STATUS.UNKNOWN && !semantic.negated_only) reasons.push({ code: BIND_REASON.UNKNOWN, detail: semantic.detail ?? null });
  if (semantic.status === SEMANTIC_STATUS.AMBIGUOUS) {
    reasons.push({ code: semantic.insufficient ? BIND_REASON.INSUFFICIENT_EVIDENCE : BIND_REASON.AMBIGUOUS, detail: semantic.detail ?? null });
  }
  if (semantic.status === SEMANTIC_STATUS.KNOWN) {
    reasons.push(...dimensionReasons(semantic, off));
    if (!semantic.sense.primitive) {
      const geometric = registry.geometric.some((g) => g.id === semantic.sense.id);
      reasons.push(geometric
        ? { code: BIND_REASON.NOT_IMPLEMENTED, detail: `${semantic.sense.id} has no frozen primitive` }
        : { code: BIND_REASON.SEMANTIC_TYPE_MISMATCH, detail: `${semantic.sense.id} is not a geometric primitive class` });
    }
  }

  const prim = semantic.status === SEMANTIC_STATUS.KNOWN ? primitiveFor(semantic.sense) : null;
  const identity = {
    status: reasons.length || !prim ? IDENTITY_STATUS.NOT_BOUND : IDENTITY_STATUS.DIRECT_BIND,
    primitive: reasons.length || !prim ? null : prim.id,
    reasons: [...new Set(reasons.map((r) => r.code))],
    details: reasons,
  };

  let rep = { status: REPRESENTATION_STATUS.NOT_EVALUATED, reasons: [] };
  if (identity.status === IDENTITY_STATUS.NOT_BOUND) rep = representation(semantic, claims, scopeReasons, off, registry);

  const positions = positionsOf(claims);
  let build = { status: BUILDABILITY.NOT_EVALUATED, reasons: [] };
  let place = { status: PLACEMENT.NOT_EVALUATED, assumptions: [] };
  if (identity.status === IDENTITY_STATUS.DIRECT_BIND) {
    build = buildability(semantic.sense, claims, positions, off);
    if (build.status === BUILDABILITY.BUILDABLE) place = placement(semantic.sense, positions);
  } else if (rep.status === REPRESENTATION_STATUS.REPRESENTATION_BIND) {
    build = representationBuild(rep.rule, claims);
    if (build.status === BUILDABILITY.BUILDABLE) place = positions.CENTER ? { status: PLACEMENT.PLACED, assumptions: [] } : { status: PLACEMENT.LOCAL_FRAME, assumptions: [] };
  }

  const parameters = claims.filter((c) => c.kind === CLAIM_KIND.PARAMETER).map((c) => ({
    name: c.payload.name, value: c.payload.value, unit_text: c.payload.unit_text ?? null, unit: c.payload.unit ?? "NOT_STATED",
    origin: c.origin, method: c.method, polarity: c.polarity, scope: c.scope, span: c.span, claim_id: c.id,
  }));
  const intrinsic = claims.find((c) => c.kind === CLAIM_KIND.RELATION && c.payload.property === "INTRINSIC_DIMENSION");

  return deepFreeze({
    referent_id: referent.id,
    symbol: referent.symbol,
    terms: [...new Set(referent.mentions.map((m) => m.term))],
    head: intro?.head ?? null,
    mentions: referent.mentions.map((m) => ({ term: m.term, via: m.via, start: m.absStart, end: m.absEnd, polarity: m.polarity, scope: m.scope })),
    scope,
    semantic: {
      status: semantic.status,
      sense: semantic.sense?.id ?? null,
      sense_review_status: semantic.sense?.review_status ?? null,
      k: semantic.k ?? null,
      basis: semantic.basis,
      candidates: semantic.candidates ?? null,
      context: semantic.context ?? [],
      detail: semantic.detail ?? null,
    },
    identity,
    representation: {
      status: rep.status,
      rule: rep.rule?.id ?? null,
      rule_review_status: rep.rule?.review_status ?? null,
      primitive: rep.rule ? (PRIMITIVES[rep.rule.primitive]?.id ?? rep.rule.primitive) : null,
      reasons: rep.reasons,
      does_not_assert: rep.rule?.does_not_assert ?? [],
      losses: rep.rule?.losses ?? [],
    },
    buildability: { status: build.status, reasons: build.reasons, parameters_used: build.parameters_used ?? [], assumed: build.assumed ?? [] },
    placement: place,
    parameters,
    intrinsic_dimension: intrinsic ? (/^\d+$/.test(intrinsic.payload.value) ? Number(intrinsic.payload.value) : intrinsic.payload.value) : null,
    authorized_by: identity.status === IDENTITY_STATUS.DIRECT_BIND
      ? { binding: "IDENTITY", sense: semantic.sense.id, basis: semantic.basis, context: semantic.context ?? [] }
      : rep.status === REPRESENTATION_STATUS.REPRESENTATION_BIND ? { binding: "REPRESENTATION", rule: rep.rule.id, sense: semantic.sense.id } : null,
  });
}

/**
 * Classify a source. `ablate` switches off named rules for tests; `registry`
 * lets a test run against a reduced registry. Production passes neither.
 */
export function analyseSemantics(text, { ablate = [], registry = REGISTRY } = {}) {
  const off = new Set(ablate);
  const extraction = extractSemantics(text, { ablate });
  const decisions = extraction.referents.map((r) => decideReferent(r, extraction, off, registry));
  return deepFreeze({
    gate_version: GATE_VERSION,
    mode: GATE_MODE,
    registry_version: registry.version,
    registry_review_status: registry.review_status,
    decisions,
    claims: extraction.claims,
    counts: {
      referents: decisions.length,
      direct_bind: decisions.filter((d) => d.identity.status === IDENTITY_STATUS.DIRECT_BIND).length,
      representation_bind: decisions.filter((d) => d.representation.status === REPRESENTATION_STATUS.REPRESENTATION_BIND).length,
      unknown: decisions.filter((d) => d.semantic.status === SEMANTIC_STATUS.UNKNOWN).length,
      ambiguous: decisions.filter((d) => d.semantic.status === SEMANTIC_STATUS.AMBIGUOUS).length,
    },
  });
}
