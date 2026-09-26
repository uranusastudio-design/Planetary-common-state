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
 *   NEGATION_TARGET        (3A.2) a negation denies its target only: TYPE → identity, VALIDITY → buildability,
 *                          PARAMETER → the parameters; "is not a valid solid" never erases cylinder identity
 *   SURFACE_SOLID          (3B final) "solid sphere"/ball/球體 and "solid ellipsoid"/橢球體 are solids; 01 Sphere and
 *                          02 Ellipsoid are surfaces, so the solid never takes their identity (NOT_IMPLEMENTED)
 *   SYMBOL_ANCHOR          (3A.2) a symbol assignment is a parameter only with an anchor: a local definition,
 *                          or the schema of a referent already geometric by other evidence. r = 2 alone is nothing
 *
 * Phase 3A.2 ordering, after identity:
 *   PARAMETERS → PARAMETER VALIDATION (the frozen primitive constructor, reused, never re-implemented)
 *   → BUILDABILITY (validation + the source's own validity claims) → PLACEMENT
 *
 * Dimension (3A.2) is recorded as the object's own: intrinsic and ambient, each with its basis
 * (NOTATION / STATED / SENSE). No renderer dimension is ever read: RENDER_DIMENSION ≠ OBJECT_DIMENSION.
 */

import {
  SEMANTIC_STATUS, SENSE_BASIS, IDENTITY_STATUS, REPRESENTATION_STATUS, BIND_REASON, BUILDABILITY, BUILD_REASON, PLACEMENT,
  CLAIM_KIND, ORIGIN, SCOPE, POLARITY, IDENTITY_PARAMETER_ORIGINS, NEGATION_TARGET, PARAMETER_VALIDATION, makeClaim, deepFreeze,
} from "./pcs-semantic-schema.js";
import { REGISTRY, PRIMITIVES, geometricSenseFor, ruleById, nonGeometricByPhrase } from "./pcs-semantic-registry.js";
import { extractSemantics } from "./pcs-semantic-extract.js";

export const GATE_VERSION = "pcs-semantic-gate-v4"; // 3B final: SURFACE ≠ SOLID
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
  // 3A.2: an ambient space of another dimension is still geometric context; the dimension check refuses it.
  const other = claims.find((c) => c.kind === CLAIM_KIND.RELATION && c.payload.property === "AMBIENT_DIMENSION" && c.polarity === POLARITY.AFFIRMED && c.payload.value !== "3");
  if (other) evidence.push(`AMBIENT_STATED:${other.payload.value}`);
  return evidence;
}

/**
 * Parameter names the source relates to this referent, in a way that can establish a geometric sense.
 * 3A.2: "radius r" (a relation with a symbolic value) counts; so does a symbol a local definition anchors.
 * A bare symbol read by convention never counts (unless SYMBOL_ANCHOR is ablated, to show the guard).
 */
function statedParameterRelations(claims, anchored = [], off = new Set()) {
  const names = claims.filter((c) => c.kind === CLAIM_KIND.PARAMETER && c.polarity === POLARITY.AFFIRMED
    && (c.origin === ORIGIN.STATED || (c.origin === ORIGIN.DERIVED && c.method !== "UNIT_MODIFIER"))).map((c) => c.payload.name);
  for (const c of claims) if (c.kind === CLAIM_KIND.DEFINITION && c.polarity === POLARITY.AFFIRMED && c.payload.as_parameter) names.push(c.payload.as_parameter);
  for (const a of anchored) if (a.definition && !a.conflict) names.push(a.definition.payload.as_parameter);
  if (off.has("SYMBOL_ANCHOR")) {
    for (const c of claims) if (c.kind === CLAIM_KIND.PARAMETER && c.method === "SYMBOL_CONVENTION" && c.polarity === POLARITY.AFFIRMED) names.push(c.payload.name);
  }
  return new Set(names);
}

/**
 * Symbol assignments attached to this referent, with any local definition (3A.2 §4–§5). Sense-independent:
 * it only reads what the source says about each symbol. Free-standing definitions reach only their own clause.
 */
