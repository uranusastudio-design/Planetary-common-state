/**
 * pcs-semantic-observers.js — one observer per Workspace producer. Each turns
 * that producer's draw candidates into shadow records.
 *
 * SHADOW ONLY (Phase 3A.1). An observer reads the finished graph and the gate's
 * decisions; it never writes to the graph and never calls a renderer. A record
 * says what the producer would show, what it relied on, and what the semantic
 * system can say about it — which is often UNKNOWN. Coverage is observation,
 * not approval: no observer invents an authorization.
 */

import { REGISTRY } from "./pcs-semantic-registry.js";
import { clauses } from "./pcs-semantic-extract.js";
import { PHENOMENON_RENDERER_MAP } from "./pcs-semantic-producers.js";
import { bindingFor } from "../pcs-representation-binding.js";
import { figuresForProfile } from "../pcs-figure-pipeline.js";
import { decideFigures } from "../pcs-figure-decision.js";

export const RELATION = Object.freeze({
  IDENTITY: "IDENTITY", REPRESENTATION: "REPRESENTATION", DOCUMENT_STRUCTURE: "DOCUMENT_STRUCTURE",
  SEARCH_RESULT: "SEARCH_RESULT", LABEL: "LABEL", UNKNOWN: "UNKNOWN",
});

export const SHADOW_DECISION = Object.freeze({
  DIRECT_BIND: "DIRECT_BIND", REPRESENTATION_BIND: "REPRESENTATION_BIND", NOT_BOUND: "NOT_BOUND",
  OBSERVED_DECLARED: "OBSERVED_DECLARED", OBSERVED_UNCLASSIFIED: "OBSERVED_UNCLASSIFIED", NOT_APPLICABLE: "NOT_APPLICABLE",
});

const SUPPOSITION = /^\s*(?:suppose|assume|assuming|if|let\s+us\s+suppose)\b|\b(?:suppose|assume)\s+that\b/i;

/** Scope and polarity of the clause in which `term` occurs, read deterministically from the excerpt. */
export function scopeOfExcerpt(excerpt, term) {
  const text = String(excerpt || "");
  if (!text) return { scope: "UNKNOWN", polarity: "UNKNOWN" };
  const needle = String(term || "").toLowerCase();
  const clause = clauses(text).find((c) => needle && c.text.toLowerCase().includes(needle)) ?? clauses(text)[0];
  if (!clause) return { scope: "UNKNOWN", polarity: "UNKNOWN" };
  const scope = SUPPOSITION.test(clause.text) ? "SUPPOSITION" : "ASSERTED";
  const esc = needle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const negated = needle && new RegExp(String.raw`\b(?:not|no|never|cannot|without)\b(?:\s+[\p{L}\-]+){0,3}\s+${esc}`, "iu").test(clause.text);
  return { scope, polarity: negated ? "NEGATED" : "AFFIRMED" };
}

const evidenceOf = (graph, ids) => (ids || []).map((id) => {
  const e = (graph?.evidence || []).find((x) => x.id === id);
  return { id, text: e ? String(e.originalText || e.equation || "").slice(0, 200) : null };
});

const record = (producer, candidate, fields) => ({
  producer_id: producer, candidate_id: candidate,
  label: null, input_kind: null, semantic: { status: "UNKNOWN", sense: null }, relation: RELATION.UNKNOWN,
  shadow_decision: SHADOW_DECISION.OBSERVED_UNCLASSIFIED, reasons: [], authorizing_claim: null, old_admission: null,
  visible_today: null, source_evidence: [], scope: "UNKNOWN", polarity: "UNKNOWN", diagnostics: [], inherits_from: [],
  ...fields,
});

const fromGateDecision = (d) => {
  if (!d) return { semantic: { status: "UNKNOWN", sense: null }, shadow_decision: SHADOW_DECISION.OBSERVED_UNCLASSIFIED, relation: RELATION.UNKNOWN, reasons: ["NO_GATE_REFERENT"] };
  if (d.identity.status === "DIRECT_BIND") return { semantic: { status: d.semantic.status, sense: d.semantic.sense }, shadow_decision: SHADOW_DECISION.DIRECT_BIND, relation: RELATION.IDENTITY, reasons: [], scope: d.scope };
  if (d.representation.status === "REPRESENTATION_BIND") return { semantic: { status: d.semantic.status, sense: d.semantic.sense }, shadow_decision: SHADOW_DECISION.REPRESENTATION_BIND, relation: RELATION.REPRESENTATION, reasons: [], scope: d.scope };
  return { semantic: { status: d.semantic.status, sense: d.semantic.sense }, shadow_decision: SHADOW_DECISION.NOT_BOUND, relation: RELATION.UNKNOWN,
    reasons: [...d.identity.reasons, ...(d.representation.reasons || []).map((r) => `representation:${r}`)], scope: d.scope };
};

