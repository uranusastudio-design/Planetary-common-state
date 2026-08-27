/**
 * pcs-phenomenon-profile.js — PCS Phenomenon Profile V2
 *
 * Identifies WHAT phenomenon a paper or model describes.
 * Evidence-backed, deterministic, zero external AI calls.
 *
 * LAYER SEPARATION (do not collapse):
 *   STRUCTURE              = Stage 1 research graph
 *   MATHEMATICAL           = pcs-math-profile.js (Stage 1/2)
 *   PHENOMENON PROFILE V2  = this file (Stage 3)
 *   DYNAMIC BEHAVIOR       = Stage 4
 *   PHENOMENON RENDERER    = Stage 5
 */

export const SCHEMA_VERSION = "pcs-phenomenon-profile-v2";
export const DETECTOR_VERSION = "pcs-phenomenon-detector-v2.0";

// ── Phenomenon family constants ───────────────────────────────────────────────

export const PHENOMENON_FAMILY = Object.freeze({
  FIELD:                 "FIELD",
  FLOW:                  "FLOW",
  WAVE:                  "WAVE",
  OSCILLATION:           "OSCILLATION",
  TRAJECTORY:            "TRAJECTORY",
  ORBIT:                 "ORBIT",
  ROTATION:              "ROTATION",
  DIFFUSION:             "DIFFUSION",
  TRANSPORT:             "TRANSPORT",
  FLUX:                  "FLUX",
  DEFORMATION:           "DEFORMATION",
  INSTABILITY:           "INSTABILITY",
  TRANSITION:            "TRANSITION",
  EQUILIBRIUM:           "EQUILIBRIUM",
  ACCUMULATION:          "ACCUMULATION",
  DISSIPATION:           "DISSIPATION",
  LAYERED_SYSTEM:        "LAYERED_SYSTEM",
  BOUNDARY_INTERACTION:  "BOUNDARY_INTERACTION",
  LOCAL_GLOBAL_STRUCTURE:"LOCAL_GLOBAL_STRUCTURE",
  UNKNOWN:               "UNKNOWN",
  PHENOMENON_UNAVAILABLE:"PHENOMENON_UNAVAILABLE",
});

// ── Carrier types ─────────────────────────────────────────────────────────────

export const CARRIER_TYPE = Object.freeze({
  EARTH:           "EARTH",
  PLANET:          "PLANET",
  ATMOSPHERE:      "ATMOSPHERE",
  OCEAN:           "OCEAN",
  SURFACE:         "SURFACE",
  SPHERE:          "SPHERE",
  SHELL:           "SHELL",
  VOLUME:          "VOLUME",
  MATERIAL:        "MATERIAL",
  CELL:            "CELL",
  PARTICLE_SYSTEM: "PARTICLE_SYSTEM",
  MANIFOLD:        "MANIFOLD",
  STATE_SPACE:     "STATE_SPACE",
  ABSTRACT_DOMAIN: "ABSTRACT_DOMAIN",
  UNKNOWN:         "UNKNOWN",
});

// ── Source status ─────────────────────────────────────────────────────────────

export const SOURCE_STATUS = Object.freeze({
  EMPIRICAL:       "EMPIRICAL",
  MODEL_DERIVED:   "MODEL_DERIVED",
  SOURCE_DESCRIBED:"SOURCE_DESCRIBED",
  CONCEPTUAL:      "CONCEPTUAL",
  USER_MAPPED:     "USER_MAPPED",
  UNKNOWN:         "UNKNOWN",
});

// ── Spatial domain ────────────────────────────────────────────────────────────

export const SPATIAL_DOMAIN = Object.freeze({
  POINT:          "POINT",
  LINE:           "LINE",
  CURVE:          "CURVE",
  PLANE:          "PLANE",
  SURFACE:        "SURFACE",
  SPHERE:         "SPHERE",
  SHELL:          "SHELL",
  VOLUME:         "VOLUME",
  MANIFOLD:       "MANIFOLD",
  REGIONAL:       "REGIONAL",
  GLOBAL:         "GLOBAL",
  LOCAL:          "LOCAL",
  STATE_SPACE:    "STATE_SPACE",
  ABSTRACT_SPACE: "ABSTRACT_SPACE",
  UNKNOWN:        "UNKNOWN",
});

// ── Temporal requirement ──────────────────────────────────────────────────────

export const TEMPORAL_REQUIREMENT = Object.freeze({
  STATIC:              "STATIC",
  TIME_DEPENDENT:      "TIME_DEPENDENT",
  PARAMETER_DEPENDENT: "PARAMETER_DEPENDENT",
  SEQUENTIAL:          "SEQUENTIAL",
  ITERATIVE:           "ITERATIVE",
  TRANSITIONAL:        "TRANSITIONAL",
  UNKNOWN:             "UNKNOWN",
});

// ── Renderer requirements ─────────────────────────────────────────────────────

export const RENDERER_REQUIREMENT = Object.freeze({
  SPHERE:            "SPHERE",
  FIELD:             "FIELD",
  VECTOR_FIELD:      "VECTOR_FIELD",
  FLOW:              "FLOW",
  SURFACE_MANIFOLD:  "SURFACE_MANIFOLD",
  TRAJECTORY_ORBIT:  "TRAJECTORY_ORBIT",
  LAYER_CROSS_SECTION:"LAYER_CROSS_SECTION",
  WAVE_OSCILLATION:  "WAVE_OSCILLATION",
  STATE_SPACE:       "STATE_SPACE",
  PARTICLE_SYSTEM:   "PARTICLE_SYSTEM",
  TRANSITION:        "TRANSITION",
  DIFFUSION:         "DIFFUSION",
  UNKNOWN:           "UNKNOWN",
  NOT_APPLICABLE:    "NOT_APPLICABLE",
});

// ── Phenomenon field factory ───────────────────────────────────────────────────

export function makePhenomenonField({ value, evidenceRef = null, sourceStatus = SOURCE_STATUS.UNKNOWN }) {
  return Object.freeze({
    value: String(value),
    evidenceRef: evidenceRef ? String(evidenceRef) : null,
    sourceStatus: sourceStatus in SOURCE_STATUS ? sourceStatus : SOURCE_STATUS.UNKNOWN,
  });
}

// ── Quantity descriptor factory ───────────────────────────────────────────────

export function makeQuantity({ symbol, meaning, unit = null, evidenceRef = null }) {
  return Object.freeze({
    symbol: String(symbol),
    meaning: String(meaning),
    unit: unit ? String(unit) : null,
    evidenceRef: evidenceRef ? String(evidenceRef) : null,
  });
}

// ── Observable variable factory ───────────────────────────────────────────────

export function makeObservableVariable({ name, description, required = true, evidenceRef = null }) {
  return Object.freeze({
    name: String(name),
    description: String(description),
    required: Boolean(required),
    evidenceRef: evidenceRef ? String(evidenceRef) : null,
  });
}

// ── Renderer requirement descriptor factory ───────────────────────────────────

export function makeRendererRequirement({ renderer, requiredInputs = [], optionalInputs = [] }) {
  return Object.freeze({
    renderer: String(renderer),
    requiredInputs: Object.freeze([...requiredInputs]),
    optionalInputs: Object.freeze([...optionalInputs]),
  });
}

