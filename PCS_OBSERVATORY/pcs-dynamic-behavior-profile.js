/**
 * pcs-dynamic-behavior-profile.js — PCS Dynamic Behavior Profile V1 (Stage 4)
 *
 * S3 answers WHAT a paper describes (phenomenon / concept semantics).
 * S4 answers HOW IT CHANGES (dynamic behavior semantics) — evidence-backed,
 * deterministic, zero external AI calls.
 *
 * S4 consumes S3 PhenomenonProfile V2 identity/evidence. It does NOT re-parse
 * the paper into an unrelated pipeline, and it does NOT decide how the final
 * image looks (that is S5/S6).
 *
 * HARD SAFETY RULES (must be covered by tests):
 *   - Motion is never inferred merely because something can be drawn spatially.
 *   - Evolution in a Hilbert / state / phase / parameter space is NOT physical
 *     XYZ motion.
 *   - A vector field alone is NOT physical flow.
 *   - A mathematical curve is NOT automatically a particle trajectory.
 *   - A parameter / iteration index is NOT automatically physical time.
 *   - A mathematical rotation is NOT automatically a spinning physical object.
 *   - A periodic equation is NOT automatically a physical wave.
 *   - A mathematical decrease is NOT automatically energy dissipation.
 *   - Association is preserved as association, never upgraded to causation.
 *   - STATIC and UNKNOWN are valid results; movement is never forced.
 *
 * LAYER SEPARATION (do not collapse):
 *   STRUCTURE              = Stage 1 research graph
 *   PHENOMENON PROFILE V2  = Stage 3 (pcs-phenomenon-profile.js)
 *   DYNAMIC BEHAVIOR V1    = this file (Stage 4)
 *   VISUAL LANGUAGE        = Stage 5 (not implemented here)
 */

import { SOURCE_STATUS, PHENOMENON_FAMILY } from "./pcs-phenomenon-profile.js";

export const SCHEMA_VERSION = "pcs-dynamic-behavior-profile-v1";
export const DETECTOR_VERSION = "pcs-dynamic-behavior-detector-v1.0";

// Re-export SOURCE_STATUS so consumers can share the S3/S4 vocabulary.
export { SOURCE_STATUS };

// ── Behavior family library ───────────────────────────────────────────────────

export const BEHAVIOR_FAMILY = Object.freeze({
  STATIC:            "STATIC",
  TRANSLATION:       "TRANSLATION",
  TRAJECTORY:        "TRAJECTORY",
  ROTATION:          "ROTATION",
  OSCILLATION:       "OSCILLATION",
  PROPAGATION:       "PROPAGATION",
  ADVECTION:         "ADVECTION",
  CIRCULATION:       "CIRCULATION",
  DIFFUSION:         "DIFFUSION",
  DEFORMATION:       "DEFORMATION",
  ACCUMULATION:      "ACCUMULATION",
  DISSIPATION:       "DISSIPATION",
  TRANSITION:        "TRANSITION",
  ITERATION:         "ITERATION",
  CONVERGENCE:       "CONVERGENCE",
  DIVERGENCE:        "DIVERGENCE",
  EQUILIBRATION:     "EQUILIBRATION",
  GROWTH:            "GROWTH",
  DECAY:             "DECAY",
  FLUCTUATION:       "FLUCTUATION",
  COUPLED_EVOLUTION: "COUPLED_EVOLUTION",
  UNKNOWN:           "UNKNOWN",
});

// ── Temporal mode ─────────────────────────────────────────────────────────────

export const TEMPORAL_MODE = Object.freeze({
  STATIC:              "STATIC",
  TIME_DEPENDENT:      "TIME_DEPENDENT",
  DISCRETE_TIME:       "DISCRETE_TIME",
  CONTINUOUS_TIME:     "CONTINUOUS_TIME",
  ITERATIVE:           "ITERATIVE",
  PARAMETER_DEPENDENT: "PARAMETER_DEPENDENT",
  SEQUENTIAL:          "SEQUENTIAL",
  EVENT_DRIVEN:        "EVENT_DRIVEN",
  TRANSITIONAL:        "TRANSITIONAL",
  PERIODIC:            "PERIODIC",
  STOCHASTIC:          "STOCHASTIC",
  UNKNOWN:             "UNKNOWN",
});

// ── Dynamic domain ────────────────────────────────────────────────────────────

export const DYNAMIC_DOMAIN = Object.freeze({
  PHYSICAL_SPACE:      "PHYSICAL_SPACE",
  STATE_SPACE:         "STATE_SPACE",
  PHASE_SPACE:         "PHASE_SPACE",
  HILBERT_SPACE:       "HILBERT_SPACE",
  PARAMETER_SPACE:     "PARAMETER_SPACE",
  CONFIGURATION_SPACE: "CONFIGURATION_SPACE",
  STATISTICAL_SPACE:   "STATISTICAL_SPACE",
  ABSTRACT_DOMAIN:     "ABSTRACT_DOMAIN",
  UNKNOWN:             "UNKNOWN",
});

// Domains that are explicitly NON-physical — physical motion must never be
// asserted for behavior evolving in these domains without separate evidence.
const NON_PHYSICAL_DOMAINS = Object.freeze([
  DYNAMIC_DOMAIN.STATE_SPACE,
  DYNAMIC_DOMAIN.PHASE_SPACE,
  DYNAMIC_DOMAIN.HILBERT_SPACE,
  DYNAMIC_DOMAIN.PARAMETER_SPACE,
  DYNAMIC_DOMAIN.CONFIGURATION_SPACE,
  DYNAMIC_DOMAIN.STATISTICAL_SPACE,
  DYNAMIC_DOMAIN.ABSTRACT_DOMAIN,
]);

// ── Directionality ────────────────────────────────────────────────────────────

export const DIRECTIONALITY = Object.freeze({
  UNDIRECTED:      "UNDIRECTED",
  FORWARD:         "FORWARD",
  BACKWARD:        "BACKWARD",
  BIDIRECTIONAL:   "BIDIRECTIONAL",
  RADIAL_OUTWARD:  "RADIAL_OUTWARD",
  RADIAL_INWARD:   "RADIAL_INWARD",
  CIRCULATORY:     "CIRCULATORY",
  OSCILLATORY:     "OSCILLATORY",
  GRADIENT_ALIGNED:"GRADIENT_ALIGNED",
  SOURCE_TO_SINK:  "SOURCE_TO_SINK",
  STATE_TO_STATE:  "STATE_TO_STATE",
  UNKNOWN:         "UNKNOWN",
});

// ── Trajectory kind (safety) ──────────────────────────────────────────────────

export const TRAJECTORY_KIND = Object.freeze({
  PHYSICAL_TRAJECTORY:    "PHYSICAL_TRAJECTORY",
  STATE_SPACE_TRAJECTORY: "STATE_SPACE_TRAJECTORY",
  PHASE_SPACE_TRAJECTORY: "PHASE_SPACE_TRAJECTORY",
  PARAMETER_PATH:         "PARAMETER_PATH",
  GEOMETRIC_CURVE:        "GEOMETRIC_CURVE",
  ABSTRACT_TRAJECTORY:    "ABSTRACT_TRAJECTORY",
  UNKNOWN:                "UNKNOWN",
});

// ── Rotation kind (safety) ────────────────────────────────────────────────────

export const ROTATION_KIND = Object.freeze({
  PHYSICAL_ROTATION:       "PHYSICAL_ROTATION",
  COORDINATE_ROTATION:     "COORDINATE_ROTATION",
  SYMMETRY_TRANSFORMATION: "SYMMETRY_TRANSFORMATION",
  STATE_ROTATION:          "STATE_ROTATION",
  PARAMETER_ROTATION:      "PARAMETER_ROTATION",
  ABSTRACT_TRANSFORMATION: "ABSTRACT_TRANSFORMATION",
  UNKNOWN:                 "UNKNOWN",
});

