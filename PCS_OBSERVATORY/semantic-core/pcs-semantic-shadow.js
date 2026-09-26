/**
 * pcs-semantic-shadow.js — the semantic gate, run beside the production
 * pipeline, compared with what the old pipeline decided.
 *
 * SHADOW ONLY (Phase 3A). This reads a finished production graph and returns a
 * diagnostic record. It never writes to the graph it is given, never calls a
 * renderer, and nothing on screen reads its output. The old pipeline keeps
 * deciding every visible figure.
 *
 * For every referent it reports OLD_DECISION, NEW_DECISION, DIFFERENCE,
 * REASON and EVIDENCE. It also predicts the old Workspace math-view cascade
 * (pcs-generic-model-space.js renderProductionMathematical), so that a figure
 * the old binder refused but another old path draws is not missed: the S^3
 * case, where the binder refuses and the canonical-sphere renderer draws.
 */

import { analyseSemantics, GATE_VERSION } from "./pcs-semantic-gate.js";
import { bindSourcePrimitives } from "../pcs-primitive-source-binding.js";
import { envelopeFromDecision, envelopeFromDeclared, ADMISSION_VERSION, SOURCE_CLASS } from "./pcs-semantic-admission.js";
import { IDENTITY_STATUS, REPRESENTATION_STATUS, BUILDABILITY, deepFreeze } from "./pcs-semantic-schema.js";
import { canRender3D } from "../pcs-math-profile.js";
import { observeProducers } from "./pcs-semantic-observers.js";
import { PRODUCERS, PRODUCERS_VERSION, COVERAGE } from "./pcs-semantic-producers.js";

export const SHADOW_SCHEMA = "pcs-semantic-shadow-v3"; // 3A.2: admission envelopes (PATH A / PATH B), 3A.2 producer status

/**
 * How the shadow record identifies itself to anything that reads it, including
 * the JSON export (Phase 3A.1 §15): DIAGNOSTIC, NON_CANONICAL, SHADOW_MODE.
 * It is never the canonical PCS semantic result.
 */
export const SHADOW_STATUS_FLAGS = Object.freeze(["DIAGNOSTIC", "NON_CANONICAL", "SHADOW_MODE"]);
export const SHADOW_NOTICE = "DIAGNOSTIC · NON_CANONICAL · SHADOW_MODE — the semantic gate is observing only. This record is not the canonical PCS semantic result and must not be read as one; the visible figures were decided by the existing pipeline.";

const OLD_PRIMITIVE = { SPHERE: "3D.PRIMITIVE.SPHERE", ELLIPSOID: "3D.PRIMITIVE.ELLIPSOID", CUBOID: "3D.PRIMITIVE.CUBOID",
  CYLINDER: "3D.PRIMITIVE.CYLINDER", CONE: "3D.PRIMITIVE.CONE", POINT_CLOUD: "3D.PRIMITIVE.POINT_CLOUD", CURVE: "3D.PRIMITIVE.CURVE" };

export const DIFFERENCE = Object.freeze({
  SAME: "SAME",
  OLD_DRAWS_NEW_REFUSES: "OLD_DRAWS_NEW_REFUSES",
  NEW_ADMITS_OLD_REFUSES: "NEW_ADMITS_OLD_REFUSES",
  OLD_IDENTITY_NEW_REPRESENTATION: "OLD_IDENTITY_NEW_REPRESENTATION",
  PRIMITIVE_DIFFERS: "PRIMITIVE_DIFFERS",
  BOTH_REFUSE_DIFFERENT_REASON: "BOTH_REFUSE_DIFFERENT_REASON",
  OLD_SPLITS_ONE_REFERENT: "OLD_SPLITS_ONE_REFERENT",
  OLD_ONLY: "OLD_ONLY",
});

/** What the new gate would admit for a referent, as a comparable string. */
function newOutcome(d) {
  if (d.identity.status === IDENTITY_STATUS.DIRECT_BIND) {
    return d.buildability.status === BUILDABILITY.BUILDABLE ? { draws: true, kind: "IDENTITY", primitive: d.identity.primitive }
      : { draws: false, kind: "IDENTITY_NOT_BUILDABLE", primitive: d.identity.primitive };
  }
  if (d.representation.status === REPRESENTATION_STATUS.REPRESENTATION_BIND) return { draws: true, kind: "REPRESENTATION", primitive: d.representation.primitive };
  return { draws: false, kind: "REFUSED", primitive: null };
}

function oldOutcome(figure) {
  if (!figure) return { draws: false, kind: "NO_FIGURE", primitive: null };
  const draws = figure.status === "BOUND" || figure.status === "BOUND_LOCAL_FRAME";
  return { draws, kind: figure.status, primitive: OLD_PRIMITIVE[figure.primitive] ?? figure.primitive, reason: figure.reason ?? null };
}

