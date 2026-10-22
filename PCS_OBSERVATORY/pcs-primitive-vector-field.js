/**
 * pcs-primitive-vector-field.js — a field, and the arrows that are not it.
 *
 *   F : Ω → V,   P ↦ F(P),   F(P) ∈ V
 *
 * Entry 12 of the 3D primitive dictionary. Spec and scope in
 * primitive-vector-field-design-notes.md, which is GPT's canonical text; the
 * schematic beside it is a reference and has known errors, so nothing here is
 * read off the figure.
 *
 * The line this entry holds:
 *
 *     Vector Field ≠ a collection of arrow glyphs
 *
 * Arrows are F sampled at finitely many positions. Sampling density is a
 * rendering choice, so one field sampled at 5×5×5 and at 20×20×20 is one
 * field: `fieldIdentity` is unchanged and only `samplingRepresentation`
 * differs. A renderer may subsample what exists; it may never invent sample
 * locations to make the picture denser, because an invented arrow is a claim
 * about a place nobody looked.
 *
 * Three domain types, never silently converted, and for the two discrete ones
 * a grid is not a continuous field: with no interpolation declared there is
 * **no value** between samples — not an approximate one, none. Interpolation,
 * when declared, produces a separate derived object that carries its own
 * provenance, so an interpolated value can never pass as a measured one.
 *
 * Divergence, curl and flux are deliberately not implemented in v1.0. Their
 * names and provenance boundaries are reserved here so that a discrete
 * estimate can never later be bolted on as ∇·F — the same line entry 09 holds
 * when it refuses smooth curvature to a mesh.
 */

import {
  VECTOR_STATUS, VECTOR_REASON, STANDARD_BASIS,
  freeVector, boundVector, norm, isZero, unitVector,
} from "./pcs-primitive-vector.js?v=closure-walks-offgraph-v45-ff5c8e6c";

export const FIELD_SPEC = Object.freeze({
  id: "3D.PRIMITIVE.VECTOR_FIELD",
  version: "1.0",
  dimension: 3,
  dimensions: Object.freeze({ intrinsic: 3, ambient: 3, note: "a mapping defined on a region of ℝ³; the arrows are a finite sampling of it" }),
  definition: "F : Ω → V, P ↦ F(P) — the field is the mapping, not the arrows",
  domains: Object.freeze(["ANALYTIC_DOMAIN", "STRUCTURED_GRID", "UNSTRUCTURED_GRID"]),
  invariant: "sampling density is a rendering choice: it changes the representation, never the field's identity",
  reserved_operations: Object.freeze(["ANALYTIC_DIVERGENCE", "ANALYTIC_CURL", "DISCRETE_DIVERGENCE_ESTIMATE", "DISCRETE_CURL_ESTIMATE", "FIELD_FLUX_THROUGH_SURFACE"]),
  represents: null,
  is_not: Object.freeze(["Wind", "Flow", "Force", "Current", "Arrows", "Phenomenon"]),
});

export const FIELD_STATUS = Object.freeze({
  FIELD_VALID: "FIELD_VALID",
  FIELD_REFUSED: "FIELD_REFUSED",
});

export const DOMAIN_TYPE = Object.freeze({
  ANALYTIC_DOMAIN: "ANALYTIC_DOMAIN",
  STRUCTURED_GRID: "STRUCTURED_GRID",
  UNSTRUCTURED_GRID: "UNSTRUCTURED_GRID",
});