// ── Driver → response relation ────────────────────────────────────────────────

export const DRIVER_RELATION = Object.freeze({
  CAUSAL:      "CAUSAL",
  ASSOCIATION: "ASSOCIATION",
  UNKNOWN:     "UNKNOWN",
});

// ── Renderer motion requirement (requirements only — not implemented here) ─────

export const MOTION_REQUIREMENT = Object.freeze({
  PLAYBACK:         "PLAYBACK",
  INTERPOLATION:    "INTERPOLATION",
  TRAIL:            "TRAIL",
  VECTOR_ANIMATION: "VECTOR_ANIMATION",
  FIELD_EVOLUTION:  "FIELD_EVOLUTION",
  MORPH:            "MORPH",
  STATE_SEQUENCE:   "STATE_SEQUENCE",
  ITERATION_SLIDER: "ITERATION_SLIDER",
  TIME_SLIDER:      "TIME_SLIDER",
  PARAMETER_SLIDER: "PARAMETER_SLIDER",
  LOOP:             "LOOP",
  PHASE_CONTROL:    "PHASE_CONTROL",
  NOT_APPLICABLE:   "NOT_APPLICABLE",
  UNKNOWN:          "UNKNOWN",
});

// ── Field / descriptor factories (mirror S3 style) ────────────────────────────

export function makeBehaviorField({ value, evidenceRef = null, sourceStatus = SOURCE_STATUS.UNKNOWN }) {
  return Object.freeze({
    value: String(value),
    evidenceRef: evidenceRef ? String(evidenceRef) : null,
    sourceStatus: sourceStatus in SOURCE_STATUS ? sourceStatus : SOURCE_STATUS.UNKNOWN,
  });
}

export function makeStateTransition({
  from_state = null,
  to_state = null,
  trigger = null,
  condition = null,
  reversibility = "UNKNOWN",
  evidenceRef = null,
}) {
  return Object.freeze({
    from_state: from_state ? String(from_state) : null,
    to_state: to_state ? String(to_state) : null,
    trigger: trigger ? String(trigger) : null,
    condition: condition ? String(condition) : null,
    reversibility: String(reversibility),
    evidenceRef: evidenceRef ? String(evidenceRef) : null,
  });
}

export function makeObservableRequirement({ name, description, required = true, evidenceRef = null }) {
  return Object.freeze({
    name: String(name),
    description: String(description),
    required: Boolean(required),
    evidenceRef: evidenceRef ? String(evidenceRef) : null,
  });
}

export function makeDriverResponse({ driver, response, relation = DRIVER_RELATION.UNKNOWN, evidenceRef = null }) {
  return Object.freeze({
    driver: String(driver),
    response: String(response),
    relation: relation in DRIVER_RELATION ? relation : DRIVER_RELATION.UNKNOWN,
    evidenceRef: evidenceRef ? String(evidenceRef) : null,
  });
}

export function makeDynamicBehaviorProfileV1({
  artifact_id,
  behavior_id,
  source_phenomenon_id = null,
  behavior_family,
  behavior_type = null,
  dynamic_domain,
  temporal_mode = [],
  temporal_variable = null,
  parameter_variable = null,
  initial_state = null,
  intermediate_state = null,
  final_state = null,
  state_variables = [],
  driver = null,
  directionality,
  periodicity = null,
  rate_information = null,
  convergence_target = null,
  state_transition = null,
  behavior_chain = [],
  trajectory_kind = null,
  rotation_kind = null,
  spatial_dependency = null,
  temporal_dependency = null,
  dimension_roles = [],
  observable_requirements = [],
  renderer_motion_requirements = [],
  source_status,
  confidence_status,
  evidence_refs = [],
  status = "DETECTED",
}) {
  return Object.freeze({
    schema_version: SCHEMA_VERSION,
    artifact_id: String(artifact_id),
    behavior_id: String(behavior_id),
    source_phenomenon_id: source_phenomenon_id ? String(source_phenomenon_id) : null,
    behavior_family: makeBehaviorField(typeof behavior_family === "string"
      ? { value: behavior_family } : behavior_family),
    behavior_type: behavior_type ? makeBehaviorField(typeof behavior_type === "string"
      ? { value: behavior_type } : behavior_type) : null,
    dynamic_domain: makeBehaviorField(typeof dynamic_domain === "string"
      ? { value: dynamic_domain } : dynamic_domain),
    temporal_mode: Object.freeze([...temporal_mode]),
    temporal_variable: temporal_variable ? String(temporal_variable) : null,
    parameter_variable: parameter_variable ? String(parameter_variable) : null,
    initial_state: initial_state ? String(initial_state) : null,
    intermediate_state: intermediate_state ? String(intermediate_state) : null,
    final_state: final_state ? String(final_state) : null,
    state_variables: Object.freeze([...state_variables]),
    driver: driver ? (driver.driver ? driver : makeDriverResponse(driver)) : null,
    directionality: makeBehaviorField(typeof directionality === "string"
      ? { value: directionality } : directionality),
    periodicity: periodicity ? makeBehaviorField(typeof periodicity === "string"
      ? { value: periodicity } : periodicity) : null,
    rate_information: rate_information ? String(rate_information) : null,
    convergence_target: convergence_target ? String(convergence_target) : null,
    state_transition: state_transition
      ? (state_transition.from_state !== undefined ? state_transition : makeStateTransition(state_transition))
      : null,
    behavior_chain: Object.freeze([...behavior_chain]),
    trajectory_kind: trajectory_kind ? String(trajectory_kind) : null,
    rotation_kind: rotation_kind ? String(rotation_kind) : null,
    spatial_dependency: spatial_dependency ? String(spatial_dependency) : null,
    temporal_dependency: temporal_dependency ? String(temporal_dependency) : null,
    dimension_roles: Object.freeze(dimension_roles.map((d) => Object.freeze({ ...d }))),
    observable_requirements: Object.freeze(observable_requirements.map((o) => o.name ? o : makeObservableRequirement(o))),
    renderer_motion_requirements: Object.freeze([...renderer_motion_requirements]),
    source_status: makeBehaviorField(typeof source_status === "string"
      ? { value: source_status } : source_status),
    confidence_status: String(confidence_status),
    evidence_refs: Object.freeze([...evidence_refs]),
    status: String(status),
  });
}

// ── Deterministic text helpers (same approach as S3) ──────────────────────────

function evidenceSnippet(text, pattern) {
  const match = text.match(pattern);
  if (!match) return null;
  const start = Math.max(0, match.index - 30);
  const end = Math.min(text.length, match.index + match[0].length + 30);
  return `"…${text.slice(start, end).trim()}…"`;
}

// ── Behavior family detection rules ───────────────────────────────────────────
//
// Order matters only for the primary-family fallback; all matching families are
// collected so a paper can carry multiple behaviors.