/** Old refusals were all buildability refusals except DIMENSION_MISMATCH; the new gate refuses earlier, at the sense. */
const OLD_TO_NEW_REASON = { DIMENSION_MISMATCH: "DIMENSION_MISMATCH" };

function difference(oldO, newO, d) {
  if (oldO.draws && newO.draws) {
    if (newO.kind === "REPRESENTATION") return DIFFERENCE.OLD_IDENTITY_NEW_REPRESENTATION;
    return oldO.primitive === newO.primitive ? DIFFERENCE.SAME : DIFFERENCE.PRIMITIVE_DIFFERS;
  }
  if (oldO.draws) return DIFFERENCE.OLD_DRAWS_NEW_REFUSES;
  if (newO.draws) return DIFFERENCE.NEW_ADMITS_OLD_REFUSES;
  // Both refuse. An old UNBOUND still typed the object as a primitive; say so when the new gate refused for another reason.
  const sameReason = OLD_TO_NEW_REASON[oldO.reason];
  if (oldO.kind === "UNBOUND" && d && !(sameReason && d.identity.reasons.includes(sameReason))) return DIFFERENCE.BOTH_REFUSE_DIFFERENT_REASON;
  return DIFFERENCE.SAME;
}

const reasonOf = (d) => [
  ...d.identity.reasons.map((r) => `identity:${r}`),
  ...(d.representation.reasons || []).map((r) => `representation:${r}`),
  ...d.buildability.reasons.map((r) => `buildability:${r}`),
].join(", ") || null;

const evidenceOf = (d, source) => d.mentions.slice(0, 3).map((m) => ({ start: m.start, end: m.end, text: source.slice(m.start, m.end), via: m.via }));

/** The old math-view cascade, predicted from the graph (it lives in pcs-generic-model-space.js). */
function predictOldMathView(graph) {
  const bound = graph?.primitiveFigures?.counts?.bound || 0;
  const s5 = (graph?.s5ScientificFigures || graph?.structuralScientificFigures || []).length;
  const profile = graph?.mathematicalRendererProfile;
  let renders3D = false;
  try { renders3D = profile ? canRender3D(profile) : false; } catch { renders3D = false; }
  const branch = bound > 0 ? "PRIMITIVE_STAGE" : s5 > 0 ? "S5_FIGURES" : renders3D ? "PROFILE_RENDERER" : "NOT_RENDERABLE";
  const canonicalSphere = Boolean(profile?.objects?.some((o) => o.type === "SPHERE" && o.sourceStatus === "CANONICAL"));
  return { branch, primitive_figures_bound: bound, s5_figures: s5, profile_renders_3d: renders3D, canonical_sphere_object: canonicalSphere };
}

/**
 * Run the shadow gate on one artifact and its production graph.
 * Returns a frozen diagnostic. Never throws for a malformed graph: it reports.
 */