/** The sixteen refusal names, fixed with GPT before any code was written. */
export const FIELD_REASON = Object.freeze({
  DOMAIN_MISSING: "FIELD_DOMAIN_MISSING",
  DOMAIN_INVALID: "FIELD_DOMAIN_INVALID",
  SAMPLE_POINT_NON_FINITE: "FIELD_SAMPLE_POINT_NON_FINITE",
  SAMPLE_VECTOR_INVALID: "FIELD_SAMPLE_VECTOR_INVALID",
  SAMPLE_COUNT_MISMATCH: "FIELD_SAMPLE_COUNT_MISMATCH",
  DUPLICATE_SAMPLE_POINT: "FIELD_DUPLICATE_SAMPLE_POINT",
  DOMAIN_DIMENSION_MISMATCH: "FIELD_DOMAIN_DIMENSION_MISMATCH",
  VECTOR_SPACE_MISMATCH: "FIELD_VECTOR_SPACE_MISMATCH",
  FRAME_TRANSFORM_MISSING: "FIELD_FRAME_TRANSFORM_MISSING",
  PHYSICAL_DIMENSION_MISMATCH: "FIELD_PHYSICAL_DIMENSION_MISMATCH",
  QUERY_OUTSIDE_DOMAIN: "FIELD_QUERY_OUTSIDE_DOMAIN",
  VALUE_UNDEFINED_BETWEEN_SAMPLES: "FIELD_VALUE_UNDEFINED_BETWEEN_SAMPLES",
  INTERPOLATION_INVALID: "FIELD_INTERPOLATION_INVALID",
  ANALYTIC_EVALUATION_NON_FINITE: "FIELD_ANALYTIC_EVALUATION_NON_FINITE",
  RENDER_FRAME_UNAVAILABLE: "FIELD_RENDER_FRAME_UNAVAILABLE",
  GLYPH_SCALE_INVALID: "FIELD_GLYPH_SCALE_INVALID",
});

/**
 * Marked, never refused. A field that cannot be seen clearly is still a
 * field; what the viewer must not do is present a limit of the view as a
 * property of the data.
 */
export const FIELD_BOUNDARY = Object.freeze({
  GLYPHS_OCCLUDED: "FIELD_GLYPHS_OCCLUDED",
  UNDERSAMPLED_REPRESENTATION: "FIELD_UNDERSAMPLED_REPRESENTATION",
  VISUAL_MAGNITUDE_CLIPPED: "FIELD_VISUAL_MAGNITUDE_CLIPPED",
  GLYPH_FORESHORTENED: "FIELD_GLYPH_FORESHORTENED",
});

export const GLYPH_SCALE = Object.freeze({
  LINEAR: "LINEAR",
  LOG: "LOG",
  UNIFORM: "UNIFORM",
});

/** What v1.0 reserves and does not compute. */
export const NOT_IMPLEMENTED = "NOT_IMPLEMENTED_IN_V1";

const refuse = (reason, detail, extra = {}) => Object.freeze({
  kind: "VECTOR_FIELD", status: FIELD_STATUS.FIELD_REFUSED, reason, detail, ...extra,
});

const finiteTriple = (p) => Array.isArray(p) && p.length === 3 && p.every(Number.isFinite);
/** Exact key for a sample location. Exact, so no tolerance decides identity. */
const key = (p) => p.join("\u0000");

// ───────────────────────────────── domains ─────────────────────────────────

/**
 * Ω given by a mathematical condition. `contains` answers membership and
 * `bounds` exists only so a renderer has somewhere to sample — it is not the
 * domain, and a point inside the bounds but outside `contains` is outside Ω.
 */
export function analyticDomain({ contains, bounds, name = null, dimension = 3 } = {}) {
  if (typeof contains !== "function") {
    return refuse(FIELD_REASON.DOMAIN_INVALID, "an analytic domain needs a membership test");
  }
  if (!Array.isArray(bounds) || bounds.length !== 2 || !bounds.every(finiteTriple)) {
    return refuse(FIELD_REASON.DOMAIN_INVALID, "an analytic domain needs finite sampling bounds [lo, hi]");
  }
  if (bounds[0].some((lo, i) => lo >= bounds[1][i])) {
    return refuse(FIELD_REASON.DOMAIN_INVALID, "the sampling bounds are empty or inverted");
  }
  return Object.freeze({
    kind: "DOMAIN", type: DOMAIN_TYPE.ANALYTIC_DOMAIN,
    status: FIELD_STATUS.FIELD_VALID, reason: null,
    name, dimension, contains,
    bounds: Object.freeze([Object.freeze([...bounds[0]]), Object.freeze([...bounds[1]])]),
    points: null,
  });
}