const DATA_PRIMITIVES = new Set(["POINT_CLOUD", "CURVE"]);

// ── phenomenon sense (shared by P08–P14) ────────────────────────────────────

const senses = (REGISTRY.phenomenon_senses || []).map((s) => ({ ...s, re: new RegExp(s.pattern, "iu") }));

/** Whether the words behind a phenomenon family are a mathematical use of the keyword. Never returns KNOWN physical. */
export function phenomenonSense(family, texts) {
  const hit = senses.find((s) => s.family === family && texts.some((t) => s.re.test(t || "")));
  if (hit) return { status: "KNOWN", sense: hit.id, physical: false, review_status: hit.review_status };
  return { status: "UNKNOWN", sense: null, physical: null };
}

function phenomenonRecords(graph) {
  const out = new Map();
  for (const p of graph?.phenomena || []) {
    const family = p.phenomenon_family?.value ?? null;
    const ids = [...new Set([...(p.phenomenon_family?.evidenceIds || []), ...(p.evidenceIds || [])])];
    const evidence = evidenceOf(graph, ids);
    const sense = phenomenonSense(family, evidence.map((e) => e.text));
    const requirement = p.renderer_requirements?.[0]?.renderer ?? "NOT_APPLICABLE";
    const drawnAs = PHENOMENON_RENDERER_MAP[requirement] ?? "FIELD";
    const diagnostics = [];
    if (sense.status === "KNOWN" && sense.physical === false) diagnostics.push("MATHEMATICAL_TERM_AS_PHENOMENON");
    if (!(requirement in PHENOMENON_RENDERER_MAP) && family !== "PHENOMENON_UNAVAILABLE") diagnostics.push(`RENDERER_FALLBACK_TO_FIELD (${requirement} → FIELD)`);
    const scoped = scopeOfExcerpt(evidence[0]?.text, String(p.label || "").split("—").pop().trim());
    out.set(p.phenomenon_id, { p, family, ids, evidence, sense, requirement, drawnAs, diagnostics, ...scoped });
  }
  return out;
}

const phenomenonFields = (info) => ({
  label: `${info.family} — ${info.p.label ?? ""}`, input_kind: "SOURCE_TEXT",
  semantic: { status: info.sense.status, sense: info.sense.sense },
  relation: RELATION.REPRESENTATION,
  shadow_decision: info.sense.status === "KNOWN" && info.sense.physical === false ? SHADOW_DECISION.NOT_BOUND : SHADOW_DECISION.OBSERVED_UNCLASSIFIED,
  reasons: info.sense.status === "KNOWN" && info.sense.physical === false ? ["SEMANTIC_TYPE_MISMATCH"] : ["PHENOMENON_NOT_CLASSIFIED_BY_GATE"],
  authorizing_claim: `keyword family ${info.family}: ${info.p.confidence_status ?? info.p.phenomenon_family?.sourceStatus ?? ""}`,
  source_evidence: info.evidence, scope: info.scope, polarity: info.polarity, diagnostics: info.diagnostics,
});

// ── observers ──────────────────────────────────────────────────────────────

