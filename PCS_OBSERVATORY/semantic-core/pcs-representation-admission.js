/**
 * pcs-representation-admission.js — the canonical representation admission boundary (Phase 3B).
 *
 *   NO ADMISSION → NO DRAW
 *
 * Every representation candidate a covered production producer can put on screen passes through here
 * before the production graph is finished. What this module refuses is not handed to a renderer; what it
 * admits carries an admission token that the renderer checks. A renderer decides HOW to draw an admitted
 * object — geometry, placement, projection, style — never WHETHER source evidence authorizes it.
 *
 * The three source classes stay distinct and converge only here:
 *   SOURCE_TEXT    PATH A — the semantic gate (identity or registered representation), then buildability
 *   DECLARED_DATA  PATH B — declared columns / datasets with provenance; never reinterpreted as paper language
 *   PCS_INTERNAL   PATH C — a representation PCS draws for its own purpose; never presented as source-asserted
 *
 * An admission denial is TERMINAL for that identity candidate: no other producer may re-create the same
 * identity (the S^3 → canonical 01 Sphere fallthrough is closed in admitMathProfile). A denied identity may
 * still reach the screen through an explicitly registered REPRESENTATION_BIND, and then says so.
 *
 * Nothing here copies primitive mathematics: objects are built by the frozen primitive constructors, and
 * only for candidates that are admitted AND buildable (NO BUILDABILITY → NO PRIMITIVE CONSTRUCTION).
 */

import { analyseSemantics, GATE_VERSION } from "./pcs-semantic-gate.js";
import { REGISTRY, PRIMITIVES } from "./pcs-semantic-registry.js";
import { deepFreeze } from "./pcs-semantic-schema.js";
import { phenomenonSense } from "./pcs-semantic-observers.js";
import { sphere } from "../pcs-primitive-sphere.js";
import { ellipsoid } from "../pcs-primitive-ellipsoid.js";
import { cuboid } from "../pcs-primitive-cuboid.js";
import { cylinder } from "../pcs-primitive-cylinder.js";
import { cone } from "../pcs-primitive-cone.js";

export const ADMISSION_RESULT_VERSION = "pcs-representation-admission-v1";

export const ADMISSION = Object.freeze({
  ADMITTED: "ADMITTED",
  DENIED: "DENIED",
  // An honest "nothing here" record (e.g. PHENOMENON_UNAVAILABLE): passed through, never drawn as a representation.
  NOT_A_CANDIDATE: "NOT_A_CANDIDATE",
});

export const BINDING = Object.freeze({
  IDENTITY: "IDENTITY",                     // PATH A: the object is the primitive
  REPRESENTATION: "REPRESENTATION",         // PATH A: a registered rule represents it, with disclosed losses
  DECLARATION: "DECLARATION",               // PATH B
  PCS_REPRESENTATION: "PCS_REPRESENTATION", // PATH C
  INHERITED: "INHERITED",                   // a derived record admitted because (and only while) its source record is
  NONE: "NONE",
});

const PATH = { SOURCE_TEXT: "PATH_A_SOURCE_TEXT", DECLARED_DATA: "PATH_B_DECLARED_DATA", PCS_INTERNAL: "PATH_C_PCS_INTERNAL" };

/** Heads whose referents are identity-primitive candidates (P01). Manifolds and orbits belong to the sketches (P06). */
const PRIMITIVE_HEADS = new Set(["SPHERE", "BALL", "CUBE", "CUBOID", "BOX", "CYLINDER", "CONE", "ELLIPSOID"]);

/** The REPRESENTATION_BIND rules a sketch term may be drawn under. A sketch term with no rule is not admitted. */
const SKETCH_RULES = Object.freeze({ MANIFOLD: "REP.SKETCH.MANIFOLD_CONTRACTING_LOOP", ORBIT: "REP.SKETCH.CLOSED_ORBIT" });

/**
 * The renderer each phenomenon renderer requirement is drawn with. A requirement not in this map has NO
 * licensed schematic (REPRESENTATION_NOT_IMPLEMENTED): the old silent fallback to FIELD is removed.
 */
export const PHENOMENON_SCHEMATICS = Object.freeze({
  VECTOR_FIELD: "VECTOR_FIELD", FLOW: "FLOW", FIELD: "FIELD", SPHERE: "SPHERE", SURFACE_MANIFOLD: "SURFACE",
  STATE_SPACE: "STATE_SPACE", TRAJECTORY_ORBIT: "TRAJECTORY", LAYER_CROSS_SECTION: "LAYERED_SHELL", WAVE_OSCILLATION: "WAVE",
});

/**
 * Representation admission rules for producers that are not identity primitives (Phase 3B, PROPOSED).
 * They formalise support checks the producers already made, as fixture-backed admission requirements;
 * they are not semantic senses and do not extend the Semantic Registry.
 */