/** Sample locations with regular indexing: P_ijk = origin + (iΔx, jΔy, kΔz). */
export function structuredGrid({ origin = [0, 0, 0], spacing, counts, name = null } = {}) {
  if (!finiteTriple(origin)) return refuse(FIELD_REASON.DOMAIN_INVALID, "the grid origin must be three finite numbers");
  if (!finiteTriple(spacing) || spacing.some((d) => d <= 0)) {
    return refuse(FIELD_REASON.DOMAIN_INVALID, "grid spacing must be three positive finite numbers");
  }
  if (!Array.isArray(counts) || counts.length !== 3 || !counts.every((n) => Number.isInteger(n) && n > 0)) {
    return refuse(FIELD_REASON.DOMAIN_INVALID, "grid counts must be three positive integers");
  }
  const points = [];
  for (let k = 0; k < counts[2]; k += 1) for (let j = 0; j < counts[1]; j += 1) for (let i = 0; i < counts[0]; i += 1) {
    points.push(Object.freeze([origin[0] + i * spacing[0], origin[1] + j * spacing[1], origin[2] + k * spacing[2]]));
  }
  return Object.freeze({
    kind: "DOMAIN", type: DOMAIN_TYPE.STRUCTURED_GRID,
    status: FIELD_STATUS.FIELD_VALID, reason: null,
    name, dimension: 3,
    origin: Object.freeze([...origin]), spacing: Object.freeze([...spacing]), counts: Object.freeze([...counts]),
    points: Object.freeze(points),
    contains: (p) => points.some((q) => key(q) === key(p)),
    bounds: null,
  });
}

/** An arbitrary finite set of sample locations. */
export function unstructuredDomain(points, { name = null } = {}) {
  if (!Array.isArray(points) || points.length === 0) {
    return refuse(FIELD_REASON.DOMAIN_INVALID, "an unstructured domain needs at least one sample location");
  }
  const bad = points.findIndex((p) => !finiteTriple(p));
  if (bad >= 0) return refuse(FIELD_REASON.SAMPLE_POINT_NON_FINITE, `sample location ${bad} is not three finite numbers`);
  const seen = new Set(), dupes = [];
  points.forEach((p, i) => { const k = key(p); if (seen.has(k)) dupes.push(i); seen.add(k); });
  if (dupes.length) {
    return refuse(FIELD_REASON.DUPLICATE_SAMPLE_POINT, `location${dupes.length > 1 ? "s" : ""} ${dupes.join(", ")} repeat${dupes.length > 1 ? "" : "s"} an earlier one, and no multivalue semantics were declared`);
  }
  const frozen = points.map((p) => Object.freeze([...p]));
  return Object.freeze({
    kind: "DOMAIN", type: DOMAIN_TYPE.UNSTRUCTURED_GRID,
    status: FIELD_STATUS.FIELD_VALID, reason: null,
    name, dimension: 3,
    points: Object.freeze(frozen),
    contains: (p) => seen.has(key(p)),
    bounds: null,
  });
}

// ────────────────────────────────── fields ─────────────────────────────────

/** Shared front-door checks: a field needs a domain that was not refused. */
function checkDomain(domain) {
  if (domain == null) return refuse(FIELD_REASON.DOMAIN_MISSING, "a vector field is a mapping from a domain; none was given");
  // Order matters, and this is the second time the lesson has been learned
  // here: a domain that was refused carries its own reason, and answering
  // "that is not a domain" instead sends the caller to the wrong fault. The
  // same masking bug was found in entry 11 with a refused basis.
  if (domain.status === FIELD_STATUS.FIELD_REFUSED) return refuse(domain.reason, `the domain was refused: ${domain.detail}`);
  if (domain.kind !== "DOMAIN") return refuse(FIELD_REASON.DOMAIN_MISSING, "what was given is not a domain");
  return null;
}

/**
 * A field whose values come from a formula. Every P ∈ Ω can be evaluated, so
 * a sampling of any density is available — and none of them is the field.
 */
export function analyticField(domain, evaluator, { basis = STANDARD_BASIS, physicalDimension = null, unit = null, name = null, formula = null } = {}) {
  const bad = checkDomain(domain);
  if (bad) return bad;
  if (domain.type !== DOMAIN_TYPE.ANALYTIC_DOMAIN) {
    return refuse(FIELD_REASON.DOMAIN_INVALID, `an analytic field needs an ANALYTIC_DOMAIN, got ${domain.type}`);
  }
  if (typeof evaluator !== "function") {
    return refuse(FIELD_REASON.DOMAIN_INVALID, "an analytic field needs an evaluator P ↦ F(P)");
  }
  return Object.freeze({
    kind: "VECTOR_FIELD", representation: DOMAIN_TYPE.ANALYTIC_DOMAIN,
    status: FIELD_STATUS.FIELD_VALID, reason: null, detail: null,
    domain, evaluator, basis, physicalDimension, unit, name, formula,
    samples: null,
    interpolation: null,
    provenance: Object.freeze({ SOURCE: "ANALYTIC_FORMULA", DERIVED: false }),
  });
}