const BEHAVIOR_RULES = [
  { family: BEHAVIOR_FAMILY.OSCILLATION,  pattern: /\b(?:oscillat\w*|vibrat\w*|harmonic\s+(?:motion|oscillator)|pendulum|periodic\s+motion)\b/i, label: "oscillation terminology" },
  { family: BEHAVIOR_FAMILY.PROPAGATION,  pattern: /\b(?:propagat\w*|travell?ing\s+wave|wave\s+front|dispersion\s+relation)\b/i, label: "wave-propagation terminology" },
  { family: BEHAVIOR_FAMILY.ADVECTION,    pattern: /\b(?:advection|advective\s+transport|carried\s+by\s+the\s+flow|advected)\b/i, label: "advection terminology" },
  { family: BEHAVIOR_FAMILY.CIRCULATION,  pattern: /\b(?:circulation|overturning|convective\s+cell|recirculation|gyre)\b/i, label: "circulation terminology" },
  { family: BEHAVIOR_FAMILY.DIFFUSION,    pattern: /\b(?:diffusion|diffuse[sd]?|diffusive|Fickian|random\s+walk|spreads?\s+out)\b/i, label: "diffusion terminology" },
  { family: BEHAVIOR_FAMILY.DEFORMATION,  pattern: /\b(?:deformation|deform[s]?|strain\b|bending|stretching|compression|shear\b|flapping|buckling)\b/i, label: "deformation terminology" },
  { family: BEHAVIOR_FAMILY.ROTATION,     pattern: /\b(?:rotation|rotat\w+|angular\s+velocity|spinning|torque|precession)\b/i, label: "rotation terminology" },
  { family: BEHAVIOR_FAMILY.TRAJECTORY,   pattern: /\b(?:trajectory|world[- ]line|integral\s+curve|follows?\s+a\s+(?:path|curve)|orbital\s+path|path\s+of\s+the)\b/i, label: "trajectory terminology" },
  { family: BEHAVIOR_FAMILY.TRANSLATION,  pattern: /\b(?:translational\s+motion|rectilinear\s+motion|uniform\s+motion|linear\s+displacement|moves?\s+linearly)\b/i, label: "translation terminology" },
  { family: BEHAVIOR_FAMILY.ITERATION,    pattern: /\b(?:iterat\w+|successive\s+(?:approximation|application)|repeated\s+(?:convolution|application)|recursion|n-?th\s+(?:step|iterate))\b/i, label: "iteration terminology" },
  { family: BEHAVIOR_FAMILY.CONVERGENCE,  pattern: /\b(?:converg\w+|central\s+limit|asymptotic\w*|approaches?\s+(?:a\s+)?limit|tends?\s+to\s+(?:a\s+)?limit|fixed\s+point|limiting\s+(?:state|distribution))\b/i, label: "convergence terminology" },
  { family: BEHAVIOR_FAMILY.DIVERGENCE,   pattern: /\b(?:diverg\w+|blow[- ]?up|finite[- ]time\s+singularity|grows?\s+without\s+bound|unbounded\s+growth)\b/i, label: "divergence terminology" },
  { family: BEHAVIOR_FAMILY.EQUILIBRATION,pattern: /\b(?:equilibrat\w+|relaxation\s+to\s+(?:equilibrium|steady)|thermaliz\w+|settles?\s+(?:to|into))\b/i, label: "equilibration terminology" },
  { family: BEHAVIOR_FAMILY.ACCUMULATION, pattern: /\b(?:accumulat\w+|build[- ]?up|storage|deposition|aggregat\w+|collects?\b)\b/i, label: "accumulation terminology" },
  { family: BEHAVIOR_FAMILY.DISSIPATION,  pattern: /\b(?:dissipat\w+|viscous\s+(?:dissipation|damping)|energy\s+(?:loss|dissipation)|attenuat\w+)\b/i, label: "dissipation terminology" },
  { family: BEHAVIOR_FAMILY.TRANSITION,   pattern: /\b(?:phase\s+transition|regime\s+(?:change|shift)|bifurcation|onset\s+of|laminar[- ]to[- ]turbulent|tipping\s+point|transitions?\s+from)\b/i, label: "transition terminology" },
  { family: BEHAVIOR_FAMILY.GROWTH,       pattern: /\b(?:exponential\s+growth|amplification|grows?\s+(?:exponentially|over\s+time)|growth\s+rate)\b/i, label: "growth terminology" },
  { family: BEHAVIOR_FAMILY.DECAY,        pattern: /\b(?:exponential\s+decay|decays?\b|damped\s+(?:oscillation|mode)|decay\s+rate)\b/i, label: "decay terminology" },
  { family: BEHAVIOR_FAMILY.FLUCTUATION,  pattern: /\b(?:fluctuat\w+|stochastic\s+(?:forcing|perturbation)|random\s+(?:fluctuation|noise)|noise[- ]driven)\b/i, label: "fluctuation terminology" },
  { family: BEHAVIOR_FAMILY.COUPLED_EVOLUTION, pattern: /\b(?:coupled\s+(?:evolution|system|dynamics)|mutually\s+coupled|feedback\s+loop|interacting\s+(?:fields|components))\b/i, label: "coupled-evolution terminology" },
  { family: BEHAVIOR_FAMILY.STATIC,       pattern: /\b(?:steady[- ]state|time[- ]independent|static\s+(?:structure|configuration|geometry|solution)|stationary\b|does\s+not\s+(?:change|evolve)|independent\s+of\s+time)\b/i, label: "static-structure terminology" },
];

function detectBehaviors(text) {
  const hits = [];
  const seen = new Set();
  for (const rule of BEHAVIOR_RULES) {
    const m = text.match(rule.pattern);
    if (m && !seen.has(rule.family)) {
      seen.add(rule.family);
      hits.push({ family: rule.family, match: m[0], snippet: evidenceSnippet(text, rule.pattern), label: rule.label });
    }
  }
  return hits;
}

// ── Dynamic domain detection ──────────────────────────────────────────────────
//
// Abstract/mathematical domains are checked BEFORE physical space so that a
// quantum paper mentioning "Hilbert space" is never mislabelled PHYSICAL_SPACE
// even when incidental spatial words appear.

function detectDynamicDomain(text) {
  if (/\bHilbert\s+space\b/i.test(text)) return DYNAMIC_DOMAIN.HILBERT_SPACE;
  if (/\bphase\s+space\b/i.test(text)) return DYNAMIC_DOMAIN.PHASE_SPACE;
  if (/\bconfiguration\s+space\b/i.test(text)) return DYNAMIC_DOMAIN.CONFIGURATION_SPACE;
  if (/\bstate[- ]space\b|\bstate\s+space\b/i.test(text)) return DYNAMIC_DOMAIN.STATE_SPACE;
  if (/\b(?:parameter\s+space|parameter[- ]space)\b|λ\s*∈/i.test(text)) return DYNAMIC_DOMAIN.PARAMETER_SPACE;
  if (/\b(?:probability\s+(?:space|distribution)|statistical\s+(?:ensemble|space)|distribution\s+over|random\s+variables?)\b/i.test(text))
    return DYNAMIC_DOMAIN.STATISTICAL_SPACE;
  if (/\b(?:function\s+space|Banach\s+space|operator\s+algebra|abstract\s+(?:space|domain)|Riemannian\s+manifold|smooth\s+manifold)\b/i.test(text))
    return DYNAMIC_DOMAIN.ABSTRACT_DOMAIN;
  if (/\b(?:physical\s+space|three[- ]dimensional\s+space|spatial\s+(?:domain|coordinates)|position\s+in\s+space|physical\s+volume|Ω\s*⊂\s*ℝ[³3]|ℝ[³3])\b/i.test(text))
    return DYNAMIC_DOMAIN.PHYSICAL_SPACE;
  return DYNAMIC_DOMAIN.UNKNOWN;
}

// ── Temporal mode detection (multi-valued) ────────────────────────────────────