export function runSemanticShadow({ artifact, graph, corpus = null } = {}) {
  const source = artifact?.text != null ? String(artifact.text) : typeof artifact?.rawData === "string" ? artifact.rawData : "";
  const gate = analyseSemantics(source);
  // Declared-data figures (point clouds, curves) carry offset 0 and no text mention: they are observed
  // by their own producer (P02) and never matched to a text referent.
  // Phase 3B: once the production graph carries the canonical admission result, its figures ARE the new
  // decisions. The comparison then uses the legacy text binder, recomputed here, as the "old" side.
  const legacy = Boolean(graph?.representationAdmission);
  const oldSource = legacy ? bindSourcePrimitives(source).figures : (graph?.primitiveFigures?.figures || []);
  const oldFigures = oldSource.filter((f) => f.evidence && Number.isFinite(f.evidence.offset) && !["POINT_CLOUD", "CURVE"].includes(f.primitive));
  const matched = new Set();

  const comparisons = gate.decisions.map((d) => {
    const figure = oldFigures.find((f) => !matched.has(f.id) && d.mentions.some((m) => f.evidence.offset >= m.start && f.evidence.offset < m.end));
    if (figure) matched.add(figure.id);
    let o = oldOutcome(figure);
    if (!figure) {
      // The old binder merged repeated mentions by value (mentions > 1) and kept the first offset only.
      // A later mention of the same word probably went into that figure. Marked as likely, not certain.
      const merged = oldFigures.find((f) => f.mentions > 1 && d.terms.some((t) => t.toLowerCase().endsWith(String(f.evidence.name || "").toLowerCase().replace(/s$/, ""))));
      if (merged) o = { ...oldOutcome(merged), kind: `MERGED_BY_VALUE_INTO_${merged.id}`, certainty: "LIKELY" };
    }
    const n = newOutcome(d);
    return {
      referent_id: d.referent_id, symbol: d.symbol, terms: d.terms,
      old_decision: { path: "pcs-primitive-source-binding.js", figure_id: figure?.id ?? null, ...o },
      new_decision: { ...n, semantic: d.semantic.status, sense: d.semantic.sense, identity: d.identity.status, representation: d.representation.status,
        rule: d.representation.rule, buildability: d.buildability.status, placement: d.placement.status, scope: d.scope },
      difference: difference(o, n, d),
      reason: reasonOf(d),
      evidence: evidenceOf(d, source),
    };
  });
  for (const f of oldFigures) {
    if (matched.has(f.id)) continue;
    // A second old figure inside one new referent: "the three-sphere S^3", or "Let C be … The cone C …".
    const owner = gate.decisions.find((d) => d.mentions.some((m) => f.evidence.offset >= m.start && f.evidence.offset < m.end));
    if (owner) {
      comparisons.push({ referent_id: owner.referent_id, symbol: owner.symbol, terms: [f.evidence?.name ?? f.primitive],
        old_decision: { path: "pcs-primitive-source-binding.js", figure_id: f.id, ...oldOutcome(f) },
        new_decision: { ...newOutcome(owner), semantic: owner.semantic.status, sense: owner.semantic.sense },
        difference: DIFFERENCE.OLD_SPLITS_ONE_REFERENT,
        reason: "the old binder made a separate figure for a mention the new gate resolves to an existing referent (appositive notation or a shared symbol)",
        evidence: [{ start: f.evidence.offset, end: f.evidence.offset + String(f.evidence.name || "").length, text: f.evidence.excerpt }] });
      continue;
    }
    comparisons.push({ referent_id: null, symbol: null, terms: [f.evidence?.name ?? f.primitive],
      old_decision: { path: "pcs-primitive-source-binding.js", figure_id: f.id, ...oldOutcome(f) },
      new_decision: null, difference: DIFFERENCE.OLD_ONLY,
      reason: "the old figure has no referent in the new gate at this offset (a mention the old binder merged by value, or text outside the gate's vocabulary)",
      evidence: [{ start: f.evidence.offset, end: f.evidence.offset + String(f.evidence.name || "").length, text: f.evidence.excerpt }] });
  }

  const diagnostics = [];
  const view = predictOldMathView(graph);
  const sphereAdmitted = gate.decisions.filter((d) => {
    const n = newOutcome(d);
    return n.draws && n.primitive === "3D.PRIMITIVE.SPHERE";
  });
  if (view.canonical_sphere_object && view.profile_renders_3d && !sphereAdmitted.length) {
    const sphereLike = gate.decisions.filter((d) => d.head === "SPHERE");
    diagnostics.push({
      code: "CANONICAL_SPHERE_DISAGREEMENT",
      severity: view.branch === "PROFILE_RENDERER" ? "VISIBLE" : "LATENT",
      old_path: "pcs-production-unification.js adapter SPHERE CANONICAL → pcs-math-profile.js canRender3D → pcs-math-renderer-3d.js SPHERE_POINTS (01 Sphere)",
      old_math_view_branch: view.branch,
      detail: view.branch === "PROFILE_RENDERER"
        ? "The old Workspace math view would draw 01 Sphere points labelled CANONICAL; the new gate admits no 01 Sphere for this source."
        : `The canonical-sphere renderer is armed but pre-empted by ${view.branch}; it would draw 01 Sphere if that branch were empty. The new gate admits no 01 Sphere.`,
      new_referents: sphereLike.map((d) => ({ referent_id: d.referent_id, terms: d.terms, semantic: d.semantic.status, sense: d.semantic.sense,
        identity: d.identity.status, identity_reasons: d.identity.reasons, representation: d.representation.status, representation_reasons: d.representation.reasons })),
    });
  }

  // Sketch panel: the analyser's candidates the capability table calls AVAILABLE are drawn by the runtime.
  const candidates = graph?.mathematicalRepresentation?.representation_candidates || [];
  for (const cand of candidates.filter((c) => c.renderer_status === "AVAILABLE")) {
    const head = { MANIFOLD: "MANIFOLD", ORBIT: "ORBIT" }[cand.representation];
    const related = head ? gate.decisions.filter((d) => d.head === head) : [];
    diagnostics.push({
      code: head ? (related.some((d) => d.representation.status === REPRESENTATION_STATUS.REPRESENTATION_BIND) ? "SKETCH_AGREES" : "SKETCH_DISAGREEMENT") : "SKETCH_NOT_ASSESSED",
      severity: head && !related.some((d) => d.representation.status === REPRESENTATION_STATUS.REPRESENTATION_BIND) ? "VISIBLE" : "INFO",
      old_path: "research-workspace-runtime.js renderPipelineFigures → pcs-figure-pipeline.js figuresForProfile",
      representation: cand.representation,
      detail: head ? "The old sketch panel draws this analyser term; the new gate's decision for the related referents is listed."
        : "No Phase 3A rule covers this analyser term; the gate records it and makes no claim either way.",
      new_referents: related.map((d) => ({ referent_id: d.referent_id, terms: d.terms, sense: d.semantic.sense, representation: d.representation.status, reasons: d.representation.reasons })),
    });
  }

  const count = (k) => comparisons.filter((c) => c.difference === k).length;
  let producerRecords = {}, producerError = null;
  try { producerRecords = observeProducers({ graph, artifact, gate, comparisons, view, corpus }); }
  catch (error) { producerError = String(error && error.message || error); }
  const producers = {
    inventory_version: PRODUCERS_VERSION,
    error: producerError,
    coverage: PRODUCERS.map((p) => ({
      producer_id: p.id, lane: p.lane, coverage: p.coverage,
      shadow_status: p.shadow_status, observation: p.observation, source_class: p.source_class, admission_path: p.admission_path,
      records: producerRecords[p.id] ? producerRecords[p.id].length : null,
      // STATIC_* producers are observed from their declarations (declared-sources.mjs), not from this graph.
      observed: Boolean(producerRecords[p.id]) || [COVERAGE.NOT_APPLICABLE, COVERAGE.NOT_REACHABLE, COVERAGE.NOT_OBSERVED].includes(p.coverage)
        || String(p.observation || "").startsWith("STATIC_"),
      unclassified: producerRecords[p.id] ? producerRecords[p.id].filter((r) => r.semantic.status === "UNKNOWN").length : null,
    })),
    records: producerRecords,
  };
  // 3A.2 convergence: every Workspace candidate that could reach the screen, as one admission envelope.
  let envelopes = [], admissionError = null;
  try {
    for (const d of gate.decisions) envelopes.push(envelopeFromDecision(d, { source_id: `${artifact?.id ?? "artifact"}#${d.referent_id}` }));
    for (const r of producerRecords["P02-DECLARED-DATA-PRIMITIVE"] || []) {
      envelopes.push(envelopeFromDeclared({ source_id: `${artifact?.id ?? "artifact"}#${r.candidate_id}`, declared_by: r.declaration.declared_by,
        schema: r.declaration.columns.length ? `declared columns ${r.declaration.columns.join(",")}` : null, declared_representation: r.declaration.representation_type,
        quantity: r.declaration.units ? `units ${JSON.stringify(r.declaration.units)}` : null, frame: r.declaration.coordinate_system, epoch: null,
        provenance: r.source_evidence.filter((e) => e.id || e.text), purpose: null }));
    }
    for (const r of producerRecords["P05-S5-DATA"] || []) {
      envelopes.push(envelopeFromDeclared({ source_id: `${artifact?.id ?? "artifact"}#${r.candidate_id}`, declared_by: "SOURCE_NUMERIC_TABLE",
        schema: null, declared_representation: r.label || null, quantity: null, frame: null, epoch: null,
        provenance: r.source_evidence.filter((e) => e.id || e.text), purpose: null }));
    }
  } catch (error) { admissionError = String(error && error.message || error); }
  const admission = {
    envelope_version: ADMISSION_VERSION,
    error: admissionError,
    counts: Object.fromEntries(Object.values(SOURCE_CLASS).map((k) => [k, envelopes.filter((e) => e.source_class === k).length])),
    envelopes,
  };

  return deepFreeze({
    schema: SHADOW_SCHEMA,
    comparison_basis: legacy ? "LEGACY_BINDER_RECOMPUTED (the production graph is post-cutover)" : "PRODUCTION_GRAPH (pre-cutover)",
    status_flags: SHADOW_STATUS_FLAGS,
    canonical: false,
    notice: SHADOW_NOTICE,
    mode: "SHADOW",
    authority: "NONE — diagnostic only; the old pipeline controls every visible figure",
    gate_version: GATE_VERSION,
    registry_version: gate.registry_version,
    registry_review_status: gate.registry_review_status,
    artifact_id: artifact?.id ?? null,
    old_math_view: view,
    summary: {
      referents: gate.decisions.length,
      direct_bind: gate.counts.direct_bind,
      representation_bind: gate.counts.representation_bind,
      unknown: gate.counts.unknown,
      ambiguous: gate.counts.ambiguous,
      old_figures: oldFigures.length,
      differences: Object.fromEntries(Object.values(DIFFERENCE).map((k) => [k, count(k)])),
      diagnostics: diagnostics.length,
    },
    comparisons,
    diagnostics,
    decisions: gate.decisions,
    producers,
    admission,
  });
}