/**
 * A field given as samples. The vectors must each be a legal entry-11 vector,
 * they must share one target space, and — the point of entry 12 — the field
 * says nothing at all about the places between them.
 */
export function sampledField(domain, vectors, { physicalDimension = null, unit = null, name = null } = {}) {
  const bad = checkDomain(domain);
  if (bad) return bad;
  if (domain.type === DOMAIN_TYPE.ANALYTIC_DOMAIN) {
    return refuse(FIELD_REASON.DOMAIN_INVALID, "a sampled field needs a STRUCTURED_GRID or UNSTRUCTURED_GRID domain");
  }
  if (!Array.isArray(vectors)) {
    return refuse(FIELD_REASON.SAMPLE_COUNT_MISMATCH, "a sampled field needs a list of vectors");
  }
  if (vectors.length !== domain.points.length) {
    return refuse(FIELD_REASON.SAMPLE_COUNT_MISMATCH, `${domain.points.length} sample locations against ${vectors.length} vectors`);
  }
  const badVector = vectors.findIndex((v) => !v || v.kind !== "VECTOR" || v.status !== VECTOR_STATUS.VECTOR_VALID);
  if (badVector >= 0) {
    const v = vectors[badVector];
    return refuse(FIELD_REASON.SAMPLE_VECTOR_INVALID, `sample ${badVector} is not a valid vector${v?.reason ? ` (${v.reason})` : ""}`);
  }
  const badDim = vectors.findIndex((v) => v.dimension !== domain.dimension);
  if (badDim >= 0) {
    return refuse(FIELD_REASON.DOMAIN_DIMENSION_MISMATCH, `sample ${badDim} has dimension ${vectors[badDim].dimension} against a domain of dimension ${domain.dimension}`);
  }
  // One target space. Frames may differ, but only when a transform to the
  // world frame exists for each — which is what a realised basis provides.
  const frames = new Map();
  for (const v of vectors) frames.set(v.basis.name ?? "(unnamed)", v.basis);
  if (frames.size > 1) {
    const unrealised = [...frames.values()].filter((b) => b.abstract);
    if (unrealised.length) {
      return refuse(FIELD_REASON.FRAME_TRANSFORM_MISSING, `samples are written in ${frames.size} frames and "${unrealised[0].name}" states no transform to the world frame`);
    }
  }
  const abstractOnly = [...frames.values()].every((b) => b.abstract);
  if (frames.size === 1 && abstractOnly) {
    // One abstract frame is legal: the field exists and cannot be drawn.
  }
  const declared = physicalDimension ?? vectors[0].physicalDimension ?? null;
  const clash = vectors.findIndex((v) => (v.physicalDimension ?? null) !== declared);
  if (clash >= 0) {
    return refuse(FIELD_REASON.PHYSICAL_DIMENSION_MISMATCH, `sample ${clash} carries ${vectors[clash].physicalDimension} against the field's ${declared}`);
  }
  const at = new Map();
  domain.points.forEach((p, i) => at.set(key(p), vectors[i]));
  return Object.freeze({
    kind: "VECTOR_FIELD", representation: domain.type,
    status: FIELD_STATUS.FIELD_VALID, reason: null, detail: null,
    domain, evaluator: null, basis: vectors[0].basis,
    physicalDimension: declared, unit: unit ?? vectors[0].unit ?? null, name, formula: null,
    samples: Object.freeze(vectors.map((v, i) => Object.freeze({ point: domain.points[i], vector: v }))),
    at,
    frames: Object.freeze([...frames.keys()]),
    interpolation: null,
    provenance: Object.freeze({ SOURCE: "DISCRETE_SAMPLES", DERIVED: false }),
  });
}

/**
 * The field's identity: what stays the same when the sampling changes. It
 * deliberately excludes every sampling and rendering choice, which is what
 * makes "two densities, one field" checkable rather than asserted.
 */