// ── Phenomenon Profile V2 factory ─────────────────────────────────────────────

export function makePhenomenonProfileV2({
  artifact_id,
  phenomenon_id,
  label,
  phenomenon_family,
  phenomenon_type,
  carrier_type,
  spatial_domain,
  geometry = null,
  quantities = [],
  field_type = null,
  flow_type = null,
  boundary_type = null,
  scale = null,
  temporal_requirement,
  state_transition = null,
  observable_variables = [],
  mathematical_basis = null,
  representation_status,
  source_status,
  data_requirement = null,
  renderer_requirements = [],
  evidence_refs = [],
  confidence_status,
}) {
  return Object.freeze({
    schema_version: SCHEMA_VERSION,
    artifact_id: String(artifact_id),
    phenomenon_id: String(phenomenon_id),
    label: String(label),
    phenomenon_family: makePhenomenonField(typeof phenomenon_family === "string"
      ? { value: phenomenon_family } : phenomenon_family),
    phenomenon_type: makePhenomenonField(typeof phenomenon_type === "string"
      ? { value: phenomenon_type } : phenomenon_type),
    carrier_type: makePhenomenonField(typeof carrier_type === "string"
      ? { value: carrier_type } : carrier_type),
    spatial_domain: makePhenomenonField(typeof spatial_domain === "string"
      ? { value: spatial_domain } : spatial_domain),
    geometry: geometry ? makePhenomenonField(typeof geometry === "string"
      ? { value: geometry } : geometry) : null,
    quantities: Object.freeze(quantities.map((q) => q.symbol ? q : makeQuantity(q))),
    field_type: field_type ? makePhenomenonField(typeof field_type === "string"
      ? { value: field_type } : field_type) : null,
    flow_type: flow_type ? makePhenomenonField(typeof flow_type === "string"
      ? { value: flow_type } : flow_type) : null,
    boundary_type: boundary_type ? makePhenomenonField(typeof boundary_type === "string"
      ? { value: boundary_type } : boundary_type) : null,
    scale: scale ? makePhenomenonField(typeof scale === "string"
      ? { value: scale } : scale) : null,
    temporal_requirement: makePhenomenonField(typeof temporal_requirement === "string"
      ? { value: temporal_requirement } : temporal_requirement),
    state_transition: state_transition ? makePhenomenonField(typeof state_transition === "string"
      ? { value: state_transition } : state_transition) : null,
    observable_variables: Object.freeze(observable_variables.map((v) => v.name ? v : makeObservableVariable(v))),
    mathematical_basis: mathematical_basis ? String(mathematical_basis) : null,
    representation_status: makePhenomenonField(typeof representation_status === "string"
      ? { value: representation_status } : representation_status),
    source_status: makePhenomenonField(typeof source_status === "string"
      ? { value: source_status } : source_status),
    data_requirement: data_requirement ? String(data_requirement) : null,
    renderer_requirements: Object.freeze(renderer_requirements.map((r) => r.renderer ? r : makeRendererRequirement(r))),
    evidence_refs: Object.freeze([...evidence_refs]),
    confidence_status: String(confidence_status),
  });
}

// ── Text-based detection engine ───────────────────────────────────────────────
//
// All detection is deterministic pattern matching on source text.
// No external AI calls. No invented evidence.

// Literal match helper — returns the matched text or null
function literalMatch(text, pattern) {
  const m = text.match(pattern);
  return m ? m[0] : null;
}

// Quoted evidence from text
function evidenceSnippet(text, pattern) {
  const match = text.match(pattern);
  if (!match) return null;
  const start = Math.max(0, match.index - 30);
  const end = Math.min(text.length, match.index + match[0].length + 30);
  return `"…${text.slice(start, end).trim()}…"`;
}

// ── Detection rules for phenomenon families ───────────────────────────────────