function detectTemporalModes(text) {
  const modes = [];
  const add = (m) => { if (!modes.includes(m)) modes.push(m); };
  if (/\b(?:periodic|period\s+T|oscillat\w*|harmonic|cyclic)\b/i.test(text)) add(TEMPORAL_MODE.PERIODIC);
  if (/\b(?:iterat\w+|n-?th\s+iterate|repeated\s+application|successive\s+approximation)\b/i.test(text)) add(TEMPORAL_MODE.ITERATIVE);
  if (/\b(?:discrete[- ]time|time\s+step|step\s+n|x_?n|ρ_?n|k-?th\s+step)\b/i.test(text)) add(TEMPORAL_MODE.DISCRETE_TIME);
  if (/\b(?:continuous[- ]time|dt\b|d\/dt|∂\/∂t|time\s+derivative)\b/i.test(text)) add(TEMPORAL_MODE.CONTINUOUS_TIME);
  if (/\b(?:time[- ]dependent|time\s+evolution|evolves?\s+(?:in\s+time|over\s+time)|for\s+all\s+time|finite[- ]time)\b/i.test(text)) add(TEMPORAL_MODE.TIME_DEPENDENT);
  if (/\b(?:parameter\s+(?:sweep|value|dependent)|varies?\s+with\s+(?:the\s+)?parameter|λ\s*∈)\b/i.test(text)) add(TEMPORAL_MODE.PARAMETER_DEPENDENT);
  if (/\b(?:sequence|successive|step[- ]by[- ]step|one\s+after\s+another)\b/i.test(text)) add(TEMPORAL_MODE.SEQUENTIAL);
  if (/\b(?:triggered\s+(?:by|when)|when\s+.{0,20}\s+exceeds|threshold\s+(?:is\s+)?(?:reached|crossed)|event[- ]driven)\b/i.test(text)) add(TEMPORAL_MODE.EVENT_DRIVEN);
  if (/\b(?:transition\s+from|onset\s+of|bifurcation|phase\s+transition|regime\s+change)\b/i.test(text)) add(TEMPORAL_MODE.TRANSITIONAL);
  if (/\b(?:stochastic|random\s+(?:forcing|noise|fluctuation)|Brownian|Wiener\s+process)\b/i.test(text)) add(TEMPORAL_MODE.STOCHASTIC);
  if (modes.length === 0 && /\b(?:steady[- ]state|time[- ]independent|static|stationary|does\s+not\s+evolve)\b/i.test(text)) add(TEMPORAL_MODE.STATIC);
  if (modes.length === 0) add(TEMPORAL_MODE.UNKNOWN);
  return modes;
}

// ── Trajectory-kind safety resolution ─────────────────────────────────────────

function resolveTrajectoryKind(domain, text) {
  if (domain === DYNAMIC_DOMAIN.HILBERT_SPACE || domain === DYNAMIC_DOMAIN.ABSTRACT_DOMAIN ||
      domain === DYNAMIC_DOMAIN.STATISTICAL_SPACE)
    return TRAJECTORY_KIND.ABSTRACT_TRAJECTORY;
  if (domain === DYNAMIC_DOMAIN.STATE_SPACE || domain === DYNAMIC_DOMAIN.CONFIGURATION_SPACE)
    return TRAJECTORY_KIND.STATE_SPACE_TRAJECTORY;
  if (domain === DYNAMIC_DOMAIN.PHASE_SPACE) return TRAJECTORY_KIND.PHASE_SPACE_TRAJECTORY;
  if (domain === DYNAMIC_DOMAIN.PARAMETER_SPACE) return TRAJECTORY_KIND.PARAMETER_PATH;
  if (domain === DYNAMIC_DOMAIN.PHYSICAL_SPACE) {
    // Physical trajectory only with explicit physical-motion evidence.
    // A domain noun like "raindrop" alone is NOT motion evidence.
    if (/\b(?:velocity|moves?\s+through\s+space|particle\s+(?:path|motion)|position\s+(?:vs\.?|over)\s+time|projectile|falls?\b)\b/i.test(text))
      return TRAJECTORY_KIND.PHYSICAL_TRAJECTORY;
    return TRAJECTORY_KIND.GEOMETRIC_CURVE;
  }
  return TRAJECTORY_KIND.UNKNOWN;
}

// ── Rotation-kind safety resolution ───────────────────────────────────────────

function resolveRotationKind(domain, text) {
  if (/\b(?:change\s+of\s+basis|coordinate\s+rotation|rotate\s+the\s+(?:coordinate|axes))\b/i.test(text))
    return ROTATION_KIND.COORDINATE_ROTATION;
  if (/\b(?:symmetry\s+(?:group|transformation)|SO\(3\)|SU\(2\)|gauge\s+transformation|rotational\s+symmetry)\b/i.test(text))
    return ROTATION_KIND.SYMMETRY_TRANSFORMATION;
  if (domain === DYNAMIC_DOMAIN.HILBERT_SPACE || domain === DYNAMIC_DOMAIN.STATE_SPACE)
    return ROTATION_KIND.STATE_ROTATION;
  if (domain === DYNAMIC_DOMAIN.PARAMETER_SPACE) return ROTATION_KIND.PARAMETER_ROTATION;
  if (domain === DYNAMIC_DOMAIN.ABSTRACT_DOMAIN) return ROTATION_KIND.ABSTRACT_TRANSFORMATION;
  if (domain === DYNAMIC_DOMAIN.PHYSICAL_SPACE &&
      /\b(?:angular\s+velocity|spinning|physically\s+rotat|torque|rigid[- ]body\s+rotation|precession)\b/i.test(text))
    return ROTATION_KIND.PHYSICAL_ROTATION;
  return ROTATION_KIND.UNKNOWN;
}

// ── Directionality (family-intrinsic, evidence-tagged) ────────────────────────

function resolveDirectionality(family, domain) {
  switch (family) {
    case BEHAVIOR_FAMILY.ROTATION:     return DIRECTIONALITY.CIRCULATORY;
    case BEHAVIOR_FAMILY.CIRCULATION:  return DIRECTIONALITY.CIRCULATORY;
    case BEHAVIOR_FAMILY.OSCILLATION:  return DIRECTIONALITY.OSCILLATORY;
    case BEHAVIOR_FAMILY.DIFFUSION:    return DIRECTIONALITY.UNDIRECTED;
    case BEHAVIOR_FAMILY.ADVECTION:    return DIRECTIONALITY.GRADIENT_ALIGNED;
    case BEHAVIOR_FAMILY.PROPAGATION:  return DIRECTIONALITY.FORWARD;
    case BEHAVIOR_FAMILY.ACCUMULATION: return DIRECTIONALITY.SOURCE_TO_SINK;
    case BEHAVIOR_FAMILY.DISSIPATION:  return DIRECTIONALITY.SOURCE_TO_SINK;
    case BEHAVIOR_FAMILY.TRANSITION:   return DIRECTIONALITY.STATE_TO_STATE;
    case BEHAVIOR_FAMILY.ITERATION:    return DIRECTIONALITY.STATE_TO_STATE;
    case BEHAVIOR_FAMILY.CONVERGENCE:  return DIRECTIONALITY.FORWARD;
    case BEHAVIOR_FAMILY.DIVERGENCE:   return DIRECTIONALITY.RADIAL_OUTWARD;
    case BEHAVIOR_FAMILY.GROWTH:       return DIRECTIONALITY.FORWARD;
    case BEHAVIOR_FAMILY.DECAY:        return DIRECTIONALITY.FORWARD;
    case BEHAVIOR_FAMILY.EQUILIBRATION:return DIRECTIONALITY.STATE_TO_STATE;
    case BEHAVIOR_FAMILY.TRAJECTORY:   return domain === DYNAMIC_DOMAIN.PHYSICAL_SPACE ? DIRECTIONALITY.FORWARD : DIRECTIONALITY.STATE_TO_STATE;
    case BEHAVIOR_FAMILY.TRANSLATION:  return DIRECTIONALITY.FORWARD;
    case BEHAVIOR_FAMILY.STATIC:       return DIRECTIONALITY.UNDIRECTED;
    default:                           return DIRECTIONALITY.UNKNOWN;
  }
}

// ── Convergence target extraction ─────────────────────────────────────────────