export function fieldIdentity(field) {
  if (!field || field.status !== FIELD_STATUS.FIELD_VALID) return null;
  return Object.freeze({
    representation: field.representation,
    domain: field.domain.name ?? field.domain.type,
    formula: field.formula,
    physicalDimension: field.physicalDimension,
    unit: field.unit,
    interpolation: field.interpolation ? field.interpolation.method : null,
    source: field.provenance.SOURCE,
  });
}

// ──────────────────────────────── evaluation ───────────────────────────────

/**
 * F(P). Outside Ω it is refused; on a discrete field at a location that is
 * not a sample it is refused **by name** rather than approximated, unless an
 * interpolation was declared — and then the answer says so.
 */
export function evaluate(field, P) {
  if (!field || field.status !== FIELD_STATUS.FIELD_VALID) {
    return refuse(field?.reason ?? FIELD_REASON.DOMAIN_MISSING, "no valid field to evaluate");
  }
  if (!finiteTriple(P)) return refuse(FIELD_REASON.SAMPLE_POINT_NON_FINITE, `the query point is not three finite numbers: ${JSON.stringify(P)}`);

  if (field.representation === DOMAIN_TYPE.ANALYTIC_DOMAIN) {
    if (!field.domain.contains(P)) {
      return refuse(FIELD_REASON.QUERY_OUTSIDE_DOMAIN, `P = (${P.join(", ")}) is outside Ω`);
    }
    const raw = field.evaluator(P);
    const v = Array.isArray(raw)
      ? freeVector(raw, field.basis, { physicalDimension: field.physicalDimension, unit: field.unit })
      : raw;
    if (!v || v.status !== VECTOR_STATUS.VECTOR_VALID) {
      return refuse(FIELD_REASON.ANALYTIC_EVALUATION_NON_FINITE, `the evaluator gave no valid vector at (${P.join(", ")})${v?.reason ? ` (${v.reason})` : ""} — a singularity the domain failed to exclude`);
    }
    return Object.freeze({ status: FIELD_STATUS.FIELD_VALID, vector: v, at: Object.freeze([...P]), source: "ANALYTIC_FORMULA", derived: false });
  }

  const hit = field.at.get(key(P));
  if (hit) {
    return Object.freeze({ status: FIELD_STATUS.FIELD_VALID, vector: hit, at: Object.freeze([...P]), source: "DISCRETE_SAMPLES", derived: false });
  }
  if (!field.interpolation) {
    return refuse(FIELD_REASON.VALUE_UNDEFINED_BETWEEN_SAMPLES, `(${P.join(", ")}) is not a sample location, and no interpolation method was declared — there is no value here, not an approximate one`);
  }
  const raw = field.interpolation.evaluator(P, field);
  const v = Array.isArray(raw) ? freeVector(raw, field.basis, { physicalDimension: field.physicalDimension, unit: field.unit }) : raw;
  if (!v || v.status !== VECTOR_STATUS.VECTOR_VALID) {
    return refuse(FIELD_REASON.INTERPOLATION_INVALID, `the declared interpolation "${field.interpolation.method}" gave no valid vector at (${P.join(", ")})`);
  }
  return Object.freeze({
    status: FIELD_STATUS.FIELD_VALID, vector: v, at: Object.freeze([...P]),
    source: "DISCRETE_SAMPLES", derived: true,
    interpolation: field.interpolation.method,
    provenance: field.provenance,
  });
}

/**
 * Declare an interpolation. The result is a **different object** carrying its
 * own provenance, so an interpolated value can never be read back as a
 * measured one. v1.0 does not prescribe the algorithm; it locks the
 * difference between declared and undeclared.
 */
export function withInterpolation(field, { method, evaluator, note = null } = {}) {
  if (!field || field.status !== FIELD_STATUS.FIELD_VALID) return refuse(FIELD_REASON.DOMAIN_MISSING, "no valid field");
  if (field.representation === DOMAIN_TYPE.ANALYTIC_DOMAIN) {
    return refuse(FIELD_REASON.INTERPOLATION_INVALID, "an analytic field has an evaluator everywhere in Ω; interpolation would add nothing and would hide the source");
  }
  if (typeof method !== "string" || !method.trim()) {
    return refuse(FIELD_REASON.INTERPOLATION_INVALID, "an interpolation must name its method");
  }
  if (typeof evaluator !== "function") {
    return refuse(FIELD_REASON.INTERPOLATION_INVALID, `the interpolation "${method}" has no evaluator`);
  }
  return Object.freeze({
    ...field,
    interpolation: Object.freeze({ method: method.trim(), evaluator, note }),
    provenance: Object.freeze({ SOURCE: "DISCRETE_SAMPLES", INTERPOLATION: method.trim(), DERIVED: true }),
  });
}