function symbolCandidates(claims, allClaims) {
  const eqs = claims.filter((c) => c.kind === CLAIM_KIND.EQUATION && c.polarity === POLARITY.AFFIRMED && c.scope === SCOPE.ASSERTED && c.payload.attached_to);
  const ownDefs = claims.filter((c) => c.kind === CLAIM_KIND.DEFINITION && c.payload.defines_symbol);
  const out = [];
  for (const eq of eqs) {
    for (const symbol of eq.payload.symbols || [eq.payload.symbol]) {
      const clauseDefs = allClaims.filter((c) => c.kind === CLAIM_KIND.DEFINITION && c.subject === null && c.payload.defines_symbol === symbol && c.payload.clause === eq.payload.clause);
      const conflict = clauseDefs.find((d) => !d.payload.as_parameter) ?? null;
      const definition = ownDefs.find((d) => d.payload.defines_symbol === symbol) ?? clauseDefs.find((d) => d.payload.as_parameter) ?? null;
      out.push({ symbol, equation: eq, definition, conflict });
    }
  }
  return out;
}

const SYMBOL_CONVENTION = { r: "radius", h: "height", d: "diameter", s: "side" };

/** Resolve each candidate against the referent's sense (3A.2). Returns records and DERIVED parameter claims. */
function resolveSymbols(candidates, semantic, referentId, off) {
  const sense = semantic.status === SEMANTIC_STATUS.KNOWN ? semantic.sense : null;
  const geometric = Boolean(sense && REGISTRY.geometric.some((g) => g.id === sense.id));
  const records = [];
  const scalar = [];
  const tuples = {};
  for (const cand of candidates) {
    const eq = cand.equation;
    const rec = { symbol: cand.symbol, value: eq.payload.value, unit_text: eq.payload.unit_text ?? null, claim_id: eq.id,
      status: "UNRESOLVED", name: null, index: null, anchor: null, reason: null, detail: null };
    const schema = geometric ? (sense.symbol_schema || {}) : {};
    let entry = null;
    if (off.has("SYMBOL_ANCHOR") && SYMBOL_CONVENTION[cand.symbol]) { entry = SYMBOL_CONVENTION[cand.symbol]; rec.anchor = "GLOBAL_CONVENTION_ABLATED"; }
    else if (cand.conflict) { rec.reason = "DEFINED_OTHERWISE"; rec.detail = `the source defines ${cand.symbol} as "${cand.conflict.payload.as}" here`; }
    else if (cand.definition) { entry = cand.definition.payload.as_parameter; rec.anchor = "LOCAL_DEFINITION"; }
    else if (!geometric) { rec.reason = "NO_RESOLVED_GEOMETRIC_REFERENT"; rec.detail = "a bare symbol assignment never creates or identifies a geometric object"; }
    else if (schema[cand.symbol]) { entry = schema[cand.symbol]; rec.anchor = "RESOLVED_REFERENT_SCHEMA"; }
    else { rec.reason = "NOT_IN_REFERENT_SCHEMA"; }
    if (entry) {
      rec.status = "RESOLVED";
      if (Array.isArray(entry)) { rec.name = entry[0]; rec.index = entry[1]; (tuples[entry[0]] ??= []).push({ rec, cand }); }
      else { rec.name = entry; scalar.push({ rec, cand }); }
    }
    records.push(rec);
  }
  const derived = [];
  const inputsOf = (c) => [c.equation.id, ...(c.definition ? [c.definition.id] : [])];
  for (const { rec, cand } of scalar) {
    derived.push(makeClaim({ id: `${cand.equation.id}:${cand.symbol}`, kind: CLAIM_KIND.PARAMETER, origin: ORIGIN.DERIVED, method: `SYMBOL_${rec.anchor}`,
      inputs: inputsOf(cand), subject: referentId, payload: { name: rec.name, value: rec.value, unit_text: rec.unit_text, unit: cand.equation.payload.unit ?? "NOT_STATED", symbol: cand.symbol } }));
  }
  for (const [name, parts] of Object.entries(tuples)) {
    const value = [0, 1, 2].map((i) => parts.find((p) => p.rec.index === i)?.rec.value);
    if (value.some((v) => v === undefined)) { for (const p of parts) p.rec.detail = `${name} needs all three components; the source gives ${parts.length}`; continue; }
    const units = new Set(parts.map((p) => p.rec.unit_text));
    derived.push(makeClaim({ id: `${parts[0].cand.equation.id}:${name}`, kind: CLAIM_KIND.PARAMETER, origin: ORIGIN.DERIVED, method: `SYMBOL_${parts[0].rec.anchor}`,
      inputs: [...new Set(parts.flatMap((p) => inputsOf(p.cand)))], subject: referentId,
      payload: { name, value, unit_text: units.size === 1 ? [...units][0] : null, unit: "NOT_STATED", symbols: parts.map((p) => p.rec.symbol) } }));
  }
  return { records, derived };
}