function detectConvergenceTarget(text) {
  const m = text.match(/\b(?:converges?\s+to|tends?\s+to|approaches?)\s+(?:a\s+|the\s+)?([A-Za-z][\w\s-]{2,40}?)(?:\.|,|;|$)/i);
  if (m) return m[1].trim();
  if (/\bcentral\s+limit\b/i.test(text)) return "Gaussian / normal limiting distribution";
  if (/\bfixed\s+point\b/i.test(text)) return "fixed point";
  if (/\bsteady[- ]state\b/i.test(text)) return "steady state";
  return null;
}

// ── State transition extraction ───────────────────────────────────────────────

function detectStateTransition(text) {
  const trans = text.match(/\btransitions?\s+from\s+([\w\s-]{2,30}?)\s+to\s+([\w\s-]{2,30}?)(?:\.|,|;|$)/i);
  if (trans) {
    return makeStateTransition({
      from_state: trans[1].trim(),
      to_state: trans[2].trim(),
      reversibility: /\breversible\b/i.test(text) ? "REVERSIBLE" : (/\birreversible\b/i.test(text) ? "IRREVERSIBLE" : "UNKNOWN"),
      evidenceRef: evidenceSnippet(text, /\btransitions?\s+from\b/i),
    });
  }
  if (/\b(?:onset\s+of|phase\s+transition|bifurcation|tipping\s+point)\b/i.test(text)) {
    return makeStateTransition({
      trigger: (text.match(/\b(?:onset\s+of|tipping\s+point|bifurcation)\b/i) || [])[0] || null,
      condition: /\bwhen\s+.{0,40}(?:exceeds|reaches|crosses)/i.test(text)
        ? (text.match(/\bwhen\s+.{0,40}(?:exceeds|reaches|crosses)[^.,;]*/i) || [])[0] : null,
      reversibility: /\birreversible\b/i.test(text) ? "IRREVERSIBLE" : "UNKNOWN",
      evidenceRef: evidenceSnippet(text, /\b(?:onset\s+of|phase\s+transition|bifurcation|tipping\s+point)\b/i),
    });
  }
  return null;
}

// ── Driver → response extraction (preserves association vs causation) ─────────

function detectDriverResponse(text) {
  const causal = text.match(/\b([\w\s-]{3,30}?)\s+(?:drives?|induces?|causes?|generates?|forces?)\s+(?:a\s+|the\s+)?([\w\s-]{3,30}?)(?:\.|,|;|$)/i);
  if (causal) {
    return makeDriverResponse({
      driver: causal[1].trim(),
      response: causal[2].trim(),
      relation: DRIVER_RELATION.CAUSAL,
      evidenceRef: evidenceSnippet(text, /\b(?:drives?|induces?|causes?|generates?|forces?)\b/i),
    });
  }
  const assoc = text.match(/\b([\w\s-]{3,30}?)\s+(?:is\s+associated\s+with|correlates?\s+with|is\s+related\s+to)\s+(?:a\s+|the\s+)?([\w\s-]{3,30}?)(?:\.|,|;|$)/i);
  if (assoc) {
    return makeDriverResponse({
      driver: assoc[1].trim(),
      response: assoc[2].trim(),
      relation: DRIVER_RELATION.ASSOCIATION,
      evidenceRef: evidenceSnippet(text, /\b(?:is\s+associated\s+with|correlates?\s+with|is\s+related\s+to)\b/i),
    });
  }
  return null;
}

// ── Behavior chain (arrow / stage sequence) ───────────────────────────────────

function detectBehaviorChain(text) {
  // Look for an explicit arrow sequence with >= 3 stages, e.g. ρ₀ → ρ₁ → ρ₂
  const arrowSeq = text.match(/([^\s→]{1,20}(?:\s*→\s*[^\s→]{1,20}){2,})/);
  if (arrowSeq) {
    return arrowSeq[1].split(/\s*→\s*/).map((s) => s.trim()).filter(Boolean);
  }
  return [];
}

// ── Observable + motion requirements per family ───────────────────────────────

const OBSERVABLE_REQ_BY_FAMILY = {
  [BEHAVIOR_FAMILY.TRAJECTORY]:  [["position/state", "position or state vector at each step", true], ["sequence/time", "ordering variable (time or index)", true]],
  [BEHAVIOR_FAMILY.TRANSLATION]: [["position", "displacement over the ordering variable", true], ["time", "time or parameter", true]],
  [BEHAVIOR_FAMILY.ROTATION]:    [["orientation", "orientation / angle", true], ["axis", "rotation axis", false], ["parameter/time", "angle-driving variable", true]],
  [BEHAVIOR_FAMILY.OSCILLATION]: [["amplitude", "oscillation amplitude", true], ["phase/time", "phase or time", true]],
  [BEHAVIOR_FAMILY.PROPAGATION]: [["position", "spatial coordinates", true], ["amplitude", "wave amplitude", true], ["time", "time", true]],
  [BEHAVIOR_FAMILY.ADVECTION]:   [["velocity", "velocity vectors", true], ["coordinates", "spatial coordinates", true], ["time", "time (if dynamic)", false]],
  [BEHAVIOR_FAMILY.CIRCULATION]: [["velocity", "velocity vectors", true], ["coordinates", "spatial coordinates", true]],
  [BEHAVIOR_FAMILY.DIFFUSION]:   [["concentration/density", "field values", true], ["space", "spatial coordinates", true], ["time", "time", true]],
  [BEHAVIOR_FAMILY.DEFORMATION]: [["geometry", "reference geometry", true], ["displacement/shape", "displacement or shape states", true]],
  [BEHAVIOR_FAMILY.ITERATION]:   [["state/metric", "state or metric at each iterate", true], ["iteration index", "iteration counter", true]],
  [BEHAVIOR_FAMILY.CONVERGENCE]: [["state/metric", "state or metric", true], ["iteration index", "iteration index or step", true]],
  [BEHAVIOR_FAMILY.DIVERGENCE]:  [["metric", "growing quantity", true], ["time/index", "ordering variable", true]],
  [BEHAVIOR_FAMILY.GROWTH]:      [["quantity", "growing quantity", true], ["time", "time", true]],
  [BEHAVIOR_FAMILY.DECAY]:       [["quantity", "decaying quantity", true], ["time", "time", true]],
  [BEHAVIOR_FAMILY.ACCUMULATION]:[["quantity", "accumulated quantity", true], ["time", "time", true]],
  [BEHAVIOR_FAMILY.DISSIPATION]: [["energy/quantity", "dissipated quantity", true], ["time", "time", true]],
  [BEHAVIOR_FAMILY.TRANSITION]:  [["state", "state before/after", true], ["control/trigger", "control parameter or trigger", false]],
  [BEHAVIOR_FAMILY.EQUILIBRATION]:[["state/metric", "distance from equilibrium", true], ["time", "time", true]],
  [BEHAVIOR_FAMILY.FLUCTUATION]: [["quantity", "fluctuating quantity", true], ["time", "time", true], ["statistics", "variance / distribution", false]],
  [BEHAVIOR_FAMILY.COUPLED_EVOLUTION]: [["state vector", "coupled state variables", true], ["time/index", "ordering variable", true]],
  [BEHAVIOR_FAMILY.STATIC]:      [],
};