// ───────────────────────────────── sampling ────────────────────────────────

/**
 * A sampling of the field: positions and the vectors there. This is a
 * representation, not a field — it carries the field's identity beside it so
 * that two densities can be shown to be the same field rather than asserted
 * to be.
 *
 * For an analytic field the caller states the grid. For a discrete field the
 * samples are the ones that exist; `every` may thin them, and nothing here
 * ever invents a location.
 */
export function sampleField(field, spec = {}) {
  if (!field || field.status !== FIELD_STATUS.FIELD_VALID) {
    return refuse(field?.reason ?? FIELD_REASON.DOMAIN_MISSING, "no valid field to sample");
  }
  const identity = fieldIdentity(field);

  if (field.representation === DOMAIN_TYPE.ANALYTIC_DOMAIN) {
    const counts = spec.counts ?? [5, 5, 5];
    if (!Array.isArray(counts) || counts.length !== 3 || !counts.every((n) => Number.isInteger(n) && n > 0)) {
      return refuse(FIELD_REASON.DOMAIN_INVALID, "a sampling of an analytic field needs three positive integer counts");
    }
    const [lo, hi] = field.domain.bounds;
    const out = [], outside = [];
    for (let k = 0; k < counts[2]; k += 1) for (let j = 0; j < counts[1]; j += 1) for (let i = 0; i < counts[0]; i += 1) {
      const t = [i, j, k].map((n, d) => (counts[d] === 1 ? 0.5 : n / (counts[d] - 1)));
      const P = [0, 1, 2].map((d) => lo[d] + (hi[d] - lo[d]) * t[d]);
      if (!field.domain.contains(P)) { outside.push(P); continue; }
      const r = evaluate(field, P);
      if (r.status !== FIELD_STATUS.FIELD_VALID) { outside.push(P); continue; }
      out.push(Object.freeze({ point: Object.freeze(P), vector: r.vector }));
    }
    return Object.freeze({
      kind: "FIELD_SAMPLING", status: FIELD_STATUS.FIELD_VALID,
      fieldIdentity: identity,
      samplingRepresentation: Object.freeze({ mode: "ANALYTIC_GRID", counts: Object.freeze([...counts]), taken: out.length, skippedOutsideDomain: outside.length }),
      samples: Object.freeze(out),
      invented: 0,                   // nothing here was made up
    });
  }

  const every = spec.every ?? 1;
  if (!Number.isInteger(every) || every < 1) {
    return refuse(FIELD_REASON.DOMAIN_INVALID, "`every` must be a positive integer: a sampling of samples can only thin them");
  }
  const out = field.samples.filter((_, i) => i % every === 0);
  return Object.freeze({
    kind: "FIELD_SAMPLING", status: FIELD_STATUS.FIELD_VALID,
    fieldIdentity: identity,
    samplingRepresentation: Object.freeze({ mode: "EXISTING_SAMPLES", every, taken: out.length, of: field.samples.length }),
    samples: Object.freeze(out),
    invented: 0,
  });
}

// ─────────────────────────── glyphs: visual only ───────────────────────────

/**
 * How long to draw each arrow, and what the viewer must be told about it.
 * `geometryMagnitude` and `glyphLength` stay two separate numbers, as entry
 * 11 established, and the declaration is produced here so a page cannot show
 * a scaling without saying which one it used.
 */