export const OBSERVERS = {
  sourcePrimitives({ graph, gate, comparisons }) {
    // Phase 3B: after cutover the candidates are the production graph's own text figures, each carrying its
    // admission token; the record says what the canonical boundary decided.
    if (graph?.representationAdmission) {
      const entries = new Map(graph.representationAdmission.entries.map((e) => [e.entry_id, e]));
      return (graph.primitiveFigures?.figures || []).filter((f) => !DATA_PRIMITIVES.has(f.primitive)).map((f) => {
        const e = entries.get(f.admission?.entry_id);
        const d = gate.decisions.find((x) => x.referent_id === e?.object?.referent_id);
        const admitted = f.admission?.status === "ADMITTED";
        return record("P01-SOURCE-PRIMITIVE", f.id, {
          label: (e?.object?.terms || [f.primitive]).join(" / "), input_kind: "SOURCE_TEXT",
          semantic: { status: d?.semantic.status ?? "UNKNOWN", sense: d?.semantic.sense ?? null },
          relation: f.admission?.binding === "IDENTITY" ? RELATION.IDENTITY : f.admission?.binding === "REPRESENTATION" ? RELATION.REPRESENTATION : RELATION.UNKNOWN,
          shadow_decision: admitted ? (f.admission.binding === "REPRESENTATION" ? SHADOW_DECISION.REPRESENTATION_BIND : SHADOW_DECISION.DIRECT_BIND) : SHADOW_DECISION.NOT_BOUND,
          reasons: e?.reasons || [], authorizing_claim: `canonical admission ${f.admission?.status} (${f.admission?.binding})`,
          old_admission: `CANONICAL ${f.admission?.status}`, visible_today: admitted && f.status !== "UNBOUND" ? true : "CARD_ONLY",
          source_evidence: e?.provenance || [], scope: d?.scope ?? "UNKNOWN", polarity: "AFFIRMED",
          diagnostics: [], inherits_from: d ? [d.referent_id] : [],
        });
      });
    }
    // Candidates are the figures the old binder built from text; referents it never figured are not its candidates.
    return comparisons.filter((c) => c.old_decision?.figure_id).map((c) => record("P01-SOURCE-PRIMITIVE", c.old_decision.figure_id, {
      label: (c.terms || []).join(" / "), input_kind: "SOURCE_TEXT",
      semantic: { status: c.new_decision?.semantic ?? "UNKNOWN", sense: c.new_decision?.sense ?? null },
      relation: c.new_decision?.kind === "IDENTITY" || c.new_decision?.kind === "IDENTITY_NOT_BUILDABLE" ? RELATION.IDENTITY : c.new_decision?.kind === "REPRESENTATION" ? RELATION.REPRESENTATION : RELATION.UNKNOWN,
      shadow_decision: c.new_decision?.kind === "IDENTITY" || c.new_decision?.kind === "IDENTITY_NOT_BUILDABLE" ? SHADOW_DECISION.DIRECT_BIND
        : c.new_decision?.kind === "REPRESENTATION" ? SHADOW_DECISION.REPRESENTATION_BIND : c.new_decision ? SHADOW_DECISION.NOT_BOUND : SHADOW_DECISION.OBSERVED_UNCLASSIFIED,
      reasons: c.reason ? c.reason.split(", ") : [],
      authorizing_claim: "shape word + sentence-window numbers (G3)",
      old_admission: c.old_decision ? `${c.old_decision.kind}${c.old_decision.primitive ? ` ${c.old_decision.primitive}` : ""}` : "NO_FIGURE",
      visible_today: Boolean(c.old_decision?.draws) || (c.old_decision?.kind === "UNBOUND" ? "CARD_ONLY" : false),
      source_evidence: c.evidence || [], scope: c.new_decision?.scope ?? "UNKNOWN", polarity: "AFFIRMED",
      diagnostics: [c.difference], inherits_from: c.referent_id ? [c.referent_id] : [],
    }));
  },

  declaredPrimitives({ graph, artifact }) {
    return (graph?.primitiveFigures?.figures || []).filter((f) => DATA_PRIMITIVES.has(f.primitive)).map((f) => record("P02-DECLARED-DATA-PRIMITIVE", f.id, {
      label: `${f.primitive} ${f.evidence?.name ?? ""}`, input_kind: "DECLARED_DATA",
      semantic: { status: "NOT_APPLICABLE", sense: null }, relation: RELATION.IDENTITY, shadow_decision: SHADOW_DECISION.OBSERVED_DECLARED,
      reasons: [], authorizing_claim: `declared columns ${JSON.stringify(f.frame?.columns ?? [])}; frame ${f.frame?.coordinate_system ?? "UNSTATED"}; topology ${f.frame?.topology ?? ""}`,
      declaration: {
        declared_by: String(artifact?.format || "").toLowerCase() === "csv" && f.evidence?.name === (artifact?.title || "uploaded CSV") ? "CSV_UPLOAD" : "SOURCE_TABLE_IN_TEXT",
        representation_type: f.primitive, columns: f.frame?.columns ?? [], coordinate_system: f.frame?.coordinate_system ?? null, units: f.frame?.units ?? null,
        order: f.frame?.order ?? f.parameters?.order_by ?? null,
        note: "structured declaration, not source-text inference; the semantic gate does not reinterpret declared columns",
      },
      old_admission: f.status, visible_today: f.status !== "UNBOUND", source_evidence: [{ id: f.evidence?.name ?? null, text: f.evidence?.excerpt ?? null }],
      scope: "NOT_APPLICABLE", polarity: "NOT_APPLICABLE",
    }));
  },

  canonicalProfile({ graph, gate, view }) {
    const profile = graph?.mathematicalRendererProfile;
    const visible = view.profile_renders_3d ? (view.branch === "PROFILE_RENDERER" ? "VISIBLE" : "LATENT") : false;
    return (profile?.objects || []).map((o, i) => {
      if (o.type === "SPHERE") {
        const spheres = gate.decisions.filter((d) => d.head === "SPHERE");
        const admitted = spheres.find((d) => d.identity.primitive === "3D.PRIMITIVE.SPHERE" || d.representation.primitive === "3D.PRIMITIVE.SPHERE");
        const base = fromGateDecision(admitted ?? spheres[0]);
        return record("P03-CANONICAL-PROFILE-3D", `profile-object-${i}`, {
          label: `${o.type} ${o.sourceStatus} "${o.label}"`, input_kind: "ANALYSER_TERMS", ...base,
          relation: RELATION.REPRESENTATION,
          authorizing_claim: "analyser TERM 'SPHERE' (labelled EXPLICIT) → adapter CANONICAL",
          old_admission: `canRender3D=${view.profile_renders_3d}, branch=${view.branch}`, visible_today: visible,
          diagnostics: !admitted && visible ? ["CANONICAL_SPHERE_DISAGREEMENT"] : [], inherits_from: spheres.map((d) => d.referent_id),
        });
      }
      return record("P03-CANONICAL-PROFILE-3D", `profile-object-${i}`, {
        label: `${o.type} ${o.sourceStatus ?? ""} "${o.label}"`, input_kind: "ANALYSER_TERMS", relation: RELATION.REPRESENTATION,
        reasons: ["OBJECT_TYPE_NOT_CLASSIFIED_BY_GATE"], authorizing_claim: `analyser term → ${o.representationType ?? ""}`,
        old_admission: `canRender3D=${view.profile_renders_3d}, branch=${view.branch}`, visible_today: visible,
      });
    });
  },

  s5Structural({ graph }) {
    return (graph?.structuralScientificFigures || []).map((f) => {
      const ids = f.evidence_ids || [];
      // Function figures cite graph evidence; matrix figures carry their own source text and claims in the payload.
      const excerpt = f.payload?.source_text ?? (f.provenance || [])[0]?.excerpt ?? null;
      const contextScope = f.payload?.context_scope ?? null;
      const scope = contextScope ? (/HYPOTHESIS|PROOF_LOCAL/.test(contextScope) ? "SUPPOSITION" : "ASSERTED") : scopeOfExcerpt(excerpt, f.payload?.symbol).scope;
      const isFunction = f.figure_type === "FUNCTION_EQUATION_SYSTEM";
      return record("P04-S5-STRUCTURAL", f.figure_id, {
        label: f.title, input_kind: isFunction ? "ANALYSER_TERMS + PARSER_EQUATIONS" : "MATH_STRUCTURES",
        semantic: { status: "UNKNOWN", sense: null }, relation: RELATION.REPRESENTATION, shadow_decision: SHADOW_DECISION.OBSERVED_UNCLASSIFIED,
        reasons: ["STRUCTURE_NOT_CLASSIFIED_BY_GATE"],
        authorizing_claim: isFunction ? "analyser TERM 'FUNCTION' and/or parser equation candidates — no support gate applies"
          : `math-structure record, support_status ${f.payload?.support_status ?? "absent"} (G2 admits EXPLICIT / DERIVED)`,
        represented_object: f.payload?.symbol ?? f.title, support_status: f.payload?.support_status ?? null, context_scope: contextScope,
        old_admission: f.render_status, visible_today: f.render_status !== "SUPPORT_REFUSED",
        source_evidence: [...evidenceOf(graph, ids), ...(f.provenance || []).map((p) => ({ id: p.id ?? null, text: p.excerpt ?? null })),
          ...(f.payload?.source_text ? [{ id: `page ${f.payload.page ?? "?"}`, text: String(f.payload.source_text).slice(0, 200) }] : []),
          ...(f.payload?.source_claims || []).slice(0, 3).map((c) => ({ id: c.support ?? null, text: String(c.source_text ?? c.claim ?? "").slice(0, 200) }))],
        scope, polarity: scopeOfExcerpt(excerpt, f.payload?.symbol).polarity,
        diagnostics: isFunction ? ["NO_SUPPORT_GATE_FOR_FUNCTION_FIGURE"] : [],
      });
    });
  },

  s5Data({ graph }) {
    return (graph?.dataScientificFigures || []).map((f) => record("P05-S5-DATA", f.figure_id, {
      label: f.title, input_kind: "DECLARED_DATA", semantic: { status: "NOT_APPLICABLE", sense: null }, relation: RELATION.REPRESENTATION,
      shadow_decision: SHADOW_DECISION.OBSERVED_DECLARED, authorizing_claim: `source numeric dataset ${f.dataset_id ?? ""} (source_status SOURCE_DEFINED)`,
      old_admission: f.render_status, visible_today: true, source_evidence: (f.provenance || []).map((p) => ({ id: p.id ?? null, text: p.excerpt ?? null })),
      scope: "NOT_APPLICABLE", polarity: "NOT_APPLICABLE",
    }));
  },

  sketches({ graph, gate }) {
    const math = graph?.mathematicalRepresentation;
    if (!math) return [];
    const panel = figuresForProfile(math, { limit: 6 });
    const shown = new Set(panel.figures.map((f) => f.representation));
    const listed = new Set(panel.notShown);
    return (math.representation_candidates || []).filter((c) => c.renderer_status === "AVAILABLE").map((c) => {
      const term = String(c.representation).toUpperCase();
      const binding = bindingFor(term);
      const head = { MANIFOLD: "MANIFOLD", ORBIT: "ORBIT" }[term];
      const related = head ? gate.decisions.filter((d) => d.head === head) : [];
      const repBound = related.find((d) => d.representation.status === "REPRESENTATION_BIND");
      const excerpt = c.evidence?.[0]?.originalText ?? null;
      const diagnostics = [];
      if (binding?.bound && Object.keys(binding.parameters || {}).length) diagnostics.push(`SKETCH_DEFAULTS_INJECTED ${JSON.stringify(binding.parameters)}`);
      if (binding?.objects?.includes("GROUND_BOUNDARY")) diagnostics.push("SKETCH_SCENE_FROM_ANOTHER_PHENOMENON (GROUND_BOUNDARY)");
      const base = head
        ? (repBound ? fromGateDecision(repBound) : { semantic: { status: related[0]?.semantic.status ?? "UNKNOWN", sense: related[0]?.semantic.sense ?? null },
            shadow_decision: related.length ? SHADOW_DECISION.NOT_BOUND : SHADOW_DECISION.OBSERVED_UNCLASSIFIED,
            reasons: related.length ? related.flatMap((d) => d.representation.reasons) : ["NO_GATE_REFERENT"] })
        : { semantic: { status: "UNKNOWN", sense: null }, shadow_decision: SHADOW_DECISION.OBSERVED_UNCLASSIFIED, reasons: ["SKETCH_TERM_NOT_CLASSIFIED_BY_GATE"] };
      if (head && !repBound && shown.has(term)) diagnostics.push("SKETCH_DISAGREEMENT");
      const scoped = scopeOfExcerpt(excerpt, term.toLowerCase().replace(/_/g, " "));
      return record("P06-SKETCH-PIPELINE", `sketch-${term}`, {
        label: term, input_kind: "ANALYSER_TERMS", ...base, relation: RELATION.REPRESENTATION,
        authorizing_claim: `analyser TERM ${term} (${c.status}) + capability table AVAILABLE`,
        scene: binding?.bound ? binding.objects : null, binding_note: binding?.note ?? null,
        old_admission: shown.has(term) ? "DRAWN" : listed.has(term) ? "DRAWN_NOT_SHOWN (listed)" : `NOT_DRAWN (${binding?.reason ?? "trace"})`,
        visible_today: shown.has(term) ? true : listed.has(term) ? "LISTED" : false,
        source_evidence: (c.evidence || []).slice(0, 2).map((e) => ({ id: null, text: String(e.originalText || "").slice(0, 200) })),
        scope: scoped.scope, polarity: scoped.polarity, diagnostics, inherits_from: related.map((d) => d.referent_id),
      });
    });
  },

  researchGraph({ graph }) {
    return (graph?.nodes || []).map((n) => record("P07-RESEARCH-GRAPH", n.id, {
      label: `${n.type}: ${String(n.label ?? "").slice(0, 60)}`, input_kind: "SOURCE_TEXT",
      semantic: { status: "NOT_APPLICABLE", sense: null }, relation: RELATION.DOCUMENT_STRUCTURE, shadow_decision: SHADOW_DECISION.NOT_APPLICABLE,
      reasons: ["DOCUMENT_STRUCTURE_NOT_A_MATHEMATICAL_OBJECT_DEPICTION"], authorizing_claim: `research-graph node (${n.type})`,
      old_admission: "graph node", visible_today: "STRUCTURE_VIEW", source_evidence: evidenceOf(graph, n.evidenceIds || []).slice(0, 2),
      scope: "NOT_APPLICABLE", polarity: "NOT_APPLICABLE",
    }));
  },

  phenomenaSchematic({ graph, phen }) {
    return [...phen.values()].map((info) => record("P08-PHENOMENON-SCHEMATIC", info.p.phenomenon_id, {
      ...phenomenonFields(info), old_admission: `phenomenon renderer ${info.drawnAs} (requirement ${info.requirement})`, visible_today: "SELECTABLE_IN_PHENOMENON_VIEW",
      drawn_as: info.drawnAs,
    }));
  },

  phenomenaInspector({ phen }) {
    return [...phen.values()].map((info) => record("P09-PHENOMENON-INSPECTOR", info.p.phenomenon_id, {
      ...phenomenonFields(info), old_admission: "listed in the PHENOMENON view", visible_today: true,
    }));
  },

  behaviors({ graph, phen }) {
    return (graph?.behaviors || []).map((b) => {
      const up = phen.get(b.source_phenomenon_id);
      const family = b.behavior_family?.value ?? null;
      const own = phenomenonSense(family, evidenceOf(graph, b.evidenceIds || []).map((e) => e.text));
      const mismatch = (up && up.sense.physical === false) || own.physical === false;
      return record("P10-BEHAVIOR-MAP", b.behavior_id, {
        label: `${family} (${b.status})`, input_kind: "PHENOMENA", semantic: mismatch ? { status: "KNOWN", sense: up?.sense.sense ?? own.sense } : { status: "UNKNOWN", sense: null },
        relation: RELATION.REPRESENTATION, shadow_decision: mismatch ? SHADOW_DECISION.NOT_BOUND : SHADOW_DECISION.OBSERVED_UNCLASSIFIED,
        reasons: mismatch ? ["SEMANTIC_TYPE_MISMATCH"] : ["BEHAVIOR_NOT_CLASSIFIED_BY_GATE"], authorizing_claim: `behavior family ${family} from phenomenon ${b.source_phenomenon_id ?? "none"}`,
        old_admission: b.status, visible_today: true, source_evidence: evidenceOf(graph, b.evidenceIds || []).slice(0, 2),
        scope: up?.scope ?? "UNKNOWN", polarity: up?.polarity ?? "UNKNOWN",
        diagnostics: mismatch ? ["INHERITS_MATHEMATICAL_TERM_AS_PHENOMENON"] : [], inherits_from: b.source_phenomenon_id ? [b.source_phenomenon_id] : [],
      });
    });
  },

  integrated({ graph, phen, byBehavior }) {
    return (graph?.integratedVisualModel?.components || []).map((c) => {
      let base = { semantic: { status: "UNKNOWN", sense: null }, shadow_decision: SHADOW_DECISION.OBSERVED_UNCLASSIFIED, reasons: ["COMPONENT_NOT_CLASSIFIED_BY_GATE"], diagnostics: [] };
      const up = c.source_phenomenon_id ? phen.get(c.source_phenomenon_id) : null;
      const beh = c.source_behavior_id ? byBehavior.get(c.source_behavior_id) : null;
      if ((up && up.sense.physical === false) || (beh && beh.shadow_decision === SHADOW_DECISION.NOT_BOUND)) {
        base = { semantic: { status: "KNOWN", sense: up?.sense.sense ?? beh?.semantic.sense }, shadow_decision: SHADOW_DECISION.NOT_BOUND, reasons: ["SEMANTIC_TYPE_MISMATCH"], diagnostics: ["INHERITS_MATHEMATICAL_TERM_AS_PHENOMENON"] };
      }
      if (c.component_type === "SOURCE_DATA_FIGURE") base = { semantic: { status: "NOT_APPLICABLE", sense: null }, shadow_decision: SHADOW_DECISION.OBSERVED_DECLARED, reasons: [], diagnostics: [] };
      return record("P11-INTEGRATED-MODEL", c.component_id, {
        label: `${c.component_type}: ${c.label}`, input_kind: "GRAPH", relation: RELATION.REPRESENTATION, ...base,
        authorizing_claim: `composed from ${c.source_phenomenon_id ? `phenomenon ${c.source_phenomenon_id}` : c.source_behavior_id ? `behavior ${c.source_behavior_id}` : c.component_type}`,
        old_admission: c.representation_status ?? null, visible_today: true, source_evidence: evidenceOf(graph, c.evidence_ids || []).slice(0, 2),
        inherits_from: [c.source_phenomenon_id, c.source_behavior_id].filter(Boolean),
      });
    });
  },

  signature({ graph, phen }) {
    const fams = graph?.phenomenonSignature?.phenomenon_families?.values || [];
    return fams.map((family) => {
      const ups = [...phen.values()].filter((i) => i.family === family);
      const mismatch = ups.length > 0 && ups.every((i) => i.sense.physical === false);
      return record("P12-PHENOMENON-SIGNATURE", `family-${family}`, {
        label: family, input_kind: "PHENOMENA", semantic: mismatch ? { status: "KNOWN", sense: ups[0].sense.sense } : { status: "UNKNOWN", sense: null },
        relation: RELATION.REPRESENTATION, shadow_decision: mismatch ? SHADOW_DECISION.NOT_BOUND : SHADOW_DECISION.OBSERVED_UNCLASSIFIED,
        reasons: mismatch ? ["SEMANTIC_TYPE_MISMATCH"] : ["FAMILY_NOT_CLASSIFIED_BY_GATE"], authorizing_claim: `signature family from ${ups.length} phenomenon record(s)`,
        old_admission: "signature family", visible_today: true, diagnostics: mismatch ? ["INHERITS_MATHEMATICAL_TERM_AS_PHENOMENON"] : [],
        inherits_from: ups.map((i) => i.p.phenomenon_id),
      });
    });
  },

  find({ graph, mismatchedFamilies }) {
    return (graph?.findInPcs?.candidates || []).map((c, i) => record("P13-FIND-IN-PCS", c.candidate_id ?? `candidate-${i}`, {
      label: c.dataset_id ?? c.title ?? `candidate ${i + 1}`, input_kind: "SIGNATURE", semantic: { status: "NOT_APPLICABLE", sense: null }, relation: RELATION.SEARCH_RESULT,
      shadow_decision: SHADOW_DECISION.NOT_APPLICABLE, reasons: [], authorizing_claim: "signature search plan", old_admission: c.status ?? null, visible_today: true,
      diagnostics: mismatchedFamilies.length ? [`SEARCH_BUILT_ON_UNSUPPORTED_FAMILIES ${mismatchedFamilies.join(",")}`] : [],
    }));
  },

  matching({ graph, mismatchedFamilies }) {
    const m = graph?.observationMatching;
    if (!m || m.status === "NO_CANDIDATE") return [];
    return [record("P14-OBSERVATION-MATCHING", m.matching_id ?? "matching", {
      label: `matching ${m.status}`, input_kind: "FIND CANDIDATE", semantic: { status: "NOT_APPLICABLE", sense: null }, relation: RELATION.SEARCH_RESULT,
      shadow_decision: SHADOW_DECISION.NOT_APPLICABLE, authorizing_claim: "first find candidate", old_admission: m.status, visible_today: true,
      diagnostics: mismatchedFamilies.length ? [`MATCHING_BUILT_ON_UNSUPPORTED_FAMILIES ${mismatchedFamilies.join(",")}`] : [],
    })];
  },

  capabilities({ graph, phen }) {
    return (graph?.rendererCapabilities?.records || []).map((r, i) => {
      const up = r.source_phenomenon_id ? phen.get(r.source_phenomenon_id) : null;
      const mismatch = up && up.sense.physical === false;
      return record("P15-CAPABILITY-LABELS", r.component_id ?? `capability-${i}`, {
        label: `${r.renderer} ${r.status} (${r.family})`, input_kind: "GRAPH", relation: RELATION.LABEL,
        semantic: mismatch ? { status: "KNOWN", sense: up.sense.sense } : { status: "UNKNOWN", sense: null },
        shadow_decision: mismatch ? SHADOW_DECISION.NOT_BOUND : SHADOW_DECISION.OBSERVED_UNCLASSIFIED,
        reasons: mismatch ? ["SEMANTIC_TYPE_MISMATCH"] : ["LABEL_NOT_CLASSIFIED_BY_GATE"], authorizing_claim: `renderer routing ${r.status}`,
        old_admission: r.status, visible_today: "LABEL", inherits_from: r.source_phenomenon_id ? [r.source_phenomenon_id] : [],
      });
    });
  },

  mathInspector({ graph, gate }) {
    const math = graph?.mathematicalRepresentation;
    const entries = [...(math?.mathematical_objects || []).map((o) => ["object", o]), ...(math?.spaces || []).map((o) => ["space", o])];
    const HEAD = { SPHERE: "SPHERE", BALL: "BALL", MANIFOLD: "MANIFOLD", ORBIT: "ORBIT" };
    return entries.map(([kind, o], i) => {
      const value = String(o.value).toUpperCase();
      const related = HEAD[value] ? gate.decisions.filter((d) => d.head === HEAD[value]) : [];
      const excerpt = o.evidence?.[0]?.originalText ?? null;
      return record("P16-MATH-INSPECTOR", `${kind}-${value}-${i}`, {
        label: `${kind} ${value}`, input_kind: "SOURCE_TEXT",
        semantic: related.length ? { status: related[0].semantic.status, sense: related[0].semantic.sense } : { status: "UNKNOWN", sense: null },
        relation: RELATION.LABEL, shadow_decision: related.length ? fromGateDecision(related[0]).shadow_decision : SHADOW_DECISION.OBSERVED_UNCLASSIFIED,
        reasons: related.length ? fromGateDecision(related[0]).reasons : ["TERM_NOT_CLASSIFIED_BY_GATE"],
        authorizing_claim: `regex term match, displayed as ${o.status}`, displayed_status: o.status, shadow_claim_kind: "TERM",
        old_admission: `displayed ${o.status}`, visible_today: "LABEL", source_evidence: excerpt ? [{ id: null, text: String(excerpt).slice(0, 200) }] : [],
        ...scopeOfExcerpt(excerpt, value.toLowerCase()), diagnostics: o.status === "EXPLICIT" ? ["EXPLICIT_IS_A_TERM_MATCH"] : [],
        inherits_from: related.map((d) => d.referent_id),
      });
    });
  },

  formula({ graph, corpus }) {
    const a = graph?.formulaAlignment;
    if (!a) return [];
    return (a.matched || []).map((m, i) => {
      let decision = { status: "NOT_EVALUATED", detail: "no corpus object was passed to the shadow" };
      if (corpus && typeof corpus.get === "function") {
        const d = decideFigures({ ...a, matched: [m] }, corpus);
        decision = d.licensed.length
          ? { status: "LICENSED", figure_kinds: d.licensed.map((x) => x.figure_kind), authorization: d.licensed.map((x) => x.authorization) }
          : { status: "REFUSED", reasons: d.refused.map((x) => x.authorization ?? x.reason) };
      }
      return record("P17-FORMULA", m.paper_relation_id ?? `alignment-${i}`, {
        label: `${m.formula_id} ← ${m.expression}`, input_kind: "SOURCE_TEXT relations × corpus",
        formula_alignment: { status: m.status, formula_id: m.formula_id, expression: m.expression, paper_support_status: m.paper_support_status, paper_context_scope: m.paper_context_scope },
        formula_decision: decision,
        semantic_authorization: { status: "UNKNOWN", detail: "the semantic gate does not classify formula meaning in Phase 3A.1" },
        representation_admission: { status: "NONE_VISIBLE", detail: "no runtime consumer draws a licensed figure" },
        semantic: { status: "UNKNOWN", sense: null }, relation: RELATION.UNKNOWN, shadow_decision: SHADOW_DECISION.OBSERVED_UNCLASSIFIED,
        reasons: ["FORMULA_ALIGNMENT_IS_NOT_SEMANTIC_AUTHORIZATION"], authorizing_claim: "structural match to a corpus signature",
        old_admission: "attached to graph; not decided at runtime", visible_today: false,
        scope: /HYPOTHESIS|PROOF_LOCAL/.test(m.paper_context_scope || "") ? "SUPPOSITION" : m.paper_context_scope ? "ASSERTED" : "UNKNOWN", polarity: "UNKNOWN",
        source_evidence: [{ id: m.paper_relation_id ?? null, text: m.expression ?? null }],
      });
    });
  },
};