const FAMILY_RULES = [
  {
    family: PHENOMENON_FAMILY.FLOW,
    pattern: /\b(?:fluid\s+flow|flow\s+dynamics?|laminar\s+flow|turbulent\s+flow|viscous\s+flow|incompressible\s+flow|Navier[–—\-]Stokes|streamline|circulation|convective\s+flow|mass\s+flow)\b/i,
    evidenceLabel: "fluid flow terminology",
  },
  {
    family: PHENOMENON_FAMILY.FIELD,
    // Physical fields only — not merely the word "field" in an abstract mathematical sense
    pattern: /\b(?:temperature\s+field|pressure\s+field|velocity\s+field|gravitational\s+field|electromagnetic\s+field|magnetic\s+field|electric\s+field|scalar\s+field|vector\s+field|radiation\s+field|wind\s+field|concentration\s+field|potential\s+field|force\s+field|stress\s+field|strain\s+field)\b/i,
    evidenceLabel: "physical field term",
  },
  {
    family: PHENOMENON_FAMILY.WAVE,
    pattern: /\b(?:wave\s+equation|wave\s+dynamics?|wave\s+propagation|seismic\s+wave|electromagnetic\s+wave|acoustic\s+wave|wave\s+packet|standing\s+wave|traveling\s+wave)\b/i,
    evidenceLabel: "wave propagation terminology",
  },
  {
    family: PHENOMENON_FAMILY.OSCILLATION,
    pattern: /\b(?:oscillat(?:ion|ory|es?)|vibrat(?:ion|es?|ory)|periodic\s+motion|frequency\s+(?:of\s+)?(?:oscillation|vibration)|resonan(?:ce|t))\b/i,
    evidenceLabel: "oscillation/vibration terminology",
  },
  {
    family: PHENOMENON_FAMILY.TRAJECTORY,
    // Trajectory without orbital context
    pattern: /\b(?:trajectory|raindrop\s+path|particle\s+path|path\s+through\s+(?:space|domain)|flight\s+path|ballistic\s+path)\b/i,
    evidenceLabel: "trajectory/path terminology",
  },
  {
    family: PHENOMENON_FAMILY.ORBIT,
    pattern: /\b(?:orbital\s+(?:path|trajectory|mechanics?|period|radius)|orbit\s+around|planetary\s+orbit|Keplerian\s+orbit|orbital\s+resonance|celestial\s+orbit)\b/i,
    evidenceLabel: "orbital mechanics terminology",
  },
  {
    family: PHENOMENON_FAMILY.ROTATION,
    pattern: /\b(?:rotation|angular\s+velocity|angular\s+momentum|spin(?:ning)?|vorticity|rotating\s+(?:body|frame|fluid)|centrifugal|Coriolis)\b/i,
    evidenceLabel: "rotation/spin terminology",
  },
  {
    family: PHENOMENON_FAMILY.DIFFUSION,
    pattern: /\b(?:diffusion|diffus(?:es?|ive|ivity)|Fick(?:'s\s+law)?|concentration\s+gradient|mass\s+transfer|Brownian|random\s+walk)\b/i,
    evidenceLabel: "diffusion/spreading terminology",
  },
  {
    family: PHENOMENON_FAMILY.TRANSPORT,
    pattern: /\b(?:transport\s+(?:equation|process|phenomenon)|advect(?:ion|ive)|convect(?:ion|ive\s+transport)|tracer\s+transport|heat\s+transport|mass\s+transport|particle\s+transport)\b/i,
    evidenceLabel: "transport/advection terminology",
  },
  {
    family: PHENOMENON_FAMILY.FLUX,
    pattern: /\b(?:flux\s+(?:density|vector|divergence)|net\s+flux|radiative\s+flux|heat\s+flux|energy\s+flux|mass\s+flux|particle\s+flux|through(?:put)?)\b/i,
    evidenceLabel: "flux/throughput terminology",
  },
  {
    family: PHENOMENON_FAMILY.DEFORMATION,
    pattern: /\b(?:deformat(?:ion|ive)|strain\s+(?:tensor|field|rate)|stress\s+(?:field|tensor)|elastic\s+deform|plastic\s+deform|fracture|yielding|shear\s+strain)\b/i,
    evidenceLabel: "mechanical deformation terminology",
  },
  {
    family: PHENOMENON_FAMILY.INSTABILITY,
    pattern: /\b(?:instabilit(?:y|ies)|turbulent\s+transit|Kelvin[–—\-]Helmholtz|Rayleigh[–—\-]Taylor|convective\s+instability|baroclinic\s+instability|singularit(?:y|ies)|blow[- ]up)\b/i,
    evidenceLabel: "instability/singularity terminology",
  },
  {
    family: PHENOMENON_FAMILY.TRANSITION,
    pattern: /\b(?:phase\s+transition|state\s+transition|transition\s+from\s+smooth|laminar[- ]to[- ]turbulent|order[- ]disorder\s+transition|critical\s+transition|bifurcation|onset\s+of\s+turbulence)\b/i,
    evidenceLabel: "transition/phase-change terminology",
  },
  {
    family: PHENOMENON_FAMILY.EQUILIBRIUM,
    pattern: /\b(?:thermodynamic\s+equilibrium|mechanical\s+equilibrium|hydrostatic\s+balance|radiative\s+equilibrium|steady[- ]state\s+(?:solution|flow)|balanced\s+state)\b/i,
    evidenceLabel: "equilibrium/steady-state terminology",
  },
  {
    family: PHENOMENON_FAMILY.ACCUMULATION,
    pattern: /\b(?:accumulat(?:ion|es?)|buildup|deposit(?:ion)?|collect(?:ion|ed)\s+(?:rain|mass|material)|aggregat(?:ion|es?))\b/i,
    evidenceLabel: "accumulation/collection terminology",
  },
  {
    family: PHENOMENON_FAMILY.DISSIPATION,
    pattern: /\b(?:dissipat(?:ion|ive|es?)|energy\s+loss|attenuat(?:ion|es?)|damping|decay\s+(?:rate|of\s+energy)|viscous\s+dissipation)\b/i,
    evidenceLabel: "dissipation/decay terminology",
  },
  {
    family: PHENOMENON_FAMILY.LAYERED_SYSTEM,
    pattern: /\b(?:stratif(?:ied|ication)|atmospheric\s+layer|troposphere|stratosphere|ionosphere|thermocline|layered\s+(?:system|structure|medium)|concentric\s+shell|shell\s+(?:layer|structure))\b/i,
    evidenceLabel: "layered/stratified system terminology",
  },
  {
    family: PHENOMENON_FAMILY.BOUNDARY_INTERACTION,
    pattern: /\b(?:boundary\s+(?:layer|condition|interaction|effect)|interface\s+(?:between|dynamics?)|free\s+surface|contact\s+(?:force|zone)|surface\s+tension)\b/i,
    evidenceLabel: "boundary/interface terminology",
  },
  {
    family: PHENOMENON_FAMILY.LOCAL_GLOBAL_STRUCTURE,
    pattern: /\b(?:local\s+(?:geometry|structure|property|behavior)\b[^.]*\bglobal|global\b[^.]*\blocal\s+(?:geometry|structure|property|behavior)|topological\s+(?:structure|property)|local[- ]global\s+correspondence)\b/i,
    evidenceLabel: "local-global structure terminology",
  },
];

// ── Carrier detection rules ───────────────────────────────────────────────────

const CARRIER_RULES = [
  { carrier: CARRIER_TYPE.EARTH,       pattern: /\b(?:Earth[- ]system|planet\s+Earth|the\s+Earth(?!'s\s+core)|terrestrial\s+(?:atmosphere|surface)|global\s+(?:Earth|climate|warming))\b/i },
  { carrier: CARRIER_TYPE.ATMOSPHERE,  pattern: /\b(?:atmosphere|atmospheric\s+(?:layer|flow|temperature|pressure|column|dynamics|boundary|circulation)|troposphere|stratosphere)\b/i },
  { carrier: CARRIER_TYPE.OCEAN,       pattern: /\b(?:ocean(?:ic)?|seawater|deep\s+water|thermohaline|marine\s+(?:layer|circulation))\b/i },
  { carrier: CARRIER_TYPE.PLANET,      pattern: /\b(?:planet(?:ary)?\s+(?:orbit|surface|atmosphere|interior)|exoplanet|Mars\s+(?:atmosphere|surface))\b/i },
  { carrier: CARRIER_TYPE.SPHERE,      pattern: /\b(?:(?:three-dimensional|unit)\s+sphere|sphere\s+S[²2]|spherical\s+(?:surface|domain)|closed\s+spherical)\b/i },
  { carrier: CARRIER_TYPE.SHELL,       pattern: /\b(?:spherical\s+shell|concentric\s+shell|thin\s+shell|shell\s+(?:model|structure))\b/i },
  { carrier: CARRIER_TYPE.MANIFOLD,    pattern: /\b(?:Riemannian\s+manifold|smooth\s+manifold|differential\s+manifold|manifold\s+(?:M|structure|topology))\b/i },
  // STATE_SPACE = explicit dynamical/state spaces only. Hilbert space is an
  // abstract mathematical domain (see ABSTRACT_DOMAIN), not a physical state space.
  { carrier: CARRIER_TYPE.STATE_SPACE, pattern: /\b(?:state\s+space|phase\s+space|configuration\s+space|parameter\s+space)\b/i },
  { carrier: CARRIER_TYPE.MATERIAL,    pattern: /\b(?:material\s+(?:sample|property|deformation)|solid\s+body|crystal|elastic\s+material|porous\s+medium)\b/i },
  { carrier: CARRIER_TYPE.CELL,        pattern: /\b(?:biological\s+cell|intracellular|cell\s+membrane|cellular\s+transport)\b/i },
  // Trailing (?!\w) instead of \b: alternatives may end on non-ASCII symbols
  // (Ω, ℝ) where a \b word boundary never fires and would wrongly reject the match.
  { carrier: CARRIER_TYPE.VOLUME,      pattern: /\b(?:bounded\s+domain\s+Ω|domain\s+Ω\s*⊂\s*ℝ|finite\s+volume|fluid\s+domain|spatial\s+domain|three-dimensional\s+domain)(?!\w)/i },
  { carrier: CARRIER_TYPE.ABSTRACT_DOMAIN, pattern: /\b(?:Hilbert\s+space|Banach\s+space|function\s+space|abstract\s+(?:space|domain)|operator\s+algebra)\b/i },
  // PARTICLE_SYSTEM only from explicit particle/gas system description, NOT quantum text alone
  { carrier: CARRIER_TYPE.PARTICLE_SYSTEM, pattern: /\b(?:particle\s+system|gas\s+(?:of\s+particles|dynamics)|ensemble\s+of\s+particles|N-body\s+system|particle\s+cloud)\b/i },
];

// ── Source status detection ───────────────────────────────────────────────────

function detectSourceStatus(text) {
  if (/\b(?:observational\s+data|satellite\s+observations?|in[- ]situ\s+measurements?|measured\s+dataset|remote\s+sensing\s+data|observing\s+system|reanalysis\s+(?:product|data))\b/i.test(text))
    return SOURCE_STATUS.EMPIRICAL;
  if (/\b(?:numerical\s+simulation|model\s+output|simulation\s+(?:result|output|data)|model[- ]derived|climate\s+model|model\s+run)\b/i.test(text))
    return SOURCE_STATUS.MODEL_DERIVED;
  if (/\b(?:conceptual|qualitative\s+(?:description|statement)|no\s+(?:spatial|numerical)\s+data|abstract\s+description)\b/i.test(text))
    return SOURCE_STATUS.CONCEPTUAL;
  if (/\b(?:(?:the\s+)?(?:source|paper|study)\s+(?:describes?|states?|defines?|discusses?)|source\s+text\s+(?:mentions?|identifies?))\b/i.test(text))
    return SOURCE_STATUS.SOURCE_DESCRIBED;
  return SOURCE_STATUS.UNKNOWN;
}

// ── Temporal requirement detection ───────────────────────────────────────────

function detectTemporalRequirement(text) {
  if (/\b(?:for\s+all\s+time|finite[-\s]time|time[- ]dependent|time\s+evolution|evolves?\s+(?:in\s+)?(?:time|over)|trajectory\s+γ\s*:\s*\[0|t\s*∈\s*\[0)\b/i.test(text))
    return TEMPORAL_REQUIREMENT.TIME_DEPENDENT;
  if (/\b(?:iterative|iteration|converges?|repeated\s+(?:step|application)|algorithm)\b/i.test(text))
    return TEMPORAL_REQUIREMENT.ITERATIVE;
  if (/\b(?:transition\s+from|phase\s+transition|laminar[- ]to[- ]turbulent|onset\s+of)\b/i.test(text))
    return TEMPORAL_REQUIREMENT.TRANSITIONAL;
  if (/\b(?:parameter\s+(?:value|space|sweep)|λ\s*∈|varies?\s+(?:with\s+)?parameter)\b/i.test(text))
    return TEMPORAL_REQUIREMENT.PARAMETER_DEPENDENT;
  if (/\b(?:steady\s+state|time[- ]independent|static\s+(?:field|solution)|stationary)\b/i.test(text))
    return TEMPORAL_REQUIREMENT.STATIC;
  return TEMPORAL_REQUIREMENT.UNKNOWN;
}

// ── Spatial domain detection ──────────────────────────────────────────────────

function detectSpatialDomain(text, carrier) {
  if (carrier === CARRIER_TYPE.STATE_SPACE || carrier === CARRIER_TYPE.ABSTRACT_DOMAIN)
    return SPATIAL_DOMAIN.ABSTRACT_SPACE;
  if (carrier === CARRIER_TYPE.MANIFOLD) return SPATIAL_DOMAIN.MANIFOLD;
  if (carrier === CARRIER_TYPE.SPHERE || carrier === CARRIER_TYPE.SHELL) return SPATIAL_DOMAIN.SPHERE;
  if (/\b(?:domain\s+Ω\s*⊂\s*ℝ[³3]|three-dimensional\s+domain|bounded\s+volume|R\^3\s+domain)\b/i.test(text)) return SPATIAL_DOMAIN.VOLUME;
  if (/\b(?:global\s+(?:domain|atmosphere|ocean|scale))\b/i.test(text)) return SPATIAL_DOMAIN.GLOBAL;
  if (/\b(?:regional\s+(?:domain|scale|area))\b/i.test(text)) return SPATIAL_DOMAIN.REGIONAL;
  if (carrier === CARRIER_TYPE.VOLUME) return SPATIAL_DOMAIN.VOLUME;
  if (carrier === CARRIER_TYPE.ATMOSPHERE || carrier === CARRIER_TYPE.EARTH || carrier === CARRIER_TYPE.OCEAN)
    return SPATIAL_DOMAIN.GLOBAL;
  return SPATIAL_DOMAIN.UNKNOWN;
}

// ── Quantity detection ────────────────────────────────────────────────────────

const QUANTITY_PATTERNS = [
  { symbol: "v", meaning: "velocity", unit: "m/s",  pattern: /\bvelocit(?:y|ies)\b/i },
  { symbol: "T", meaning: "temperature",unit: "K",  pattern: /\btemperature\b/i },
  { symbol: "p", meaning: "pressure",  unit: "Pa",  pattern: /\bpressure\b/i },
  { symbol: "ρ", meaning: "density",   unit: "kg/m³",pattern: /\bdensit(?:y|ies)\b/i },
  { symbol: "c", meaning: "concentration",unit: "mol/m³",pattern: /\bconcentrat(?:ion|ions)\b/i },
  { symbol: "E", meaning: "energy",    unit: "J",   pattern: /\benergy\b/i },
  { symbol: "F", meaning: "flux",      unit: "W/m²",pattern: /\bflux\b/i },
  { symbol: "∇", meaning: "gradient",  unit: null,  pattern: /\bgradient\b/i },
  { symbol: "κ", meaning: "curvature", unit: "m⁻¹", pattern: /\bcurvature\b/i },
  { symbol: "σ", meaning: "stress",    unit: "Pa",  pattern: /\bstress(?:\s+tensor)?\b/i },
  { symbol: "ε", meaning: "strain",    unit: null,  pattern: /\bstrain(?:\s+(?:tensor|rate|field))?\b/i },
  { symbol: "γᵢ", meaning: "trajectory",unit: null, pattern: /\btrajectory\s+γ|γ[ᵢi]\s*:|\bγ[ᵢi]\s*\(/i },
  { symbol: "L", meaning: "residual L",unit: "[0,1]",pattern: /\bresidual\s+(?:L|component)|L_(?:dir|flow|coll|struct|info)\b/ },
  { symbol: "A",  meaning: "amplitude",unit: null,  pattern: /\bamplitude\b/i },
  { symbol: "φ",  meaning: "phase",    unit: "rad", pattern: /\bphase\b/i },
];

function detectQuantities(text) {
  return QUANTITY_PATTERNS
    .filter((q) => q.pattern.test(text))
    .map((q) => {
      const snippet = evidenceSnippet(text, q.pattern);
      return makeQuantity({ symbol: q.symbol, meaning: q.meaning, unit: q.unit || undefined, evidenceRef: snippet });
    });
}

// ── Observable variable definitions per family ────────────────────────────────

const OBSERVABLE_DEFS = {
  [PHENOMENON_FAMILY.FLOW]: [
    { name: "velocity vectors", description: "3D velocity at each point", required: true },
    { name: "spatial coordinates", description: "x,y,z position grid", required: true },
    { name: "time series", description: "temporal evolution", required: false },
  ],
  [PHENOMENON_FAMILY.FIELD]: [
    { name: "spatial coordinates", description: "x,y,z or lat/lon/alt", required: true },
    { name: "field values", description: "scalar or vector at each point", required: true },
  ],
  [PHENOMENON_FAMILY.WAVE]: [
    { name: "spatial position", description: "wave propagation axis", required: true },
    { name: "amplitude", description: "wave height/intensity", required: true },
    { name: "phase/time", description: "phase or time parameter", required: true },
  ],
  [PHENOMENON_FAMILY.OSCILLATION]: [
    { name: "displacement", description: "oscillation displacement", required: true },
    { name: "time", description: "time variable", required: true },
    { name: "frequency", description: "oscillation frequency", required: false },
  ],
  [PHENOMENON_FAMILY.TRAJECTORY]: [
    { name: "position vectors", description: "x,y,z path points", required: true },
    { name: "time parameter", description: "t along trajectory", required: true },
  ],
  [PHENOMENON_FAMILY.ORBIT]: [
    { name: "state vectors", description: "position + momentum", required: true },
    { name: "time", description: "orbital period reference", required: true },
  ],
  [PHENOMENON_FAMILY.ROTATION]: [
    { name: "angular velocity", description: "ω vector", required: true },
    { name: "rotation axis", description: "unit vector along axis", required: true },
  ],
  [PHENOMENON_FAMILY.DIFFUSION]: [
    { name: "concentration/density", description: "diffusing quantity", required: true },
    { name: "spatial coordinates", description: "space for diffusion", required: true },
    { name: "time", description: "diffusion time", required: true },
  ],
  [PHENOMENON_FAMILY.TRANSPORT]: [
    { name: "transport velocity", description: "advecting velocity field", required: true },
    { name: "tracer/quantity", description: "quantity being transported", required: true },
    { name: "spatial coordinates", description: "domain grid", required: true },
  ],
  [PHENOMENON_FAMILY.FLUX]: [
    { name: "flux vector/density", description: "directional flux", required: true },
    { name: "surface normal", description: "boundary orientation", required: false },
  ],
  [PHENOMENON_FAMILY.DEFORMATION]: [
    { name: "displacement field", description: "deformation u(x)", required: true },
    { name: "strain tensor", description: "ε or engineering strain", required: false },
  ],
  [PHENOMENON_FAMILY.INSTABILITY]: [
    { name: "base state", description: "initial stable configuration", required: true },
    { name: "perturbation", description: "destabilizing perturbation", required: false },
    { name: "growth rate", description: "instability growth parameter", required: false },
  ],
  [PHENOMENON_FAMILY.TRANSITION]: [
    { name: "order parameter", description: "quantity tracking transition", required: true },
    { name: "transition threshold", description: "critical value", required: false },
  ],
  [PHENOMENON_FAMILY.EQUILIBRIUM]: [
    { name: "state variable", description: "quantity at equilibrium", required: true },
    { name: "forcing terms", description: "driving vs damping", required: false },
  ],
  [PHENOMENON_FAMILY.ACCUMULATION]: [
    { name: "accumulated quantity", description: "total in region", required: true },
    { name: "spatial domain", description: "accumulation region", required: true },
  ],
  [PHENOMENON_FAMILY.DISSIPATION]: [
    { name: "energy/quantity", description: "dissipating quantity", required: true },
    { name: "dissipation rate", description: "rate of loss", required: false },
  ],
  [PHENOMENON_FAMILY.LAYERED_SYSTEM]: [
    { name: "layer boundaries", description: "altitudes or depths", required: true },
    { name: "layer quantity", description: "field value per layer", required: true },
  ],
  [PHENOMENON_FAMILY.BOUNDARY_INTERACTION]: [
    { name: "boundary geometry", description: "interface shape", required: true },
    { name: "interaction quantity", description: "force/flux at boundary", required: false },
  ],
  [PHENOMENON_FAMILY.LOCAL_GLOBAL_STRUCTURE]: [
    { name: "local property", description: "geometric/topological local measure", required: true },
    { name: "global invariant", description: "topological or global quantity", required: false },
  ],
};

function buildObservableVariables(family, evidenceRef) {
  const defs = OBSERVABLE_DEFS[family] || [];
  return defs.map((d) => makeObservableVariable({ ...d, evidenceRef: d.required ? evidenceRef : null }));
}

// ── Renderer requirement selection per family ─────────────────────────────────

const RENDERER_MAP = {
  [PHENOMENON_FAMILY.FLOW]:       { renderer: RENDERER_REQUIREMENT.FLOW,       req: ["velocity vectors","spatial grid"], opt: ["time steps"] },
  [PHENOMENON_FAMILY.FIELD]:      { renderer: RENDERER_REQUIREMENT.FIELD,      req: ["spatial coordinates","field values"], opt: ["time steps","color mapping"] },
  [PHENOMENON_FAMILY.WAVE]:       { renderer: RENDERER_REQUIREMENT.WAVE_OSCILLATION, req: ["position","amplitude"], opt: ["phase","time"] },
  [PHENOMENON_FAMILY.OSCILLATION]:{ renderer: RENDERER_REQUIREMENT.WAVE_OSCILLATION, req: ["time","displacement"], opt: ["frequency","phase"] },
  [PHENOMENON_FAMILY.TRAJECTORY]: { renderer: RENDERER_REQUIREMENT.TRAJECTORY_ORBIT, req: ["position sequence","time"], opt: ["velocity"] },
  [PHENOMENON_FAMILY.ORBIT]:      { renderer: RENDERER_REQUIREMENT.TRAJECTORY_ORBIT, req: ["state vectors","time"], opt: ["orbital elements"] },
  [PHENOMENON_FAMILY.ROTATION]:   { renderer: RENDERER_REQUIREMENT.FIELD,      req: ["rotation axis","angular velocity"], opt: [] },
  [PHENOMENON_FAMILY.DIFFUSION]:  { renderer: RENDERER_REQUIREMENT.DIFFUSION,  req: ["concentration","spatial grid","time"], opt: ["diffusivity"] },
  [PHENOMENON_FAMILY.TRANSPORT]:  { renderer: RENDERER_REQUIREMENT.FLOW,       req: ["advecting velocity","tracer field","spatial grid"], opt: [] },
  [PHENOMENON_FAMILY.FLUX]:       { renderer: RENDERER_REQUIREMENT.VECTOR_FIELD,req: ["flux vector","domain boundary"], opt: [] },
  [PHENOMENON_FAMILY.DEFORMATION]:{ renderer: RENDERER_REQUIREMENT.SURFACE_MANIFOLD, req: ["displacement field","reference geometry"], opt: ["strain tensor"] },
  [PHENOMENON_FAMILY.INSTABILITY]:{ renderer: RENDERER_REQUIREMENT.TRANSITION, req: ["base state","perturbation profile"], opt: ["growth rate"] },
  [PHENOMENON_FAMILY.TRANSITION]: { renderer: RENDERER_REQUIREMENT.TRANSITION, req: ["order parameter","transition threshold"], opt: [] },
  [PHENOMENON_FAMILY.EQUILIBRIUM]:{ renderer: RENDERER_REQUIREMENT.FIELD,      req: ["state variable"], opt: ["forcing terms"] },
  [PHENOMENON_FAMILY.ACCUMULATION]:{ renderer: RENDERER_REQUIREMENT.FIELD,     req: ["accumulated quantity","spatial domain"], opt: [] },
  [PHENOMENON_FAMILY.DISSIPATION]:{ renderer: RENDERER_REQUIREMENT.FIELD,      req: ["dissipating quantity"], opt: ["rate field"] },
  [PHENOMENON_FAMILY.LAYERED_SYSTEM]:{ renderer: RENDERER_REQUIREMENT.LAYER_CROSS_SECTION, req: ["layer boundaries","layer fields"], opt: ["cross section plane"] },
  [PHENOMENON_FAMILY.BOUNDARY_INTERACTION]:{ renderer: RENDERER_REQUIREMENT.SURFACE_MANIFOLD, req: ["boundary geometry","interaction quantity"], opt: [] },
  [PHENOMENON_FAMILY.LOCAL_GLOBAL_STRUCTURE]:{ renderer: RENDERER_REQUIREMENT.SURFACE_MANIFOLD, req: ["topological space","local patches"], opt: ["curvature map"] },
};

function buildRendererRequirements(family) {
  const def = RENDERER_MAP[family];
  if (!def) return [makeRendererRequirement({ renderer: RENDERER_REQUIREMENT.UNKNOWN, requiredInputs: [], optionalInputs: [] })];
  return [makeRendererRequirement({ renderer: def.renderer, requiredInputs: def.req, optionalInputs: def.opt })];
}

// ── Main detector function ────────────────────────────────────────────────────

/**
 * Detect phenomena from plain text.
 * Returns array of {family, evidenceRef, snippet} objects.
 * UNKNOWN and PHENOMENON_UNAVAILABLE are handled by buildPhenomenonProfilesV2.
 */
export function detectPhenomenonFamilies(text) {
  if (!text || typeof text !== "string") return [];
  const results = [];
  for (const rule of FAMILY_RULES) {
    const match = text.match(rule.pattern);
    if (match) {
      const start = Math.max(0, match.index - 40);
      const end = Math.min(text.length, match.index + match[0].length + 40);
      const snippet = `"…${text.slice(start, end).trim()}…"`;
      results.push({ family: rule.family, match: match[0], snippet, evidenceLabel: rule.evidenceLabel });
    }
  }
  return results;
}

/**
 * Detect primary carrier from text.
 * Returns { carrier, evidenceRef } or { carrier: UNKNOWN, evidenceRef: null }.
 */
export function detectCarrier(text) {
  if (!text) return { carrier: CARRIER_TYPE.UNKNOWN, evidenceRef: null };
  for (const rule of CARRIER_RULES) {
    const snippet = evidenceSnippet(text, rule.pattern);
    if (snippet) return { carrier: rule.carrier, evidenceRef: snippet };
  }
  return { carrier: CARRIER_TYPE.UNKNOWN, evidenceRef: null };
}

/**
 * Build V2 profiles from a plain-text artifact description.
 *
 * @param {{ id: string, title: string, text: string }} artifact
 * @param {object|null} mathProfile  — optional MathematicalRepresentationProfile (Stage 1/2)
 * @returns {import('./pcs-phenomenon-profile.js').PhenomenonProfileV2[]}
 */
export function buildPhenomenonProfilesV2(artifact, mathProfile = null) {
  const text = String((artifact && artifact.text) || "");
  const title = String((artifact && artifact.title) || "");
  const artifactId = String((artifact && artifact.id) || "artifact");
  const fullText = `${title}\n${text}`;

  const families = detectPhenomenonFamilies(fullText);
  if (families.length === 0) {
    // Return UNKNOWN/unavailable — do not fabricate a phenomenon
    return [makePhenomenonProfileV2({
      artifact_id: artifactId,
      phenomenon_id: `${artifactId}-unavailable`,
      label: title || "Unknown phenomenon",
      phenomenon_family: { value: PHENOMENON_FAMILY.PHENOMENON_UNAVAILABLE, evidenceRef: null, sourceStatus: SOURCE_STATUS.UNKNOWN },
      phenomenon_type: { value: PHENOMENON_FAMILY.UNKNOWN, evidenceRef: null, sourceStatus: SOURCE_STATUS.UNKNOWN },
      carrier_type: { value: CARRIER_TYPE.UNKNOWN, evidenceRef: null, sourceStatus: SOURCE_STATUS.UNKNOWN },
      spatial_domain: { value: SPATIAL_DOMAIN.UNKNOWN, evidenceRef: null, sourceStatus: SOURCE_STATUS.UNKNOWN },
      temporal_requirement: { value: TEMPORAL_REQUIREMENT.UNKNOWN, evidenceRef: null, sourceStatus: SOURCE_STATUS.UNKNOWN },
      representation_status: { value: "INSUFFICIENT SIGNAL", evidenceRef: null, sourceStatus: SOURCE_STATUS.UNKNOWN },
      source_status: { value: SOURCE_STATUS.UNKNOWN, evidenceRef: null, sourceStatus: SOURCE_STATUS.UNKNOWN },
      renderer_requirements: [makeRendererRequirement({ renderer: RENDERER_REQUIREMENT.NOT_APPLICABLE, requiredInputs: [], optionalInputs: [] })],
      evidence_refs: [],
      confidence_status: "UNKNOWN — INSUFFICIENT SOURCE SIGNAL",
    })];
  }

  const carrierResult = detectCarrier(fullText);
  const sourceStatus = detectSourceStatus(fullText);
  const temporal = detectTemporalRequirement(fullText);
  const quantities = detectQuantities(fullText);

  return families.map((hit, idx) => {
    const family = hit.family;
    const spatialDomain = detectSpatialDomain(fullText, carrierResult.carrier);
    const observables = buildObservableVariables(family, hit.snippet);
    const rendererReqs = buildRendererRequirements(family);

    // Math → phenomenon bridge: only if math profile has matching evidence
    let mathBasis = null;
    if (mathProfile && mathProfile.objects) {
      const mathObj = mathProfile.objects.find((o) =>
        (family === PHENOMENON_FAMILY.FLOW && /VECTOR_FIELD|TRAJECTORY/i.test(o.type)) ||
        (family === PHENOMENON_FAMILY.TRAJECTORY && /TRAJECTORY/i.test(o.type)) ||
        (family === PHENOMENON_FAMILY.FIELD && /VECTOR_FIELD|SCALAR_FIELD/i.test(o.type))
      );
      if (mathObj && mathObj.evidenceRef) mathBasis = `Bridge: ${mathObj.type} — ${mathObj.evidenceRef}`;
    }

    return makePhenomenonProfileV2({
      artifact_id: artifactId,
      phenomenon_id: `${artifactId}-ph${idx}-${family.toLowerCase()}`,
      label: `${family.charAt(0) + family.slice(1).toLowerCase().replace(/_/g, " ")} — ${hit.match}`,
      phenomenon_family: { value: family, evidenceRef: hit.snippet, sourceStatus },
      phenomenon_type: { value: family, evidenceRef: hit.snippet, sourceStatus },
      carrier_type: { value: carrierResult.carrier, evidenceRef: carrierResult.evidenceRef, sourceStatus },
      spatial_domain: { value: spatialDomain, evidenceRef: hit.snippet, sourceStatus },
      quantities,
      temporal_requirement: { value: temporal, evidenceRef: null, sourceStatus },
      representation_status: { value: sourceStatus === SOURCE_STATUS.EMPIRICAL ? "EMPIRICAL"
        : sourceStatus === SOURCE_STATUS.MODEL_DERIVED ? "MODEL-DERIVED"
        : "SOURCE-DESCRIBED",
        evidenceRef: hit.snippet, sourceStatus },
      source_status: { value: sourceStatus, evidenceRef: hit.snippet, sourceStatus },
      mathematical_basis: mathBasis,
      renderer_requirements: rendererReqs,
      observable_variables: observables,
      evidence_refs: [hit.snippet, carrierResult.evidenceRef].filter(Boolean),
      confidence_status: `DETECTED — LITERAL MATCH — ${hit.evidenceLabel}`,
    });
  });
}

// ── Summary helper ─────────────────────────────────────────────────────────────

export function insufficientPhenomenonSummary(profiles) {
  if (!profiles || profiles.length === 0) return "PHENOMENON UNAVAILABLE — NO SOURCE SIGNAL";
  if (profiles.length === 1 && profiles[0].phenomenon_family.value === PHENOMENON_FAMILY.PHENOMENON_UNAVAILABLE)
    return `PHENOMENON UNAVAILABLE — ${profiles[0].confidence_status}`;
  return null;
}

// ── Kakeya Rain Field V2 profiles (real artifact) ─────────────────────────────
//
// Source: Kakeya Rain Field V1 paper (Alvin Lin, 2026)
// Three distinct phenomena from the paper:

export const KAKEYA_RAIN_FIELD_PHENOMENON_PROFILES = Object.freeze([

  // 1. Raindrop trajectory phenomenon
  makePhenomenonProfileV2({
    artifact_id: "kakeya-rain-field-v1",
    phenomenon_id: "krf-trajectory",
    label: "Raindrop trajectory γᵢ(t)",
    phenomenon_family: { value: PHENOMENON_FAMILY.TRAJECTORY,
      evidenceRef: "Ch.1 Formula: γᵢ : [0, Tᵢ] → Ω, vᵢ(t) = γ̇ᵢ(t); illustrative example (0,0,10)→(0.03,0,9.70)",
      sourceStatus: SOURCE_STATUS.SOURCE_DESCRIBED },
    phenomenon_type: { value: "TIME_PARAMETERIZED_PATH",
      evidenceRef: "Ch.1: trajectory parameterized by time t ∈ [0, Tᵢ]", sourceStatus: SOURCE_STATUS.SOURCE_DESCRIBED },
    carrier_type: { value: CARRIER_TYPE.VOLUME,
      evidenceRef: "Ch.1: 'bounded domain Ω ⊂ ℝ³' — atmospheric volume",
      sourceStatus: SOURCE_STATUS.SOURCE_DESCRIBED },
    spatial_domain: { value: SPATIAL_DOMAIN.VOLUME,
      evidenceRef: "Ch.1 Definition: Ω ⊂ ℝ³", sourceStatus: SOURCE_STATUS.SOURCE_DESCRIBED },
    quantities: [
      makeQuantity({ symbol: "γᵢ", meaning: "trajectory path", unit: null, evidenceRef: "Ch.1: γᵢ : [0,Tᵢ] → Ω" }),
      makeQuantity({ symbol: "vᵢ", meaning: "velocity along path", unit: "m/s", evidenceRef: "Ch.1: vᵢ(t) = γ̇ᵢ(t)" }),
      makeQuantity({ symbol: "t", meaning: "time parameter", unit: "s", evidenceRef: "Ch.1: t ∈ [0, Tᵢ]" }),
    ],
    temporal_requirement: { value: TEMPORAL_REQUIREMENT.TIME_DEPENDENT,
      evidenceRef: "Ch.1: γᵢ : [0, Tᵢ] → Ω is time-parameterized", sourceStatus: SOURCE_STATUS.SOURCE_DESCRIBED },
    representation_status: { value: "SOURCE-DESCRIBED / ILLUSTRATIVE EXAMPLE",
      evidenceRef: "Ch.1 hypothetical example; not empirical dataset", sourceStatus: SOURCE_STATUS.SOURCE_DESCRIBED },
    source_status: { value: SOURCE_STATUS.SOURCE_DESCRIBED,
      evidenceRef: "Ch.1: paper defines trajectory mathematically; example coordinates are illustrative",
      sourceStatus: SOURCE_STATUS.SOURCE_DESCRIBED },
    observable_variables: [
      makeObservableVariable({ name: "position sequence", description: "x,y,z points along γᵢ(t)", required: true, evidenceRef: "Ch.1 example: (0,0,10)→(0.03,0,9.70)" }),
      makeObservableVariable({ name: "time parameter t", description: "t ∈ [0,Tᵢ]", required: true, evidenceRef: "Ch.1" }),
      makeObservableVariable({ name: "velocity vᵢ(t)", description: "optional directional data", required: false, evidenceRef: "Ch.1" }),
    ],
    renderer_requirements: [makeRendererRequirement({
      renderer: RENDERER_REQUIREMENT.TRAJECTORY_ORBIT,
      requiredInputs: ["position sequence along γᵢ", "time parameter t"],
      optionalInputs: ["velocity vᵢ(t)"],
    })],
    evidence_refs: ["Ch.1 Definition: γᵢ : [0, Tᵢ] → Ω", "Ch.1 hypothetical example"],
    confidence_status: "DETECTED — LITERAL SOURCE — γᵢ trajectory formula explicit in Ch.1",
  }),

  // 2. Rain collection phenomenon (Kakeya set problem)
  makePhenomenonProfileV2({
    artifact_id: "kakeya-rain-field-v1",
    phenomenon_id: "krf-accumulation-collection",
    label: "Rain collection across all directions",
    phenomenon_family: { value: PHENOMENON_FAMILY.ACCUMULATION,
      evidenceRef: "Ch.2/3: rain collection problem — Besicovitch set / needle in every direction",
      sourceStatus: SOURCE_STATUS.SOURCE_DESCRIBED },
    phenomenon_type: { value: "DIRECTIONAL_ACCUMULATION",
      evidenceRef: "Ch.2: classical Kakeya problem — set containing unit segment in every direction",
      sourceStatus: SOURCE_STATUS.SOURCE_DESCRIBED },
    carrier_type: { value: CARRIER_TYPE.VOLUME,
      evidenceRef: "Ch.2: domain Ω ⊂ ℝ³", sourceStatus: SOURCE_STATUS.SOURCE_DESCRIBED },
    spatial_domain: { value: SPATIAL_DOMAIN.VOLUME,
      evidenceRef: "Ch.2: bounded atmospheric domain Ω", sourceStatus: SOURCE_STATUS.SOURCE_DESCRIBED },
    quantities: [
      makeQuantity({ symbol: "L_dir", meaning: "directional residual", unit: "[0,1]", evidenceRef: "Abstract: normalized residual components" }),
    ],
    temporal_requirement: { value: TEMPORAL_REQUIREMENT.UNKNOWN,
      evidenceRef: null, sourceStatus: SOURCE_STATUS.UNKNOWN },
    representation_status: { value: "SOURCE-DESCRIBED",
      evidenceRef: "Ch.2: mathematical description; no measured accumulation dataset",
      sourceStatus: SOURCE_STATUS.SOURCE_DESCRIBED },
    source_status: { value: SOURCE_STATUS.SOURCE_DESCRIBED,
      evidenceRef: "Ch.2: Kakeya problem definition", sourceStatus: SOURCE_STATUS.SOURCE_DESCRIBED },
    observable_variables: [
      makeObservableVariable({ name: "accumulated quantity", description: "rain collected in each direction bin", required: true, evidenceRef: "Ch.2" }),
      makeObservableVariable({ name: "direction space S²", description: "sphere of directions", required: true, evidenceRef: "Ch.2" }),
    ],
    renderer_requirements: [makeRendererRequirement({
      renderer: RENDERER_REQUIREMENT.FIELD,
      requiredInputs: ["direction space", "collection density per direction"],
      optionalInputs: [],
    })],
    evidence_refs: ["Ch.2: classical Kakeya set — unit needle in every direction", "Abstract: rain collection problem"],
    confidence_status: "DETECTED — SOURCE LITERAL — Ch.2 defines accumulation problem explicitly",
  }),

  // 3. PCS residual field phenomenon
  makePhenomenonProfileV2({
    artifact_id: "kakeya-rain-field-v1",
    phenomenon_id: "krf-residual-field",
    label: "PCS 5-component residual field",
    phenomenon_family: { value: PHENOMENON_FAMILY.FIELD,
      evidenceRef: "Abstract: 'Five normalized residual components: L_direction, L_flow, L_collection, L_structure, L_information'",
      sourceStatus: SOURCE_STATUS.SOURCE_DESCRIBED },
    phenomenon_type: { value: "MULTI_COMPONENT_RESIDUAL_FIELD",
      evidenceRef: "Ch.8: PCS residuals — 5 components defined", sourceStatus: SOURCE_STATUS.SOURCE_DESCRIBED },
    carrier_type: { value: CARRIER_TYPE.STATE_SPACE,
      evidenceRef: "Ch.8: residuals defined in abstract 5D state space [0,1]⁵",
      sourceStatus: SOURCE_STATUS.SOURCE_DESCRIBED },
    spatial_domain: { value: SPATIAL_DOMAIN.ABSTRACT_SPACE,
      evidenceRef: "Ch.8: residuals are in [0,1]⁵ — not physical XYZ", sourceStatus: SOURCE_STATUS.SOURCE_DESCRIBED },
    quantities: [
      makeQuantity({ symbol: "L_dir",    meaning: "direction residual",    unit: "[0,1]", evidenceRef: "Abstract" }),
      makeQuantity({ symbol: "L_flow",   meaning: "flow residual",         unit: "[0,1]", evidenceRef: "Abstract" }),
      makeQuantity({ symbol: "L_coll",   meaning: "collection residual",   unit: "[0,1]", evidenceRef: "Abstract" }),
      makeQuantity({ symbol: "L_struct", meaning: "structure residual",    unit: "[0,1]", evidenceRef: "Abstract" }),
      makeQuantity({ symbol: "L_info",   meaning: "information residual",  unit: "[0,1]", evidenceRef: "Abstract" }),
    ],
    temporal_requirement: { value: TEMPORAL_REQUIREMENT.UNKNOWN,
      evidenceRef: null, sourceStatus: SOURCE_STATUS.UNKNOWN },
    representation_status: { value: "SOURCE-DESCRIBED / CONCEPTUAL",
      evidenceRef: "Ch.8: residual definitions are conceptual; no measured values in paper",
      sourceStatus: SOURCE_STATUS.SOURCE_DESCRIBED },
    source_status: { value: SOURCE_STATUS.SOURCE_DESCRIBED,
      evidenceRef: "Abstract: normalized residual component definition",
      sourceStatus: SOURCE_STATUS.SOURCE_DESCRIBED },
    observable_variables: [
      makeObservableVariable({ name: "L_dir, L_flow, L_coll, L_struct, L_info", description: "5 residual scalar values per state", required: true, evidenceRef: "Abstract" }),
    ],
    renderer_requirements: [makeRendererRequirement({
      renderer: RENDERER_REQUIREMENT.STATE_SPACE,
      requiredInputs: ["5 residual component values"],
      optionalInputs: ["color encoding per component"],
    })],
    evidence_refs: ["Abstract: five normalized residual components", "Ch.8: PCS Residuals"],
    confidence_status: "DETECTED — LITERAL SOURCE — 5 components named explicitly in Abstract",
  }),
]);

// ── Built-in test artifact profiles for negative/UNKNOWN cases ────────────────

export const ABSTRACT_MATH_PHENOMENON_PROFILE = Object.freeze(
  makePhenomenonProfileV2({
    artifact_id: "abstract-math-test",
    phenomenon_id: "abstract-math-unavailable",
    label: "Abstract theorem — no observable phenomenon",
    phenomenon_family: { value: PHENOMENON_FAMILY.PHENOMENON_UNAVAILABLE, evidenceRef: null, sourceStatus: SOURCE_STATUS.UNKNOWN },
    phenomenon_type: { value: PHENOMENON_FAMILY.UNKNOWN, evidenceRef: null, sourceStatus: SOURCE_STATUS.UNKNOWN },
    carrier_type: { value: CARRIER_TYPE.UNKNOWN, evidenceRef: null, sourceStatus: SOURCE_STATUS.UNKNOWN },
    spatial_domain: { value: SPATIAL_DOMAIN.UNKNOWN, evidenceRef: null, sourceStatus: SOURCE_STATUS.UNKNOWN },
    temporal_requirement: { value: TEMPORAL_REQUIREMENT.UNKNOWN, evidenceRef: null, sourceStatus: SOURCE_STATUS.UNKNOWN },
    representation_status: { value: "INSUFFICIENT SIGNAL", evidenceRef: null, sourceStatus: SOURCE_STATUS.UNKNOWN },
    source_status: { value: SOURCE_STATUS.UNKNOWN, evidenceRef: null, sourceStatus: SOURCE_STATUS.UNKNOWN },
    renderer_requirements: [makeRendererRequirement({ renderer: RENDERER_REQUIREMENT.NOT_APPLICABLE, requiredInputs: [], optionalInputs: [] })],
    evidence_refs: [],
    confidence_status: "UNKNOWN — INSUFFICIENT SOURCE SIGNAL",
  })
);

export const BUILT_IN_PHENOMENON_PROFILES = Object.freeze({
  "kakeya-rain-field-v1": KAKEYA_RAIN_FIELD_PHENOMENON_PROFILES,
  "abstract-math-test": [ABSTRACT_MATH_PHENOMENON_PROFILE],
});