export function glyphPlan(sampling, { mode = GLYPH_SCALE.LINEAR, scale = 1, reference = null, fixedLength = 0.5 } = {}) {
  if (!sampling || sampling.kind !== "FIELD_SAMPLING" || sampling.status !== FIELD_STATUS.FIELD_VALID) {
    return refuse(FIELD_REASON.GLYPH_SCALE_INVALID, "a glyph plan needs a valid sampling");
  }
  if (!Number.isFinite(scale) || scale <= 0) {
    return refuse(FIELD_REASON.GLYPH_SCALE_INVALID, `the scale factor must be positive and finite, got ${scale}`);
  }
  const magnitudes = sampling.samples.map((s) => norm(s.vector).value ?? 0);

  // The declaration is contract text a person reads, so the numbers in it are
  // written the way a person writes them. This rounds the *printed* value
  // only: every length below is computed from the parameter as given.
  const say = (n) => String(Number(n.toPrecision(6)));

  let lengthOf, declaration;
  switch (mode) {
    case GLYPH_SCALE.LINEAR:
      lengthOf = (m) => scale * m;
      declaration = `GLYPH SCALE: LINEAR · s = ${say(scale)} — arrow length is proportional to field magnitude before projection`;
      break;
    case GLYPH_SCALE.LOG: {
      // The argument of a logarithm must be dimensionless, so a reference
      // magnitude is required rather than optional: log(1 + ‖F‖) would be
      // dimensionally meaningless the moment F carries a unit.
      const ref = reference;
      if (!Number.isFinite(ref) || ref <= 0) {
        return refuse(FIELD_REASON.GLYPH_SCALE_INVALID, "a log scale needs a positive finite reference magnitude: log(1 + ‖F‖) is dimensionally invalid without one");
      }
      lengthOf = (m) => scale * Math.log(1 + m / ref);
      declaration = `GLYPH SCALE: LOG · s = ${say(scale)}, F_ref = ${say(ref)} — LENGTH IS NOT PROPORTIONAL TO FIELD MAGNITUDE; read magnitude from the colour legend`;
      break;
    }
    case GLYPH_SCALE.UNIFORM:
      if (!Number.isFinite(fixedLength) || fixedLength <= 0) {
        return refuse(FIELD_REASON.GLYPH_SCALE_INVALID, `a uniform scale needs a positive finite length, got ${fixedLength}`);
      }
      lengthOf = () => fixedLength;
      declaration = `GLYPH SCALE: UNIFORM · L₀ = ${say(fixedLength)} — LENGTH ENCODES DIRECTION ONLY; magnitude must be shown by colour with a legend`;
      break;
    default:
      return refuse(FIELD_REASON.GLYPH_SCALE_INVALID, `unknown glyph scale ${mode}`);
  }

  const glyphs = sampling.samples.map((s, i) => {
    const m = magnitudes[i];
    const zero = isZero(s.vector);
    return Object.freeze({
      point: s.point,
      geometryMagnitude: m,                          // the field's
      // A zero vector is never given a fixed-length arrow in some invented
      // direction: it is drawn as a zero marker, which is what it is.
      glyphLength: zero ? 0 : lengthOf(m),           // what is drawn
      zero,
      marker: zero ? "ZERO_MARKER" : "ARROW",
    });
  });

  return Object.freeze({
    kind: "GLYPH_PLAN", status: FIELD_STATUS.FIELD_VALID,
    mode, scale, reference, fixedLength,
    declaration,
    visualOnly: true,
    proportionalToMagnitude: mode === GLYPH_SCALE.LINEAR,
    magnitudeShownBy: mode === GLYPH_SCALE.LINEAR ? "LENGTH_AND_COLOUR" : "COLOUR_ONLY",
    glyphs: Object.freeze(glyphs),
    fieldIdentity: sampling.fieldIdentity,           // untouched by any of this
  });
}

/**
 * Colour is a renderer concern too. Clipping the display range is reported as
 * `FIELD_VISUAL_MAGNITUDE_CLIPPED` so that the viewer is never left thinking
 * the clipped values are absent from the data.
 */
export function colourPlan(sampling, { min = null, max = null } = {}) {
  if (!sampling || sampling.kind !== "FIELD_SAMPLING") return refuse(FIELD_REASON.GLYPH_SCALE_INVALID, "a colour plan needs a valid sampling");
  const magnitudes = sampling.samples.map((s) => norm(s.vector).value ?? 0);
  const lo = min ?? Math.min(...magnitudes, 0);
  const hi = max ?? Math.max(...magnitudes, 0);
  const clipped = magnitudes.filter((m) => m < lo || m > hi).length;
  return Object.freeze({
    kind: "COLOUR_PLAN", status: FIELD_STATUS.FIELD_VALID,
    range: Object.freeze([lo, hi]),
    dataRange: Object.freeze([Math.min(...magnitudes, 0), Math.max(...magnitudes, 0)]),
    clipped,
    boundary: clipped ? FIELD_BOUNDARY.VISUAL_MAGNITUDE_CLIPPED : null,
    note: clipped ? `${clipped} sample(s) fall outside the displayed range and are shown at its ends — they are in the data` : null,
    visualOnly: true,
  });
}