/** Run every Workspace observer. Returns records per producer id. */
export function observeProducers({ graph, artifact, gate, comparisons, view, corpus = null }) {
  const phen = phenomenonRecords(graph);
  const mismatchedFamilies = [...new Set([...phen.values()].filter((i) => i.sense.physical === false).map((i) => i.family))];
  const ctx = { graph, artifact, gate, comparisons, view, corpus, phen, mismatchedFamilies, byBehavior: new Map() };
  const out = {};
  const run = (id, name) => { out[id] = OBSERVERS[name](ctx); return out[id]; };
  run("P01-SOURCE-PRIMITIVE", "sourcePrimitives");
  run("P02-DECLARED-DATA-PRIMITIVE", "declaredPrimitives");
  run("P03-CANONICAL-PROFILE-3D", "canonicalProfile");
  run("P04-S5-STRUCTURAL", "s5Structural");
  run("P05-S5-DATA", "s5Data");
  run("P06-SKETCH-PIPELINE", "sketches");
  run("P07-RESEARCH-GRAPH", "researchGraph");
  run("P08-PHENOMENON-SCHEMATIC", "phenomenaSchematic");
  run("P09-PHENOMENON-INSPECTOR", "phenomenaInspector");
  for (const b of run("P10-BEHAVIOR-MAP", "behaviors")) ctx.byBehavior.set(b.candidate_id, b);
  run("P11-INTEGRATED-MODEL", "integrated");
  run("P12-PHENOMENON-SIGNATURE", "signature");
  run("P13-FIND-IN-PCS", "find");
  run("P14-OBSERVATION-MATCHING", "matching");
  run("P15-CAPABILITY-LABELS", "capabilities");
  run("P16-MATH-INSPECTOR", "mathInspector");
  run("P17-FORMULA", "formula");
  return out;
}