const MOTION_REQ_BY_FAMILY = {
  [BEHAVIOR_FAMILY.TRAJECTORY]:  [MOTION_REQUIREMENT.TRAIL, MOTION_REQUIREMENT.PLAYBACK, MOTION_REQUIREMENT.TIME_SLIDER],
  [BEHAVIOR_FAMILY.TRANSLATION]: [MOTION_REQUIREMENT.PLAYBACK, MOTION_REQUIREMENT.TIME_SLIDER],
  [BEHAVIOR_FAMILY.ROTATION]:    [MOTION_REQUIREMENT.PHASE_CONTROL, MOTION_REQUIREMENT.PARAMETER_SLIDER],
  [BEHAVIOR_FAMILY.OSCILLATION]: [MOTION_REQUIREMENT.LOOP, MOTION_REQUIREMENT.PHASE_CONTROL],
  [BEHAVIOR_FAMILY.PROPAGATION]: [MOTION_REQUIREMENT.FIELD_EVOLUTION, MOTION_REQUIREMENT.TIME_SLIDER],
  [BEHAVIOR_FAMILY.ADVECTION]:   [MOTION_REQUIREMENT.VECTOR_ANIMATION, MOTION_REQUIREMENT.FIELD_EVOLUTION, MOTION_REQUIREMENT.TIME_SLIDER],
  [BEHAVIOR_FAMILY.CIRCULATION]: [MOTION_REQUIREMENT.VECTOR_ANIMATION, MOTION_REQUIREMENT.LOOP],
  [BEHAVIOR_FAMILY.DIFFUSION]:   [MOTION_REQUIREMENT.FIELD_EVOLUTION, MOTION_REQUIREMENT.TIME_SLIDER],
  [BEHAVIOR_FAMILY.DEFORMATION]: [MOTION_REQUIREMENT.MORPH, MOTION_REQUIREMENT.INTERPOLATION],
  [BEHAVIOR_FAMILY.ITERATION]:   [MOTION_REQUIREMENT.STATE_SEQUENCE, MOTION_REQUIREMENT.ITERATION_SLIDER],
  [BEHAVIOR_FAMILY.CONVERGENCE]: [MOTION_REQUIREMENT.STATE_SEQUENCE, MOTION_REQUIREMENT.ITERATION_SLIDER],
  [BEHAVIOR_FAMILY.DIVERGENCE]:  [MOTION_REQUIREMENT.STATE_SEQUENCE, MOTION_REQUIREMENT.ITERATION_SLIDER],
  [BEHAVIOR_FAMILY.GROWTH]:      [MOTION_REQUIREMENT.PLAYBACK, MOTION_REQUIREMENT.TIME_SLIDER],
  [BEHAVIOR_FAMILY.DECAY]:       [MOTION_REQUIREMENT.PLAYBACK, MOTION_REQUIREMENT.TIME_SLIDER],
  [BEHAVIOR_FAMILY.ACCUMULATION]:[MOTION_REQUIREMENT.PLAYBACK, MOTION_REQUIREMENT.TIME_SLIDER],
  [BEHAVIOR_FAMILY.DISSIPATION]: [MOTION_REQUIREMENT.PLAYBACK, MOTION_REQUIREMENT.TIME_SLIDER],
  [BEHAVIOR_FAMILY.TRANSITION]:  [MOTION_REQUIREMENT.STATE_SEQUENCE, MOTION_REQUIREMENT.MORPH],
  [BEHAVIOR_FAMILY.EQUILIBRATION]:[MOTION_REQUIREMENT.PLAYBACK, MOTION_REQUIREMENT.TIME_SLIDER],
  [BEHAVIOR_FAMILY.FLUCTUATION]: [MOTION_REQUIREMENT.PLAYBACK, MOTION_REQUIREMENT.TIME_SLIDER],
  [BEHAVIOR_FAMILY.COUPLED_EVOLUTION]: [MOTION_REQUIREMENT.STATE_SEQUENCE, MOTION_REQUIREMENT.PLAYBACK],
  [BEHAVIOR_FAMILY.STATIC]:      [MOTION_REQUIREMENT.NOT_APPLICABLE],
};

function buildObservableRequirements(family) {
  const rows = OBSERVABLE_REQ_BY_FAMILY[family] || [];
  return rows.map(([name, description, required]) => makeObservableRequirement({ name, description, required }));
}

function buildMotionRequirements(family) {
  return MOTION_REQ_BY_FAMILY[family] || [MOTION_REQUIREMENT.UNKNOWN];
}

// Map an S3 phenomenon family to the behavior families it can plausibly source.
const PHENOMENON_TO_BEHAVIORS = {
  [PHENOMENON_FAMILY.FLOW]:        [BEHAVIOR_FAMILY.ADVECTION, BEHAVIOR_FAMILY.CIRCULATION],
  [PHENOMENON_FAMILY.WAVE]:        [BEHAVIOR_FAMILY.PROPAGATION, BEHAVIOR_FAMILY.OSCILLATION],
  [PHENOMENON_FAMILY.OSCILLATION]: [BEHAVIOR_FAMILY.OSCILLATION],
  [PHENOMENON_FAMILY.TRAJECTORY]:  [BEHAVIOR_FAMILY.TRAJECTORY, BEHAVIOR_FAMILY.TRANSLATION],
  [PHENOMENON_FAMILY.ORBIT]:       [BEHAVIOR_FAMILY.TRAJECTORY, BEHAVIOR_FAMILY.ROTATION],
  [PHENOMENON_FAMILY.ROTATION]:    [BEHAVIOR_FAMILY.ROTATION],
  [PHENOMENON_FAMILY.DIFFUSION]:   [BEHAVIOR_FAMILY.DIFFUSION],
  [PHENOMENON_FAMILY.TRANSPORT]:   [BEHAVIOR_FAMILY.ADVECTION],
  [PHENOMENON_FAMILY.FLUX]:        [BEHAVIOR_FAMILY.ADVECTION, BEHAVIOR_FAMILY.DIFFUSION],
  [PHENOMENON_FAMILY.DEFORMATION]: [BEHAVIOR_FAMILY.DEFORMATION],
  [PHENOMENON_FAMILY.INSTABILITY]: [BEHAVIOR_FAMILY.DIVERGENCE, BEHAVIOR_FAMILY.TRANSITION],
  [PHENOMENON_FAMILY.TRANSITION]:  [BEHAVIOR_FAMILY.TRANSITION],
  [PHENOMENON_FAMILY.EQUILIBRIUM]: [BEHAVIOR_FAMILY.EQUILIBRATION, BEHAVIOR_FAMILY.STATIC],
  [PHENOMENON_FAMILY.ACCUMULATION]:[BEHAVIOR_FAMILY.ACCUMULATION, BEHAVIOR_FAMILY.GROWTH],
  [PHENOMENON_FAMILY.DISSIPATION]: [BEHAVIOR_FAMILY.DISSIPATION, BEHAVIOR_FAMILY.DECAY],
  [PHENOMENON_FAMILY.FIELD]:       [],
};

// Choose the source phenomenon whose family best corresponds to a behavior.
function linkSourcePhenomenon(behaviorFamily, phenomenonProfiles) {
  for (const ph of phenomenonProfiles) {
    const cands = PHENOMENON_TO_BEHAVIORS[ph.phenomenon_family.value] || [];
    if (cands.includes(behaviorFamily)) return ph;
  }
  // Fallback: first non-unavailable phenomenon retains identity linkage
  return phenomenonProfiles[0] || null;
}

/**
 * Build Dynamic Behavior Profiles V1 from an artifact + its S3 phenomenon profiles.
 *
 * @param {{ id: string, title: string, text: string }} artifact
 * @param {Array} phenomenonProfiles  — S3 PhenomenonProfile V2 array (identity/evidence source)
 * @returns {Array} DynamicBehaviorProfile V1[]
 */