// ─────────────────── reserved operations: named, not computed ──────────────

/**
 * Divergence, curl and flux. v1.0 computes none of them. The names and the
 * provenance boundary exist now so that later work cannot quietly let a
 * discrete estimate stand in for ∇·F: whichever is eventually implemented,
 * an analytic derivative and a discrete estimate are separate quantities with
 * separate names, and the estimate carries its method, stencil, spacing,
 * boundary treatment and source sampling.
 */
export function divergence(field) {
  return Object.freeze({
    quantity: field?.representation === DOMAIN_TYPE.ANALYTIC_DOMAIN ? "ANALYTIC_DIVERGENCE" : "DISCRETE_DIVERGENCE_ESTIMATE",
    value: null, status: NOT_IMPLEMENTED,
    note: "reserved name only. A discrete estimate is not ∇·F without separate convergence evidence, and v1.0 makes no claim either way.",
  });
}

export function curl(field) {
  return Object.freeze({
    quantity: field?.representation === DOMAIN_TYPE.ANALYTIC_DOMAIN ? "ANALYTIC_CURL" : "DISCRETE_CURL_ESTIMATE",
    value: null, status: NOT_IMPLEMENTED,
    note: "reserved name only, on the same footing as divergence.",
  });
}

export function flux() {
  return Object.freeze({
    quantity: "FIELD_FLUX_THROUGH_SURFACE",
    value: null, status: NOT_IMPLEMENTED,
    note: "flux needs a second geometric object — a surface with an orientation — so it is not a property of the field at all.",
  });
}

/**
 * What sampling resolution may and may not be said to imply. Structure that
 * falls between samples cannot be reported as missing unless there is an
 * independent reference to compare against: for an analytic field a finer
 * sampling is such a reference; for data that is only samples, nothing is
 * known between them.
 */
export function samplingDiagnosis(field, sampling, { reference = null } = {}) {
  if (!field || field.status !== FIELD_STATUS.FIELD_VALID) return null;
  const resolution = sampling?.samplingRepresentation ?? null;
  if (field.representation !== DOMAIN_TYPE.ANALYTIC_DOMAIN || !reference) {
    return Object.freeze({
      SAMPLING_RESOLUTION: resolution,
      STRUCTURE_MISSING: null,
      boundary: null,
      note: "nothing is known between samples without an independent reference, so no structure is reported missing",
    });
  }
  // With a finer independent sampling, disagreement at shared points, or a
  // large change in the field between them, is evidence the coarse sampling
  // is not resolving it. Dimensionless: relative to the field's own scale.
  const coarse = new Map(sampling.samples.map((s) => [key(s.point), norm(s.vector).value ?? 0]));
  const fine = reference.samples.map((s) => norm(s.vector).value ?? 0);
  const span = Math.max(...fine, 0) - Math.min(...fine, 0);
  const seen = [...coarse.values()];
  const coarseSpan = Math.max(...seen, 0) - Math.min(...seen, 0);
  const missed = span > 0 ? 1 - coarseSpan / span : 0;
  return Object.freeze({
    SAMPLING_RESOLUTION: resolution,
    STRUCTURE_MISSING: missed > 0.25,
    missedFraction: missed,
    boundary: missed > 0.25 ? FIELD_BOUNDARY.UNDERSAMPLED_REPRESENTATION : null,
    reference: reference.samplingRepresentation,
    note: "judged only against the independent finer sampling given, never from the coarse sampling alone",
  });
}

/** What 12 refuses to say about a field no matter how it was drawn. */
export const NEVER_INFERRED = Object.freeze([
  "what the field represents — wind, flow, force or anything else",
  "a value at a location that was never sampled and has no declared interpolation",
  "that structure is missing, without an independent reference",
  "a divergence or curl, which v1.0 does not compute",
  "a magnitude read back from the drawn arrow",
]);