export const ADMISSION_RULES = deepFreeze({
  "ADM.S5.SOURCE_STRUCTURE": { producer: "P04-S5-STRUCTURAL", review_status: "PROPOSED",
    requires: "a matrix/operator structure whose support_status is EXPLICIT or DERIVED (G2); any other structural figure must cite source evidence" },
  "ADM.S5.DECLARED_TABLE": { producer: "P05-S5-DATA", review_status: "PROPOSED", requires: "a SOURCE_DEFINED numeric dataset with provenance" },
  "ADM.DECLARED.COORDINATE_TABLE": { producer: "P02-DECLARED-DATA-PRIMITIVE", review_status: "PROPOSED", requires: "declared coordinate columns and a source (CSV upload or in-text table)" },
  "ADM.PHENOMENON.CONCEPTUAL_SCHEMATIC": { producer: "P08-PHENOMENON-SCHEMATIC", review_status: "PROPOSED",
    requires: "source evidence for the phenomenon family; not a mathematical use of the word (MATH.* sense); a licensed schematic renderer for its requirement",
    does_not_assert: ["verified physics", "geometry of the source's object"] },
  "ADM.DOCUMENT_STRUCTURE": { producer: "P07-RESEARCH-GRAPH", review_status: "PROPOSED", requires: "nodes and edges of the document's own structure (no semantic identity)" },
});

const mk = (fields) => deepFreeze({ ...fields });
const entryId = (producer, candidate) => `${producer}#${candidate}`;

function entry({ producer, cutover, candidate, source_class, object = null, semantic = null, binding = BINDING.NONE, buildability = "NOT_APPLICABLE",
  admission, representation_type = null, provenance = [], reason = null, reasons = [], rule = null, disclosure = null }) {
  return mk({ entry_id: entryId(producer, candidate), producer_id: producer, cutover, candidate_id: candidate, source_class, path: PATH[source_class],
    object, semantic, binding, buildability, admission, representation_type, provenance, reason, reasons: [...new Set(reasons.filter(Boolean))], rule, disclosure });
}

const token = (e) => deepFreeze({ status: e.admission, entry_id: e.entry_id, source_class: e.source_class, binding: e.binding, rule: e.rule });

// ── geometry helpers (placement only; no primitive mathematics) ──────────────