/**
 * What each negation in this referent's claims targets, and what it does (3A.2 §2).
 * With NEGATION_TARGET ablated, the 3A.1 sentence-level reading returns: any negated predicate about a
 * geometric word denies the geometric reading.
 */
function negationsOf(claims, semantic, introHead, off) {
  const out = [];
  for (const c of claims) {
    if (c.polarity !== POLARITY.NEGATED || ![CLAIM_KIND.TYPE, CLAIM_KIND.DEFINITION, CLAIM_KIND.PARAMETER].includes(c.kind)) continue;
    const target = c.payload.negation_target ?? (c.kind === CLAIM_KIND.PARAMETER ? NEGATION_TARGET.PARAMETER : NEGATION_TARGET.TYPE);
    let effect = "NO_EFFECT";
    if (target === NEGATION_TARGET.VALIDITY) effect = "BUILDABILITY_DENIED";
    else if (target === NEGATION_TARGET.PARAMETER) effect = "PARAMETER_NOT_ASSERTED";
    else if (target === NEGATION_TARGET.TYPE) {
      if (semantic.negated_only) effect = "IDENTITY_NOT_ASSERTED";
      else if (c.payload.predicate_head === "SOLID") {
        // 3B decision A: compare the negated property with the frozen primitive's own dimension (3 = solid region, 2 = surface).
        const prim = semantic.status === SEMANTIC_STATUS.KNOWN && semantic.sense?.primitive ? PRIMITIVES[semantic.sense.primitive] : null;
        const solidSense = semantic.sense?.dims?.carrier === "SOLID";
        effect = prim ? (prim.dims.intrinsic === 3 ? "IDENTITY_DENIED" : "CONSISTENT_WITH_IDENTITY") : solidSense ? "IDENTITY_DENIED" : "NO_GEOMETRIC_IDENTITY";
      }
      else if (c.payload.predicate_head && c.payload.predicate_head === introHead) effect = "IDENTITY_DENIED";
      else if (c.payload.predicate_head) effect = "OTHER_TYPE_DENIED";
      else effect = "GENERIC_TYPE_DENIED_NO_EFFECT";
    }
    if (off.has("NEGATION_TARGET") && c.kind === CLAIM_KIND.TYPE && c.payload.predicate
      && /\b(?:solid|sphere|cone|cube|cuboid|cylinder|ellipsoid|ball|shape|body)s?\b/i.test(c.payload.predicate)) effect = "IDENTITY_DENIED";
    out.push({ target, effect, predicate: c.payload.predicate ?? c.payload.term ?? c.payload.name ?? null, claim_id: c.id, kind: c.kind });
  }
  // One record per claim-kind/target/predicate: a negated parameter tuple is one negation, not one per value.
  const seen = new Set();
  return out.filter((n) => { const k = `${n.target}|${n.predicate}|${n.effect}`; if (seen.has(k)) return false; seen.add(k); return true; });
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

  // 3A.2: "三維球" / "二維球": the dimension qualifier makes it a k-ball (a solid), never a sphere surface.
  if (mention.head === "BALL" && mention.dimension_k != null) {
    return { status: SEMANTIC_STATUS.KNOWN, sense: geometricSenseFor("BALL", registry), ball_k: mention.dimension_k, basis: SENSE_BASIS.PHRASE, context: ["DIMENSION_QUALIFIER"] };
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

  let geom = geometricSenseFor(head, registry);
  if (!geom) return { status: SEMANTIC_STATUS.UNKNOWN, basis: SENSE_BASIS.NONE };
  // 3B final: SURFACE ≠ SOLID. "solid sphere" / "solid ellipsoid" name the solid, never the surface primitive.
  if (geom.solid_sense && all.includes("solid") && !off.has("SURFACE_SOLID")) geom = registry.geometric.find((g) => g.id === geom.solid_sense);
  // 3B decision D: "three-dimensional" states a dimension; it does not change the sense (the gate checks it against the sense).
  // Ablation SURFACE_SOLID restores the pre-fix reading, where "solid" was an establishing modifier of the surface sense.
  const ablatedSolid = (m) => off.has("SURFACE_SOLID") && m === "solid";
  const nonEstablishing = mods.filter((m) => !geom.establishing.includes(m) && !ablatedSolid(m) && !/^(?:\d+|n|k|one|two|three|four|five)-dimensional$/.test(m));
  if (nonEstablishing.length && !off.has("FULL_PHRASE_SENSE")) {
    const ng = nonGeometricByPhrase(`${nonEstablishing.join(" ")} ${singular}`, registry)
      ?? nonGeometricByPhrase(`${mods.join(" ")} ${singular}`, registry)
      ?? nonGeometricByPhrase(`${all.join(" ")} ${singular}`, registry);
    if (ng) return { status: SEMANTIC_STATUS.KNOWN, sense: ng, basis: SENSE_BASIS.PHRASE };
    return { status: SEMANTIC_STATUS.UNKNOWN, basis: SENSE_BASIS.NONE, detail: `"${mention.term}" is not in the registry; the bare head is never a fallback` };
  }
  const establishingMod = mods.some((m) => geom.establishing.includes(m) || ablatedSolid(m));
  if (establishingMod || context.length || off.has("GEOMETRIC_CONTEXT")) {
    return { status: SEMANTIC_STATUS.KNOWN, sense: geom, basis: SENSE_BASIS.PHRASE, context: establishingMod ? ["ESTABLISHING_MODIFIER", ...context] : context };
  }
  const alternatives = registry.non_geometric.filter((s) => s.phrases.some((p) => p.endsWith(` ${singular}`) || p.startsWith(`${singular} `))).map((s) => s.id);
  return { status: SEMANTIC_STATUS.AMBIGUOUS, candidates: [geom.id, ...alternatives], insufficient: true, basis: SENSE_BASIS.NONE,
    detail: "a shape word, with or without dimensions, does not establish a geometric object (D1)" };
}

/** The referent's sense: sense-bearing mentions first; later bare mentions do not reinterpret it. */
function senseOfReferent(referent, claims, off, registry, anchored = []) {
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
  const relations = statedParameterRelations(claims, anchored, off);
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

function buildability(sense, claims, positions, off, extraParams = [], validityDenied = false) {
  const prim = primitiveFor(sense);
  const reasons = [];
  const used = {};
  const params = [...affirmedParams(claims), ...extraParams];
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
  // Parameter validation: the frozen primitive's own constructor decides whether the values can instantiate it.
  // It is asked only when the state is complete and consistent; otherwise what stopped it is reported.
  let validation;
  if (!reasons.length) {
    try { prim.build(values); validation = { status: PARAMETER_VALIDATION.VALID, reasons: [], validator: prim.id }; }
    catch (error) { reasons.push(BUILD_REASON.INVALID_PARAMETERS); validation = { status: PARAMETER_VALIDATION.INVALID, reasons: [BUILD_REASON.INVALID_PARAMETERS], validator: prim.id, detail: String(error?.message || error) }; }
  } else {
    validation = { status: PARAMETER_VALIDATION.NOT_EVALUATED, reasons: [...new Set(reasons)], validator: prim.id };
  }
  // The source's own statement that the object is not valid is a buildability fact, never an identity fact.
  if (validityDenied) reasons.push(BUILD_REASON.VALIDITY_DENIED_BY_SOURCE);
  return {
    status: reasons.length ? BUILDABILITY.NOT_BUILDABLE : BUILDABILITY.BUILDABLE,
    reasons: [...new Set(reasons)],
    validation,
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

function dimensionReasons(semantic, off, claims = []) {
  if (off.has("DIMENSION")) return [];
  const sense = semantic.sense;
  // 3A.2: a geometric sense in a stated ambient space other than ℝ³ is not the 3D primitive ("a sphere in R^4" is S³).
  const ambient = claims.find((c) => c.kind === CLAIM_KIND.RELATION && c.payload.property === "AMBIENT_DIMENSION" && c.polarity === POLARITY.AFFIRMED);
  if (sense?.primitive && ambient && ambient.payload.value !== "3") {
    return [{ code: BIND_REASON.DIMENSION_MISMATCH, detail: `the source places it in ℝ^${ambient.payload.value}; ${sense.primitive} lives in ℝ³` }];
  }
  // 3B decision D: a dimension the source states that conflicts with the sense's own is a mismatch, never a silent choice.
  const statedIntrinsic = claims.find((c) => c.kind === CLAIM_KIND.RELATION && c.payload.property === "INTRINSIC_DIMENSION" && c.polarity === POLARITY.AFFIRMED);
  const senseIntrinsic = sense?.dims?.intrinsic ?? (sense?.primitive ? String(PRIMITIVES[sense.primitive].dims.intrinsic) : null);
  if (statedIntrinsic && senseIntrinsic && sense?.primitive && String(statedIntrinsic.payload.value) !== String(senseIntrinsic)) {
    return [{ code: BIND_REASON.DIMENSION_MISMATCH, detail: `the source states intrinsic dimension ${statedIntrinsic.payload.value}; ${sense.id} is ${senseIntrinsic}-dimensional` }];
  }
  if (sense?.id === "GEOM.BALL" && semantic.ball_k != null && semantic.ball_k !== "3") {
    return [{ code: BIND_REASON.DIMENSION_MISMATCH, detail: `a ${semantic.ball_k}-ball is ${semantic.ball_k}-dimensional; the 3D primitives are solids in ℝ³` }];
  }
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

const asDim = (v) => (v == null ? null : /^\d+$/.test(String(v)) ? Number(v) : String(v));

/**
 * The object's own dimension (3A.2 §7), each value with its basis. Nothing here reads a renderer:
 * a 3D view is never evidence that the object is 3-dimensional.
 */
function dimensionRecord(semantic, claims, intro) {
  const stated = claims.find((c) => c.kind === CLAIM_KIND.RELATION && c.payload.property === "INTRINSIC_DIMENSION" && c.polarity === POLARITY.AFFIRMED);
  const ambientClaim = claims.find((c) => c.kind === CLAIM_KIND.RELATION && c.payload.property === "AMBIENT_DIMENSION" && c.polarity === POLARITY.AFFIRMED);
  let intrinsic = null;
  if (semantic.k != null) intrinsic = { value: asDim(semantic.k), basis: "NOTATION" };
  else if (semantic.ball_k != null) intrinsic = { value: asDim(semantic.ball_k), basis: "STATED" };
  else if (stated) intrinsic = { value: asDim(stated.payload.value), basis: "STATED" };
  let ambient = ambientClaim ? { value: asDim(ambientClaim.payload.value), basis: "STATED" } : null;
  const dims = semantic.status === SEMANTIC_STATUS.KNOWN ? semantic.sense?.dims : null;
  // The sense's own dimensions fill what the source leaves unstated — only when the source states no intrinsic
  // dimension (a stated k-ball is not the sense's standard 3-ball) and no ambient that contradicts the sense.
  if (dims && !intrinsic && (!ambient || ambient.value === asDim(dims.ambient))) {
    intrinsic ??= { value: asDim(dims.intrinsic), basis: "DERIVED_FROM_SEMANTIC_SENSE" };
    ambient ??= { value: asDim(dims.ambient), basis: "DERIVED_FROM_SEMANTIC_SENSE" };
  }
  // The sense's own carrier first (a "solid sphere" is SOLID although its head word is "sphere").
  let carrier = intro?.carrier ?? (semantic.status === SEMANTIC_STATUS.KNOWN ? semantic.sense?.dims?.carrier : null) ?? null;
  if (!carrier && (intro?.head === "SPHERE" || intro?.notation != null)) carrier = /體|体/.test(intro?.term || "") ? "SOLID" : "SURFACE";
  if (!carrier && intro?.head === "BALL") carrier = "SOLID";
  return { intrinsic, ambient, carrier, render_dimension_read: false };
}

function decideReferent(referent, extraction, off, registry) {
  const claims = claimsOf(referent, extraction);
  const candidates = symbolCandidates(claims, extraction.claims);
  const semantic = senseOfReferent(referent, claims, off, registry, candidates);
  const intro = referent.mentions.find((m) => m.head || m.notation != null) ?? referent.mentions[0];
  const scope = intro?.scope ?? SCOPE.ASSERTED;
  const negations = negationsOf(claims, semantic, intro?.head ?? null, off);

  const scopeReasons = [];
  if (!off.has("SCOPE")) {
    if (scope === SCOPE.SUPPOSITION) scopeReasons.push({ code: BIND_REASON.SCOPE_NOT_ASSERTED, detail: "introduced as a supposition" });
    if (semantic.negated_only) scopeReasons.push({ code: BIND_REASON.SCOPE_NOT_ASSERTED, detail: "the source says what this is not" });
    // 3A.2: only a negation whose TARGET is this referent's own type denies identity. "… is not a valid solid"
    // targets validity and is handled by buildability; it does not reach this list.
    const denial = negations.find((n) => n.effect === "IDENTITY_DENIED");
    if (denial) scopeReasons.push({ code: BIND_REASON.SCOPE_NOT_ASSERTED, detail: `the source says it is not a ${denial.predicate}` });
  }

  const reasons = [...scopeReasons];
  if (semantic.status === SEMANTIC_STATUS.UNKNOWN && !semantic.negated_only) reasons.push({ code: BIND_REASON.UNKNOWN, detail: semantic.detail ?? null });
  if (semantic.status === SEMANTIC_STATUS.AMBIGUOUS) {
    reasons.push({ code: semantic.insufficient ? BIND_REASON.INSUFFICIENT_EVIDENCE : BIND_REASON.AMBIGUOUS, detail: semantic.detail ?? null });
  }
  if (semantic.status === SEMANTIC_STATUS.KNOWN) {
    reasons.push(...dimensionReasons(semantic, off, claims));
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
  const symbols = resolveSymbols(candidates, semantic, referent.id, off);
  const validityDenied = negations.some((n) => n.effect === "BUILDABILITY_DENIED");
  let build = { status: BUILDABILITY.NOT_EVALUATED, reasons: [] };
  let place = { status: PLACEMENT.NOT_EVALUATED, assumptions: [] };
  if (identity.status === IDENTITY_STATUS.DIRECT_BIND) {
    build = buildability(semantic.sense, claims, positions, off, symbols.derived, validityDenied);
    if (build.status === BUILDABILITY.BUILDABLE) place = placement(semantic.sense, positions);
  } else if (rep.status === REPRESENTATION_STATUS.REPRESENTATION_BIND) {
    build = representationBuild(rep.rule, claims);
    if (build.status === BUILDABILITY.BUILDABLE) place = positions.CENTER ? { status: PLACEMENT.PLACED, assumptions: [] } : { status: PLACEMENT.LOCAL_FRAME, assumptions: [] };
  }

  const parameters = [...claims, ...symbols.derived].filter((c) => c.kind === CLAIM_KIND.PARAMETER).map((c) => ({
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
    parameter_validation: build.validation ?? { status: PARAMETER_VALIDATION.NOT_EVALUATED, reasons: [], validator: null },
    placement: place,
    positions,
    parameters,
    symbol_parameters: symbols.records,
    negations,
    dimension: dimensionRecord(semantic, claims, intro),
    primitive_authorization: identity.status === IDENTITY_STATUS.DIRECT_BIND ? { primitive: identity.primitive, via: "IDENTITY" }
      : rep.status === REPRESENTATION_STATUS.REPRESENTATION_BIND ? { primitive: PRIMITIVES[rep.rule.primitive]?.id ?? rep.rule.primitive, via: "REPRESENTATION" }
        : { primitive: null, via: "NONE" },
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