export function buildDynamicBehaviorProfilesV1(artifact, phenomenonProfiles = []) {
  const text = String((artifact && artifact.text) || "");
  const title = String((artifact && artifact.title) || "");
  const artifactId = String((artifact && artifact.id) || "artifact");
  const fullText = `${title}\n${text}`;

  const activePhenomena = (phenomenonProfiles || []).filter(
    (p) => p && p.phenomenon_family && p.phenomenon_family.value !== PHENOMENON_FAMILY.PHENOMENON_UNAVAILABLE
  );

  const domain = detectDynamicDomain(fullText);
  const temporalModes = detectTemporalModes(fullText);
  const chain = detectBehaviorChain(fullText);
  const stateTransition = detectStateTransition(fullText);
  const driver = detectDriverResponse(fullText);
  const inheritedStatus = activePhenomena[0] && activePhenomena[0].source_status
    ? activePhenomena[0].source_status.value : SOURCE_STATUS.UNKNOWN;

  // Behavior evidence is detected from the source text directly. Abstract and
  // quantum papers legitimately carry behaviors (iteration, convergence) even
  // when S3 reports PHENOMENON_UNAVAILABLE, so detection is NOT gated on an
  // active phenomenon. Phenomenon identity, when present, is linked in below.
  const behaviorHits = detectBehaviors(fullText);

  // No dynamic verbs at all → STATIC if static evidence, else UNKNOWN. Motion is
  // never forced simply because something can be drawn spatially.
  if (behaviorHits.length === 0) {
    const isStatic = /\b(?:steady[- ]state|time[- ]independent|static|stationary|does\s+not\s+(?:change|evolve))\b/i.test(fullText);
    const ph = activePhenomena[0] || null;
    return [makeDynamicBehaviorProfileV1({
      artifact_id: artifactId,
      behavior_id: `${artifactId}-bh-${isStatic ? "static" : "unknown"}`,
      source_phenomenon_id: ph ? ph.phenomenon_id : null,
      behavior_family: { value: isStatic ? BEHAVIOR_FAMILY.STATIC : BEHAVIOR_FAMILY.UNKNOWN,
        evidenceRef: isStatic ? evidenceSnippet(fullText, /\b(?:steady[- ]state|time[- ]independent|static|stationary)\b/i) : null,
        sourceStatus: inheritedStatus },
      dynamic_domain: { value: domain },
      temporal_mode: isStatic ? [TEMPORAL_MODE.STATIC] : [TEMPORAL_MODE.UNKNOWN],
      directionality: { value: DIRECTIONALITY.UNDIRECTED },
      renderer_motion_requirements: isStatic ? [MOTION_REQUIREMENT.NOT_APPLICABLE] : [MOTION_REQUIREMENT.UNKNOWN],
      observable_requirements: [],
      source_status: { value: inheritedStatus },
      confidence_status: isStatic ? "STATIC — NO DYNAMIC EVIDENCE"
        : (ph ? "UNKNOWN — NO DYNAMIC EVIDENCE" : "UNKNOWN — NO PHENOMENON SIGNAL"),
      evidence_refs: ph && ph.evidence_refs ? [...ph.evidence_refs] : [],
      status: isStatic ? "STATIC" : (ph ? "UNKNOWN" : "UNAVAILABLE"),
    })];
  }

  return behaviorHits.map((hit, idx) => {
    const family = hit.family;
    const sourcePh = linkSourcePhenomenon(family, activePhenomena);
    const directionality = resolveDirectionality(family, domain);
    const trajKind = family === BEHAVIOR_FAMILY.TRAJECTORY ? resolveTrajectoryKind(domain, fullText) : null;
    const rotKind = family === BEHAVIOR_FAMILY.ROTATION ? resolveRotationKind(domain, fullText) : null;
    const convTarget = (family === BEHAVIOR_FAMILY.CONVERGENCE || family === BEHAVIOR_FAMILY.EQUILIBRATION)
      ? detectConvergenceTarget(fullText) : null;
    const periodicity = (family === BEHAVIOR_FAMILY.OSCILLATION || family === BEHAVIOR_FAMILY.PROPAGATION)
      ? { value: /\bperiod\s+T\b|\bfrequency\b|\bperiodic\b/i.test(fullText) ? "PERIODIC" : "UNKNOWN",
          evidenceRef: hit.snippet, sourceStatus: inheritedStatus }
      : null;

    const evidenceRefs = [hit.snippet];
    if (sourcePh && sourcePh.evidence_refs) evidenceRefs.push(...sourcePh.evidence_refs);

    return makeDynamicBehaviorProfileV1({
      artifact_id: artifactId,
      behavior_id: `${artifactId}-bh${idx}-${family.toLowerCase()}`,
      source_phenomenon_id: sourcePh ? sourcePh.phenomenon_id : null,
      behavior_family: { value: family, evidenceRef: hit.snippet, sourceStatus: inheritedStatus },
      behavior_type: { value: hit.match, evidenceRef: hit.snippet, sourceStatus: inheritedStatus },
      dynamic_domain: { value: domain, evidenceRef: null, sourceStatus: inheritedStatus },
      temporal_mode: temporalModes,
      directionality: { value: directionality, evidenceRef: hit.snippet, sourceStatus: inheritedStatus },
      periodicity,
      convergence_target: convTarget,
      state_transition: family === BEHAVIOR_FAMILY.TRANSITION ? stateTransition : null,
      behavior_chain: chain,
      trajectory_kind: trajKind,
      rotation_kind: rotKind,
      driver,
      observable_requirements: buildObservableRequirements(family),
      renderer_motion_requirements: buildMotionRequirements(family),
      source_status: { value: inheritedStatus },
      confidence_status: `DETECTED — LITERAL MATCH — ${hit.label}`,
      evidence_refs: evidenceRefs.filter(Boolean),
      status: "DETECTED",
    });
  });
}

// ── Summary helper ─────────────────────────────────────────────────────────────

export function insufficientBehaviorSummary(profiles) {
  if (!profiles || profiles.length === 0) return "DYNAMIC BEHAVIOR UNAVAILABLE — NO SOURCE SIGNAL";
  if (profiles.length === 1 && profiles[0].behavior_family.value === BEHAVIOR_FAMILY.UNKNOWN
      && profiles[0].status === "UNAVAILABLE")
    return `DYNAMIC BEHAVIOR UNAVAILABLE — ${profiles[0].confidence_status}`;
  return null;
}

// Detect whether any profile asserts physical motion in a non-physical domain —
// used by tests as a scientific-integrity guard.
export function hasNonPhysicalMotionViolation(profiles) {
  for (const p of profiles || []) {
    if (NON_PHYSICAL_DOMAINS.includes(p.dynamic_domain.value)) {
      if (p.trajectory_kind === TRAJECTORY_KIND.PHYSICAL_TRAJECTORY) return true;
      if (p.rotation_kind === ROTATION_KIND.PHYSICAL_ROTATION) return true;
    }
  }
  return false;
}

// ── Built-in evidence-backed behavior profiles (keyed by artifact_id) ─────────
//
// These mirror the S3 BUILT_IN_PHENOMENON_PROFILES keys so the pipeline can pass
// S3 identity straight through. They are curated, evidence-backed references to
// real artifacts — not synthetic fixtures presented as production output.