/** The rotation that takes the canonical +z of 05 Cone to the source's unit axis u (Rodrigues). */
export function rotationFromZ(u) {
  const [x, y, z] = u;
  if (z > 1 - 1e-12) return [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  if (z < -1 + 1e-12) return [[1, 0, 0], [0, -1, 0], [0, 0, -1]];
  const v = [-y, x, 0]; // ẑ × u
  const c = z, k = 1 / (1 + c);
  return [
    [1 - k * (v[1] * v[1] + v[2] * v[2]), k * v[0] * v[1] - v[2], k * v[0] * v[2] + v[1]],
    [k * v[0] * v[1] + v[2], 1 - k * (v[0] * v[0] + v[2] * v[2]), k * v[1] * v[2] - v[0]],
    [k * v[0] * v[2] - v[1], k * v[1] * v[2] + v[0], 1 - k * (v[0] * v[0] + v[1] * v[1])],
  ];
}

function sentenceAt(text, offset) {
  const s = String(text || "");
  let a = offset, b = offset;
  // A decimal point ("radius 0.5") does not end a sentence.
  const stop = (i) => /[;。；!?！？\n]/.test(s[i]) || (s[i] === "." && !/\d/.test(s[i + 1] || ""));
  while (a > 0 && !stop(a - 1)) a -= 1;
  while (b < s.length && !stop(b)) b += 1;
  const t = s.slice(a, Math.min(s.length, b + 1)).replace(/\s+/g, " ").trim();
  return t.length > 240 ? `${t.slice(0, 237)}…` : t;
}

const PARAM_SOURCE = (p) => (p.method === "DIAMETER_HALF" ? "DERIVED_FROM_DIAMETER" : p.method === "UNIT_MODIFIER" ? "DEFINITION_UNIT"
  : p.origin === "DERIVED" ? String(p.method || "DERIVED") : "EXPLICIT");

/** Card parameters in the scene's own format: one scalar per named value (tuples as a, b, c). */
function cardParameters(used) {
  const out = {};
  for (const p of used) {
    const src = PARAM_SOURCE(p);
    if (Array.isArray(p.value)) ["a", "b", "c"].forEach((k, i) => { out[k] = { value: p.value[i], unit: p.unit_text ?? null, source: src }; });
    else out[p.name] = { value: p.value, unit: p.unit_text ?? null, source: src };
  }
  return out;
}

/** Build an admitted, buildable identity with the frozen constructor, at the source's placement. */
function buildIdentity(d) {
  const kind = d.identity.primitive.replace("3D.PRIMITIVE.", "");
  const v = Object.fromEntries(d.buildability.parameters_used.map((p) => [p.name, p.value]));
  const pos = d.positions || {};
  let center = null, reference = null, pose = null, centerSource = null, from = null;
  if (kind === "CONE") {
    const h = v.height;
    if (pos.BASE_CENTER && pos.APEX) {
      center = pos.BASE_CENTER.map((b, i) => (b + pos.APEX[i]) / 2); centerSource = "DERIVED_FROM_BASE_AND_APEX"; from = pos.BASE_CENTER;
      if (d.placement.status === "ROTATION_REQUIRED") pose = { rotation: rotationFromZ(d.placement.source_axis), source_axis: d.placement.source_axis };
    } else if (pos.BASE_CENTER) { center = [pos.BASE_CENTER[0], pos.BASE_CENTER[1], pos.BASE_CENTER[2] + h / 2]; centerSource = "DERIVED_FROM_BASE_CENTER"; from = pos.BASE_CENTER; }
    else if (pos.APEX) { center = [pos.APEX[0], pos.APEX[1], pos.APEX[2] - h / 2]; centerSource = "DERIVED_FROM_VERTEX"; from = pos.APEX; }
    else if (pos.CENTER) reference = { status: "AMBIGUOUS_REFERENCE_POINT", value: pos.CENTER };
  } else if (pos.CENTER) { center = pos.CENTER; centerSource = "STATED"; }
  const c = center ?? [0, 0, 0];
  const object = kind === "SPHERE" ? sphere({ center: c, radius: v.radius })
    : kind === "ELLIPSOID" ? ellipsoid({ center: c, semiAxes: v.semi_axes })
      : kind === "CUBOID" ? cuboid({ center: c, size: v.sides })
        : kind === "CYLINDER" ? cylinder({ center: c, radius: v.radius, height: v.height })
          : cone({ center: c, radius: v.radius, height: v.height });
  return { kind, object, center: center ? { value: center, source: centerSource, ...(from ? { from } : {}) } : null, reference, pose };
}

/** Build an admitted REPRESENTATION_BIND onto 01 Sphere (Riemann, Bloch, celestial, round S²). */
function buildRepresentation(d) {
  const stated = d.parameters.find((p) => p.name === "radius" && p.origin === "STATED" && p.polarity === "AFFIRMED");
  const assumed = d.buildability.assumed.find((a) => a.name === "radius");
  const radius = stated?.value ?? assumed?.value ?? 1;
  const center = d.positions?.CENTER ?? null;
  return { kind: "SPHERE", object: sphere({ center: center ?? [0, 0, 0], radius }), center: center ? { value: center, source: "STATED" } : null,
    parameters: { radius: { value: radius, unit: stated?.unit_text ?? null, source: stated ? "STATED (a size of the drawing, not of the object)" : "PCS_ASSUMPTION" } } };
}

const REASON_WORD = { NOT_IMPLEMENTED: "REPRESENTATION_NOT_IMPLEMENTED" };

// ── CUTOVER-1 (identity primitives) + CUTOVER-3 (primitive REPRESENTATION_BIND) ──

export function admitSourcePrimitives(gate, sourceText) {
  const figures = [], entries = [];
  for (const d of gate.decisions) {
    if (!PRIMITIVE_HEADS.has(d.head) && d.semantic.k == null) continue;
    const first = d.mentions[0];
    const evidence = { excerpt: sentenceAt(sourceText, first?.start ?? 0), offset: first?.start ?? 0, name: first?.term ?? d.terms[0] };
    const provenance = d.mentions.map((m) => ({ term: m.term, start: m.start, end: m.end, via: m.via }));
    const semantic = { status: d.semantic.status, sense: d.semantic.sense, basis: d.semantic.basis, referent_id: d.referent_id };
    const object = { referent_id: d.referent_id, terms: d.terms, symbol: d.symbol };
    const identity = d.identity.status === "DIRECT_BIND";
    const represented = d.representation.status === "REPRESENTATION_BIND" && String(d.representation.primitive).startsWith("3D.PRIMITIVE.");
    const buildable = d.buildability.status === "BUILDABLE";
    const label = d.identity.primitive?.replace("3D.PRIMITIVE.", "") ?? (d.semantic.sense || d.head || "UNKNOWN");
    if ((identity || represented) && buildable) {
      const e = entry({ producer: "P01-SOURCE-PRIMITIVE", cutover: identity ? "CUTOVER-1" : "CUTOVER-3", candidate: d.referent_id, source_class: "SOURCE_TEXT", object, semantic,
        binding: identity ? BINDING.IDENTITY : BINDING.REPRESENTATION, buildability: "BUILDABLE", admission: ADMISSION.ADMITTED,
        representation_type: identity ? d.identity.primitive : d.representation.primitive, provenance, reason: null,
        rule: identity ? null : d.representation.rule,
        disclosure: identity ? null : { does_not_assert: d.representation.does_not_assert, losses: d.representation.losses } });
      entries.push(e);
      const built = identity ? buildIdentity(d) : buildRepresentation(d);
      figures.push({
        primitive: built.kind, status: built.center ? "BOUND" : "BOUND_LOCAL_FRAME", reason: null,
        parameters: identity ? cardParameters(d.buildability.parameters_used) : built.parameters,
        center: built.center, reference: built.reference ?? null, pose: built.pose ?? null, placement: d.placement.status,
        object: built.object, evidence, mentions: d.mentions.length, admission: token(e),
        representation: identity ? null : { rule: d.representation.rule, does_not_assert: d.representation.does_not_assert, losses: d.representation.losses },
        sense: d.semantic.sense,
      });
      continue;
    }
    // Refused: the identity, or the construction. Terminal for this identity.
    const buildRefusal = identity && !buildable;
    const reasons = buildRefusal ? d.buildability.reasons : [...d.identity.reasons, ...(d.representation.reasons || [])];
    const reason = buildRefusal ? d.buildability.reasons[0] : (REASON_WORD[d.identity.reasons[0]] ?? d.identity.reasons[0] ?? "UNKNOWN");
    const e = entry({ producer: "P01-SOURCE-PRIMITIVE", cutover: "CUTOVER-1", candidate: d.referent_id, source_class: "SOURCE_TEXT", object, semantic,
      binding: identity ? BINDING.IDENTITY : BINDING.NONE, buildability: identity ? d.buildability.status : "NOT_EVALUATED", admission: ADMISSION.DENIED,
      representation_type: identity ? d.identity.primitive : null, provenance, reason, reasons });
    entries.push(e);
    figures.push({
      primitive: label, status: "UNBOUND", reason, refusal: buildRefusal ? "NOT_BUILDABLE" : "NOT_ADMITTED",
      detail: buildRefusal ? (d.parameter_validation?.detail ?? reasons.join(", ")) : [d.semantic.sense ?? d.semantic.status, ...d.identity.details.map((x) => x.detail).filter(Boolean)].join(" · "),
      evidence, mentions: d.mentions.length, admission: token(e), sense: d.semantic.sense,
    });
  }
  return { figures, entries };
}

// ── PATH B: declared coordinate tables (P02) ─────────────────────────────────

export function admitDeclaredFigures(cloudFigures, artifact) {
  const figures = [], entries = [];
  for (const [i, f] of cloudFigures.entries()) {
    const columns = f.frame?.columns ?? [];
    const declared_by = String(artifact?.format || "").toLowerCase() === "csv" ? "CSV_UPLOAD" : "SOURCE_TABLE_IN_TEXT";
    const ok = f.status !== "UNBOUND" && columns.length >= 2 && Boolean(f.evidence);
    const e = entry({ producer: "P02-DECLARED-DATA-PRIMITIVE", cutover: "CUTOVER-7", candidate: `declared-${i + 1}`, source_class: "DECLARED_DATA",
      object: { label: f.evidence?.name ?? null, columns }, binding: BINDING.DECLARATION, admission: ok ? ADMISSION.ADMITTED : ADMISSION.DENIED,
      representation_type: f.primitive, provenance: [{ declared_by, columns, excerpt: f.evidence?.excerpt ?? null }],
      reason: ok ? null : f.status === "UNBOUND" ? (f.reason ?? "NOT_BUILDABLE") : "MISSING_DECLARATION", rule: "ADM.DECLARED.COORDINATE_TABLE" });
    entries.push(e);
    figures.push({ ...f, admission: token(e) });
  }
  return { figures, entries };
}

// ── CUTOVER-2: the canonical / profile fallback ──────────────────────────────

/**
 * The profile renderer used to draw a canonical unit sphere for the analyser TERM "SPHERE" — including when
 * the binder had refused the object (S^3). Now a canonical object survives only when an admitted referent
 * authorizes it; otherwise it is removed from the profile the renderer receives, so no fallthrough exists.
 */
export function admitMathProfile(profile, gate) {
  const entries = [];
  // Only an admitted AND buildable referent can authorize a canonical sphere: NO BUILDABILITY → NO CONSTRUCTION,
  // whichever renderer would construct it (3B final fix: a sphere with conflicting radii authorized it before).
  const sphereAuthority = gate.decisions.find((d) => d.primitive_authorization?.primitive === "3D.PRIMITIVE.SPHERE"
    && (d.identity.status === "DIRECT_BIND" || d.representation.status === "REPRESENTATION_BIND") && d.buildability.status === "BUILDABLE");
  const kept = [];
  for (const [i, o] of (profile.objects || []).entries()) {
    const candidate = `profile-object-${i}-${o.type}`;
    const canonical = o.sourceStatus === "CANONICAL";
    if (!canonical) {
      // Descriptive objects (manifold, function, matrix, planes, spaces) carry no geometry of their own here; they
      // are diagram concepts and route to S5. Kept, and marked so.
      const e = entry({ producer: "P03-CANONICAL-PROFILE-3D", cutover: "CUTOVER-2", candidate, source_class: "SOURCE_TEXT", object: { type: o.type, label: o.label },
        binding: BINDING.NONE, admission: ADMISSION.ADMITTED, representation_type: `DESCRIPTOR:${o.type}`, provenance: [{ evidence: o.evidenceRef }],
        reason: "DESCRIPTOR_ONLY (no geometry; not drawn by the 3D profile renderer)" });
      entries.push(e); kept.push({ ...o, admission: token(e) }); continue;
    }
    if (o.type === "SPHERE" && sphereAuthority) {
      const binding = sphereAuthority.identity.status === "DIRECT_BIND" ? BINDING.IDENTITY : BINDING.REPRESENTATION;
      const e = entry({ producer: "P03-CANONICAL-PROFILE-3D", cutover: "CUTOVER-2", candidate, source_class: "SOURCE_TEXT",
        object: { type: o.type, label: o.label, referent_id: sphereAuthority.referent_id }, semantic: { status: sphereAuthority.semantic.status, sense: sphereAuthority.semantic.sense },
        binding, admission: ADMISSION.ADMITTED, representation_type: "3D.PRIMITIVE.SPHERE (canonical unit model)", provenance: [{ evidence: o.evidenceRef, referent_id: sphereAuthority.referent_id }],
        rule: sphereAuthority.representation.rule ?? null, disclosure: { losses: ["drawn as the canonical unit sphere, not at the source's size"] } });
      entries.push(e); kept.push({ ...o, admission: token(e) }); continue;
    }
    // Terminal denial: no admitted referent authorizes this canonical object.
    const sphereLike = gate.decisions.filter((d) => d.head === "SPHERE" || d.head === "BALL" || d.semantic.k != null);
    const reason = o.type === "SPHERE" ? (sphereLike[0] ? (sphereLike[0].identity.reasons[0] ?? "NOT_ADMITTED") : "NO_ADMITTED_REFERENT")
      : o.type === "BALL" ? "REPRESENTATION_NOT_IMPLEMENTED" : "NO_REGISTERED_RULE";
    entries.push(entry({ producer: "P03-CANONICAL-PROFILE-3D", cutover: "CUTOVER-2", candidate, source_class: "SOURCE_TEXT", object: { type: o.type, label: o.label },
      semantic: sphereLike[0] ? { status: sphereLike[0].semantic.status, sense: sphereLike[0].semantic.sense, referent_id: sphereLike[0].referent_id } : null,
      binding: BINDING.NONE, admission: ADMISSION.DENIED, representation_type: `CANONICAL:${o.type}`, provenance: [{ evidence: o.evidenceRef }], reason,
      reasons: sphereLike.flatMap((d) => d.identity.reasons) }));
  }
  const canonical3D = kept.some((o) => o.sourceStatus === "CANONICAL" && ["SPHERE", "COORDINATE_SPACE_3D"].includes(o.type));
  const rendererCapability = Object.fromEntries(Object.entries(profile.rendererCapability || {}).filter(([type]) => kept.some((o) => o.type === type)));
  const admittedProfile = {
    ...profile,
    objects: kept,
    dimensions: canonical3D ? profile.dimensions : profile.dimensions.filter((dim) => dim.sourceStatus !== "CANONICAL"),
    rendererCapability,
    admission: canonical3D ? { status: ADMISSION.ADMITTED, entry_id: entries.find((e) => e.admission === "ADMITTED" && String(e.representation_type).startsWith("3D.PRIMITIVE.SPHERE"))?.entry_id ?? null }
      : { status: ADMISSION.DENIED, reason: "NO_ADMITTED_CANONICAL_OBJECT" },
  };
  return { profile: admittedProfile, entries };
}

// ── CUTOVER-3: sketches (registered REPRESENTATION_BIND rules only) ──────────

export function admitSketches(math, gate) {
  const map = {}, entries = [];
  for (const c of math?.representation_candidates || []) {
    if (c.renderer_status !== "AVAILABLE") continue;
    const term = String(c.representation ?? c.value).toUpperCase();
    const rule = SKETCH_RULES[term];
    const bound = rule ? gate.decisions.find((d) => d.representation.rule === rule && d.representation.status === "REPRESENTATION_BIND") : null;
    const tried = rule ? gate.decisions.filter((d) => (d.head === (term === "ORBIT" ? "ORBIT" : term))) : [];
    const reason = bound ? null : !rule ? "NO_REGISTERED_RULE" : tried.length ? (tried.flatMap((d) => d.representation.reasons)[0] ?? "NOT_ADMITTED") : "NO_ADMITTED_REFERENT";
    const e = entry({ producer: "P06-SKETCH-PIPELINE", cutover: "CUTOVER-3", candidate: `sketch-${term}`, source_class: "SOURCE_TEXT", object: { term },
      semantic: bound ? { status: bound.semantic.status, sense: bound.semantic.sense, referent_id: bound.referent_id } : null,
      binding: bound ? BINDING.REPRESENTATION : BINDING.NONE, admission: bound ? ADMISSION.ADMITTED : ADMISSION.DENIED, representation_type: `SKETCH:${term}`,
      provenance: bound ? bound.mentions.map((m) => ({ term: m.term, start: m.start, end: m.end })) : [{ analyser_term: term }], reason,
      reasons: tried.flatMap((d) => d.representation.reasons), rule: bound ? rule : null,
      disclosure: bound ? { does_not_assert: bound.representation.does_not_assert, losses: bound.representation.losses } : null });
    entries.push(e); map[term] = token(e);
  }
  return { map, entries };
}

// ── CUTOVER-4: S5 structural (PATH A) and S5 data (PATH B) ───────────────────

export function admitStructuralFigures(figures) {
  const kept = [], entries = [];
  for (const f of figures) {
    if (f.render_status === "SUPPORT_REFUSED") { kept.push(f); continue; } // already a refusal card, with no content
    // A structure record (matrices/operators) carries its G2 support_status; every other structural figure
    // (function / equation systems, state and phase spaces, planes) must cite source evidence.
    const structureRecord = Boolean(f.payload && "support_status" in f.payload);
    const isFunction = !structureRecord;
    const ok = structureRecord ? ["EXPLICIT", "DERIVED"].includes(f.payload.support_status) : (f.provenance || []).some((p) => p.excerpt);
    const e = entry({ producer: "P04-S5-STRUCTURAL", cutover: "CUTOVER-4", candidate: f.figure_id, source_class: "SOURCE_TEXT", object: { title: f.title, symbol: f.payload?.symbol ?? null },
      binding: ok ? BINDING.REPRESENTATION : BINDING.NONE, admission: ok ? ADMISSION.ADMITTED : ADMISSION.DENIED, representation_type: `S5:${f.figure_type}`,
      provenance: (f.provenance || []).map((p) => ({ id: p.id, excerpt: p.excerpt })).concat(f.payload?.source_text ? [{ source_text: String(f.payload.source_text).slice(0, 200) }] : []),
      reason: ok ? null : isFunction ? "INSUFFICIENT_EVIDENCE" : `SUPPORT_STATUS_${f.payload?.support_status ?? "ABSENT"}`, rule: "ADM.S5.SOURCE_STRUCTURE" });
    entries.push(e);
    if (ok) kept.push({ ...f, admission: token(e) });
  }
  return { figures: kept, entries };
}

export function admitDataFigures(figures) {
  const kept = [], entries = [];
  for (const f of figures) {
    const ok = (f.provenance || []).length > 0 && Boolean(f.dataset_id);
    const e = entry({ producer: "P05-S5-DATA", cutover: "CUTOVER-7", candidate: f.figure_id, source_class: "DECLARED_DATA", object: { title: f.title, dataset_id: f.dataset_id },
      binding: BINDING.DECLARATION, admission: ok ? ADMISSION.ADMITTED : ADMISSION.DENIED, representation_type: `S5:${f.figure_type}`,
      provenance: (f.provenance || []).map((p) => ({ id: p.id, excerpt: p.excerpt })), reason: ok ? null : "MISSING_PROVENANCE", rule: "ADM.S5.DECLARED_TABLE" });
    entries.push(e);
    if (ok) kept.push({ ...f, admission: token(e) });
  }
  return { figures: kept, entries };
}

// ── CUTOVER-5: phenomena, behaviors and what is composed from them ───────────

export function admitPhenomena(phenomena, graph) {
  const kept = [], entries = [];
  const texts = (ids) => (graph.evidence || []).filter((e) => (ids || []).includes(e.id)).map((e) => e.originalText || e.text || "");
  for (const p of phenomena) {
    const family = p.phenomenon_family?.value ?? "UNKNOWN";
    const ev = p.evidenceIds || [];
    if (family === "PHENOMENON_UNAVAILABLE") {
      const e = entry({ producer: "P08-PHENOMENON-SCHEMATIC", cutover: "CUTOVER-5", candidate: p.phenomenon_id, source_class: "SOURCE_TEXT", object: { label: p.label, family },
        admission: ADMISSION.NOT_A_CANDIDATE, representation_type: null, reason: "the pipeline's own 'no phenomenon detected' record; nothing is drawn for it" });
      entries.push(e); kept.push({ ...p, admission: token(e), schematic_renderer: null }); continue;
    }
    const sense = phenomenonSense(family, texts(ev));
    const requirement = p.renderer_requirements?.[0]?.renderer || "NOT_APPLICABLE";
    const schematic = PHENOMENON_SCHEMATICS[requirement] ?? null;
    let reason = null;
    if (!ev.length) reason = "INSUFFICIENT_EVIDENCE";
    else if (sense.status === "KNOWN" && sense.physical === false) reason = "SEMANTIC_TYPE_MISMATCH";
    const ok = !reason;
    const e = entry({ producer: "P08-PHENOMENON-SCHEMATIC", cutover: "CUTOVER-5", candidate: p.phenomenon_id, source_class: "SOURCE_TEXT",
      object: { label: p.label, family }, semantic: { status: sense.status, sense: sense.sense ?? null, physical: sense.physical ?? null },
      binding: ok ? BINDING.REPRESENTATION : BINDING.NONE, admission: ok ? ADMISSION.ADMITTED : ADMISSION.DENIED, representation_type: `PHENOMENON:${family}`,
      provenance: ev.map((id) => ({ evidence_id: id })), reason: reason ?? (schematic ? null : "REPRESENTATION_NOT_IMPLEMENTED (record admitted; no licensed schematic)"),
      rule: ok ? "ADM.PHENOMENON.CONCEPTUAL_SCHEMATIC" : null,
      disclosure: ok ? { schematic_renderer: schematic, does_not_assert: ADMISSION_RULES["ADM.PHENOMENON.CONCEPTUAL_SCHEMATIC"].does_not_assert } : null });
    entries.push(e);
    if (ok) kept.push({ ...p, admission: token(e), schematic_renderer: schematic });
  }
  return { phenomena: kept, entries, admittedIds: new Set(kept.map((p) => p.phenomenon_id)) };
}

export function admitBehaviors(behaviors, phenomenonEntries) {
  const kept = [], entries = [];
  const byId = new Map(phenomenonEntries.map((e) => [e.candidate_id, e]));
  for (const b of behaviors) {
    const src = byId.get(b.source_phenomenon_id);
    // The pipeline's own "no behavior detected" record (UNKNOWN / UNAVAILABLE) is not a representation either.
    const placeholder = src?.admission === ADMISSION.NOT_A_CANDIDATE || ((b.behavior_family?.value ?? "UNKNOWN") === "UNKNOWN" && b.status === "UNAVAILABLE");
    const ok = !b.source_phenomenon_id || src?.admission === ADMISSION.ADMITTED || placeholder;
    const e = entry({ producer: "P10-BEHAVIOR-MAP", cutover: "CUTOVER-5", candidate: b.behavior_id, source_class: "SOURCE_TEXT",
      object: { family: b.behavior_family?.value ?? "UNKNOWN", source_phenomenon_id: b.source_phenomenon_id ?? null },
      binding: BINDING.INHERITED, admission: placeholder ? ADMISSION.NOT_A_CANDIDATE : ok ? ADMISSION.ADMITTED : ADMISSION.DENIED, representation_type: `BEHAVIOR:${b.behavior_family?.value ?? "UNKNOWN"}`,
      provenance: (b.evidenceIds || []).map((id) => ({ evidence_id: id })), reason: ok ? null : `SOURCE_PHENOMENON_${src?.reason ?? "NOT_ADMITTED"}`,
      reasons: ok ? [] : [src?.reason] });
    entries.push(e);
    if (ok) kept.push(b);
  }
  return { behaviors: kept, entries };
}

/** P11–P15: composed from admitted inputs only (they are rebuilt from the admitted graph), recorded by path. */
export function admitComposed(graph) {
  const entries = [];
  for (const c of graph.integratedVisualModel?.components || []) {
    entries.push(entry({ producer: "P11-INTEGRATED-MODEL", cutover: "CUTOVER-5", candidate: c.component_id, source_class: c.type === "SOURCE_DATA_FIGURE" ? "DECLARED_DATA" : "SOURCE_TEXT",
      object: { type: c.type, label: c.label }, binding: BINDING.INHERITED, admission: ADMISSION.ADMITTED, representation_type: `S6:${c.type}`,
      provenance: (c.evidence_ids || []).map((id) => ({ evidence_id: id })), reason: "composed only from admitted phenomena, behaviors, profile objects and data figures" }));
  }
  for (const v of graph.phenomenonSignature?.phenomenon_families?.values || []) {
    const value = v.value ?? v;
    entries.push(entry({ producer: "P12-PHENOMENON-SIGNATURE", cutover: "CUTOVER-5", candidate: `family-${value}`, source_class: "SOURCE_TEXT", object: { family: value },
      binding: BINDING.INHERITED, admission: ADMISSION.ADMITTED, representation_type: `S7:${value}`, provenance: (v.evidenceIds || []).map((id) => ({ evidence_id: id })) }));
  }
  for (const c of graph.findInPcs?.candidates || []) {
    const ok = Boolean(c.dataset_id && (c.source_id || c.source));
    entries.push(entry({ producer: "P13-FIND-IN-PCS", cutover: "CUTOVER-7", candidate: c.candidate_id, source_class: "DECLARED_DATA", object: { dataset_id: c.dataset_id },
      binding: BINDING.DECLARATION, admission: ok ? ADMISSION.ADMITTED : ADMISSION.DENIED, representation_type: "S8:PCS_DATASET_CANDIDATE",
      provenance: [{ dataset_id: c.dataset_id ?? null, source_id: c.source_id ?? null }], reason: ok ? null : "MISSING_PROVENANCE" }));
  }
  if (graph.observationMatching) {
    entries.push(entry({ producer: "P14-OBSERVATION-MATCHING", cutover: "CUTOVER-7", candidate: "observation-matching", source_class: "PCS_INTERNAL", object: { status: graph.observationMatching.status },
      binding: BINDING.PCS_REPRESENTATION, admission: ADMISSION.ADMITTED, representation_type: "S9:PCS_MATCHING_RECORD",
      provenance: [{ module: "pcs-observation-matching.js" }], reason: "a PCS computation over admitted inputs; not a source claim" }));
  }
  entries.push(entry({ producer: "P15-CAPABILITY-LABELS", cutover: "CUTOVER-7", candidate: "renderer-capabilities", source_class: "PCS_INTERNAL", object: { records: graph.rendererCapabilities?.records?.length ?? 0 },
    binding: BINDING.PCS_REPRESENTATION, admission: ADMISSION.ADMITTED, representation_type: "PCS_ROUTING_LABELS", provenance: [{ module: "pcs-production-unification.js" }],
    reason: "status labels routed from the admitted graph" }));
  entries.push(entry({ producer: "P07-RESEARCH-GRAPH", cutover: "CUTOVER-5", candidate: "research-graph", source_class: "SOURCE_TEXT", object: { nodes: graph.nodes?.length ?? 0 },
    binding: BINDING.REPRESENTATION, admission: ADMISSION.ADMITTED, representation_type: "DOCUMENT_STRUCTURE_GRAPH", provenance: [{ nodes: graph.nodes?.length ?? 0 }],
    rule: "ADM.DOCUMENT_STRUCTURE", reason: "the document's own structure; no semantic identity is claimed" }));
  entries.push(entry({ producer: "P16-MATH-INSPECTOR", cutover: "CUTOVER-5", candidate: "math-inspector", source_class: "SOURCE_TEXT", object: { terms: (graph.mathematicalRepresentation?.mathematical_objects || []).length },
    binding: BINDING.NONE, admission: ADMISSION.ADMITTED, representation_type: "TERM_LIST (not a representation)", provenance: [{ module: "research-workspace.js" }],
    reason: "a list of analyser terms; it draws nothing, and the page shows the admission result beside it" }));
  // CUTOVER-6: formula-derived representation candidates. None is visible (P17 has no visible path; P20 is unreachable).
  entries.push(entry({ producer: "P17-FORMULA", cutover: "CUTOVER-6", candidate: "formula-candidates", source_class: "SOURCE_TEXT", object: null,
    binding: BINDING.NONE, admission: ADMISSION.DENIED, representation_type: "FORMULA_DERIVED_FIGURE", provenance: [],
    reason: "NO_ADMISSION_PATH (formula alignment is not a semantic authorization; no formula figure may be drawn until one is registered)" }));
  return entries;
}

/**
 * CHECKPOINT PASS-THROUGH — used only by the staged cutover census (cutoverCheckpoint < 7), never by
 * production: it reproduces the pre-cutover behaviour of a producer whose cutover has not been applied yet,
 * so each cutover can be compared against the one before it. A production graph containing a LEGACY
 * binding is a test failure.
 */
export function legacyPass(list, producer, cutover, idOf) {
  const entries = [], items = [];
  for (const [i, x] of list.entries()) {
    const e = entry({ producer, cutover, candidate: idOf ? idOf(x, i) : `legacy-${i + 1}`, source_class: "SOURCE_TEXT", binding: "LEGACY_PRE_CUTOVER",
      admission: ADMISSION.ADMITTED, representation_type: "LEGACY", reason: `${cutover} not yet applied (checkpoint census only)` });
    entries.push(e); items.push({ ...x, admission: token(e) });
  }
  return { items, entries };
}

/** The canonical result. Separate from graph.semanticShadow, which stays DIAGNOSTIC. */
export function assembleAdmission({ gate, entries, sketches, checkpoint = 7 }) {
  const counts = { admitted: 0, denied: 0, not_a_candidate: 0, by_producer: {} };
  const key = { ADMITTED: "admitted", DENIED: "denied", NOT_A_CANDIDATE: "not_a_candidate" };
  for (const e of entries) {
    const c = counts.by_producer[e.producer_id] ??= { admitted: 0, denied: 0, not_a_candidate: 0 };
    c[key[e.admission]] += 1; counts[key[e.admission]] += 1;
  }
  return deepFreeze({
    schema_version: ADMISSION_RESULT_VERSION,
    canonical: checkpoint === 7,
    cutover_checkpoint: checkpoint,
    authority: checkpoint === 7 ? "AUTHORITATIVE — NO ADMISSION → NO DRAW for every covered representation candidate"
      : `CHECKPOINT ${checkpoint} (test-only staged census; not a production graph)`,
    gate_version: GATE_VERSION,
    registry_version: REGISTRY.version,
    registry_review_status: REGISTRY.review_status,
    admission_rules_review_status: "PROPOSED",
    source_classes: ["SOURCE_TEXT", "DECLARED_DATA", "PCS_INTERNAL"],
    decisions: gate.decisions.map((d) => ({ referent_id: d.referent_id, terms: d.terms, semantic: d.semantic.status, sense: d.semantic.sense,
      identity: d.identity.status, identity_reasons: d.identity.reasons, representation: d.representation.status, rule: d.representation.rule,
      buildability: d.buildability.status, buildability_reasons: d.buildability.reasons, placement: d.placement.status, authorization: d.primitive_authorization })),
    entries,
    sketches,
    counts,
  });
}

export { analyseSemantics, PRIMITIVES };