export const KAKEYA_RAIN_FIELD_BEHAVIOR_PROFILES = Object.freeze([
  makeDynamicBehaviorProfileV1({
    artifact_id: "kakeya-rain-field-v1",
    behavior_id: "kakeya-rain-field-v1-bh0-trajectory",
    source_phenomenon_id: "kakeya-rain-field-v1-ph-trajectory",
    behavior_family: { value: BEHAVIOR_FAMILY.TRAJECTORY, evidenceRef: "raindrop path descends through the field", sourceStatus: SOURCE_STATUS.SOURCE_DESCRIBED },
    dynamic_domain: { value: DYNAMIC_DOMAIN.PHYSICAL_SPACE, sourceStatus: SOURCE_STATUS.SOURCE_DESCRIBED },
    temporal_mode: [TEMPORAL_MODE.TIME_DEPENDENT, TEMPORAL_MODE.CONTINUOUS_TIME],
    directionality: { value: DIRECTIONALITY.FORWARD, sourceStatus: SOURCE_STATUS.SOURCE_DESCRIBED },
    trajectory_kind: TRAJECTORY_KIND.PHYSICAL_TRAJECTORY,
    observable_requirements: [
      makeObservableRequirement({ name: "position/state", description: "raindrop position over time", required: true }),
      makeObservableRequirement({ name: "sequence/time", description: "time", required: true }),
    ],
    renderer_motion_requirements: [MOTION_REQUIREMENT.TRAIL, MOTION_REQUIREMENT.PLAYBACK, MOTION_REQUIREMENT.TIME_SLIDER],
    source_status: { value: SOURCE_STATUS.SOURCE_DESCRIBED },
    confidence_status: "SOURCE-DESCRIBED — physical raindrop trajectory",
    evidence_refs: ["Kakeya Rain Field v1 — directional raindrop paths"],
    status: "DETECTED",
  }),
  makeDynamicBehaviorProfileV1({
    artifact_id: "kakeya-rain-field-v1",
    behavior_id: "kakeya-rain-field-v1-bh1-advection",
    source_phenomenon_id: "kakeya-rain-field-v1-ph-flow",
    behavior_family: { value: BEHAVIOR_FAMILY.ADVECTION, evidenceRef: "directional field carries the rain", sourceStatus: SOURCE_STATUS.SOURCE_DESCRIBED },
    dynamic_domain: { value: DYNAMIC_DOMAIN.PHYSICAL_SPACE, sourceStatus: SOURCE_STATUS.SOURCE_DESCRIBED },
    temporal_mode: [TEMPORAL_MODE.TIME_DEPENDENT],
    directionality: { value: DIRECTIONALITY.GRADIENT_ALIGNED, sourceStatus: SOURCE_STATUS.SOURCE_DESCRIBED },
    driver: makeDriverResponse({ driver: "directional field", response: "rain transport", relation: DRIVER_RELATION.CAUSAL }),
    observable_requirements: [
      makeObservableRequirement({ name: "velocity", description: "directional field vectors", required: true }),
      makeObservableRequirement({ name: "coordinates", description: "field coordinates", required: true }),
    ],
    renderer_motion_requirements: [MOTION_REQUIREMENT.VECTOR_ANIMATION, MOTION_REQUIREMENT.FIELD_EVOLUTION, MOTION_REQUIREMENT.TIME_SLIDER],
    source_status: { value: SOURCE_STATUS.SOURCE_DESCRIBED },
    confidence_status: "SOURCE-DESCRIBED — directional transport",
    evidence_refs: ["Kakeya Rain Field v1 — directional carrying field"],
    status: "DETECTED",
  }),
]);

export const ABSTRACT_MATH_BEHAVIOR_PROFILE = Object.freeze(
  makeDynamicBehaviorProfileV1({
    artifact_id: "abstract-math-test",
    behavior_id: "abstract-math-test-bh-static",
    behavior_family: { value: BEHAVIOR_FAMILY.STATIC, evidenceRef: null, sourceStatus: SOURCE_STATUS.CONCEPTUAL },
    dynamic_domain: { value: DYNAMIC_DOMAIN.ABSTRACT_DOMAIN, sourceStatus: SOURCE_STATUS.CONCEPTUAL },
    temporal_mode: [TEMPORAL_MODE.STATIC],
    directionality: { value: DIRECTIONALITY.UNDIRECTED, sourceStatus: SOURCE_STATUS.CONCEPTUAL },
    renderer_motion_requirements: [MOTION_REQUIREMENT.NOT_APPLICABLE],
    source_status: { value: SOURCE_STATUS.CONCEPTUAL },
    confidence_status: "STATIC — abstract algebraic structure, no defensible dynamics",
    status: "STATIC",
  })
);

// Curated reference to the real quantum-entropy / central-limit work (arXiv
// 2302.07841v3): mathematical/state evolution ONLY — never physical particle
// motion. Not produced by the production parser (no PDF in repo).
export const QUANTUM_ENTROPY_BEHAVIOR_PROFILES = Object.freeze([
  makeDynamicBehaviorProfileV1({
    artifact_id: "quantum-entropy-clt",
    behavior_id: "quantum-entropy-clt-bh0-iteration",
    source_phenomenon_id: "quantum-entropy-clt-ph-state",
    behavior_family: { value: BEHAVIOR_FAMILY.ITERATION, evidenceRef: "repeated quantum convolution ρ₀ → ρ₁ → ρ₂ → …", sourceStatus: SOURCE_STATUS.SOURCE_DESCRIBED },
    dynamic_domain: { value: DYNAMIC_DOMAIN.HILBERT_SPACE, sourceStatus: SOURCE_STATUS.SOURCE_DESCRIBED },
    temporal_mode: [TEMPORAL_MODE.ITERATIVE, TEMPORAL_MODE.DISCRETE_TIME, TEMPORAL_MODE.SEQUENTIAL],
    directionality: { value: DIRECTIONALITY.STATE_TO_STATE, sourceStatus: SOURCE_STATUS.SOURCE_DESCRIBED },
    behavior_chain: ["ρ₀", "ρ₁", "ρ₂", "…"],
    trajectory_kind: null,
    rotation_kind: null,
    observable_requirements: [
      makeObservableRequirement({ name: "state/metric", description: "density operator / entropy at each iterate", required: true }),
      makeObservableRequirement({ name: "iteration index", description: "convolution step n", required: true }),
    ],
    renderer_motion_requirements: [MOTION_REQUIREMENT.STATE_SEQUENCE, MOTION_REQUIREMENT.ITERATION_SLIDER],
    source_status: { value: SOURCE_STATUS.SOURCE_DESCRIBED },
    confidence_status: "SOURCE-DESCRIBED — iterative state evolution (NOT physical motion)",
    evidence_refs: ["arXiv:2302.07841v3 — repeated quantum convolution"],
    status: "DETECTED",
  }),
  makeDynamicBehaviorProfileV1({
    artifact_id: "quantum-entropy-clt",
    behavior_id: "quantum-entropy-clt-bh1-convergence",
    source_phenomenon_id: "quantum-entropy-clt-ph-state",
    behavior_family: { value: BEHAVIOR_FAMILY.CONVERGENCE, evidenceRef: "entropy increases toward the Gaussian limiting state", sourceStatus: SOURCE_STATUS.SOURCE_DESCRIBED },
    dynamic_domain: { value: DYNAMIC_DOMAIN.STATISTICAL_SPACE, sourceStatus: SOURCE_STATUS.SOURCE_DESCRIBED },
    temporal_mode: [TEMPORAL_MODE.ITERATIVE, TEMPORAL_MODE.SEQUENTIAL],
    directionality: { value: DIRECTIONALITY.FORWARD, sourceStatus: SOURCE_STATUS.SOURCE_DESCRIBED },
    convergence_target: "Gaussian / maximum-entropy limiting state",
    observable_requirements: [
      makeObservableRequirement({ name: "state/metric", description: "quantum entropy value", required: true }),
      makeObservableRequirement({ name: "iteration index", description: "convolution step", required: true }),
    ],
    renderer_motion_requirements: [MOTION_REQUIREMENT.STATE_SEQUENCE, MOTION_REQUIREMENT.ITERATION_SLIDER],
    source_status: { value: SOURCE_STATUS.SOURCE_DESCRIBED },
    confidence_status: "SOURCE-DESCRIBED — asymptotic convergence (NOT physical motion)",
    evidence_refs: ["arXiv:2302.07841v3 — quantum entropic central limit"],
    status: "DETECTED",
  }),
]);

export const BUILT_IN_BEHAVIOR_PROFILES = Object.freeze({
  "kakeya-rain-field-v1": KAKEYA_RAIN_FIELD_BEHAVIOR_PROFILES,
  "abstract-math-test": [ABSTRACT_MATH_BEHAVIOR_PROFILE],
  "quantum-entropy-clt": QUANTUM_ENTROPY_BEHAVIOR_PROFILES,
});
