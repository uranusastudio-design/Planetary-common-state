/**
 * pcs-primitive-streamline.js — an integral curve, and the three things it is.
 *
 *   dγ/ds = λ(s) F(γ(s)),  λ(s) > 0
 *
 * Entry 13 of the 3D primitive dictionary. Spec and scope in
 * primitive-streamline-design-notes.md, GPT's canonical text; the schematic
 * beside it is a reference only, and nothing here is read off it.
 *
 * The geometry only asks that the tangent be *parallel* to the field. The
 * stronger dr/ds = F(r(s)) is one particular parameterisation of the same
 * geometric curve, so the two are kept apart. And 13 does not touch time: a
 * streamline is not where something goes as time passes, which is 15.
 *
 * Three identity layers, never merged:
 *
 *   Γ(F, P₀)    the mathematical streamline — field, seed, direction
 *   Γ_h         a numerical approximation — integrator, step, tolerance
 *   render      line width, tube radius, colour
 *
 * The middle layer is why Euler and RK4 are two representations of one
 * streamline rather than two streamlines. Merging them would have PCS believe
 * a second curve had appeared in the world because someone changed solver.
 *
 * The hard gate inherited from entry 12: an integrator needs F(rₙ), and rₙ
 * will not land on a sample. So a discrete field with no declared
 * interpolation cannot be integrated at all — and this module never picks an
 * interpolation for itself.
 *
 * Termination is provenance, not rejection. Leaving the domain, reaching a
 * zero of the field, hitting a step or arc-length cap: each is a fact about
 * where the curve ended, not a failure. A self-crossing polyline is a
 * diagnostic — for a regular field it is evidence of a coarse step or an
 * artefact, so it is never wired to a stop.
 */

import {
  FIELD_STATUS, FIELD_REASON, DOMAIN_TYPE, evaluate as evaluateField,
} from "./pcs-primitive-vector-field.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { VECTOR_STATUS, norm } from "./pcs-primitive-vector.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { polyline } from "./pcs-primitive-curve.js?v=closure-walks-offgraph-v45-ff5c8e6c";

export const STREAMLINE_SPEC = Object.freeze({
  id: "3D.PRIMITIVE.STREAMLINE_TUBE",
  version: "1.0",
  dimension: 3,
  dimensions: Object.freeze({ intrinsic: 1, ambient: 3, note: "a curve in ℝ³ derived from a field; entry 07's geometry plus where it came from" }),
  definition: "dγ/ds = λ(s) F(γ(s)), λ(s) > 0 — the tangent is parallel to the field",
  identity_layers: Object.freeze(["MATHEMATICAL_STREAMLINE", "NUMERICAL_REPRESENTATION", "RENDER_REPRESENTATION"]),
  integrators: Object.freeze(["EULER", "RK4"]),
  invariant: "changing integrator, step, tube radius or camera must not change the mathematical identity",
  not_implemented: Object.freeze(["PHYSICAL_STREAMTUBE"]),
  represents: null,
  is_not: Object.freeze(["Trajectory", "Path", "Flow", "Wind", "Streamtube", "Phenomenon"]),
});

export const STREAMLINE_STATUS = Object.freeze({
  STREAMLINE_VALID: "STREAMLINE_VALID",
  STREAMLINE_REFUSED: "STREAMLINE_REFUSED",
});

/** The eighteen refusal names, fixed with GPT before any code was written. */
export const STREAMLINE_REASON = Object.freeze({
  SOURCE_FIELD_MISSING: "STREAMLINE_SOURCE_FIELD_MISSING",
  SOURCE_FIELD_INVALID: "STREAMLINE_SOURCE_FIELD_INVALID",
  SEED_INVALID: "STREAMLINE_SEED_INVALID",
  SEED_OUTSIDE_DOMAIN: "STREAMLINE_SEED_OUTSIDE_DOMAIN",
  FIELD_INTERPOLATION_REQUIRED: "STREAMLINE_FIELD_INTERPOLATION_REQUIRED",
  FIELD_EVALUATION_UNAVAILABLE: "STREAMLINE_FIELD_EVALUATION_UNAVAILABLE",
  FRAME_TRANSFORM_UNAVAILABLE: "STREAMLINE_FRAME_TRANSFORM_UNAVAILABLE",
  INTEGRATOR_UNSUPPORTED: "STREAMLINE_INTEGRATOR_UNSUPPORTED",
  STEP_INVALID: "STREAMLINE_STEP_INVALID",
  TOLERANCE_INVALID: "STREAMLINE_TOLERANCE_INVALID",
  DIRECTION_INVALID: "STREAMLINE_DIRECTION_INVALID",
  PARAMETERIZATION_INVALID: "STREAMLINE_PARAMETERIZATION_INVALID",
  NON_FINITE_STATE: "STREAMLINE_NON_FINITE_STATE",
  ERROR_TOLERANCE_NOT_MET: "STREAMLINE_ERROR_TOLERANCE_NOT_MET",
  PROVENANCE_INCOMPLETE: "STREAMLINE_PROVENANCE_INCOMPLETE",
  TUBE_ENCODING_INVALID: "STREAMLINE_TUBE_ENCODING_INVALID",
  RENDER_FRAME_UNAVAILABLE: "STREAMLINE_RENDER_FRAME_UNAVAILABLE",
  NUMERICAL_REPRESENTATION_INVALID: "STREAMLINE_NUMERICAL_REPRESENTATION_INVALID",
});

/**
 * Where the curve ended. **Not rejection codes** — a streamline that stopped
 * because it left the domain is a complete, valid streamline that says so.
 */
export const TERMINATION = Object.freeze({
  DOMAIN_EXIT: "DOMAIN_EXIT",
  ZERO_FIELD_EQUILIBRIUM: "ZERO_FIELD_EQUILIBRIUM",
  MAX_ARC_LENGTH_REACHED: "MAX_ARC_LENGTH_REACHED",
  MAX_STEPS_REACHED: "MAX_STEPS_REACHED",
  CLOSED_ORBIT_DETECTED: "CLOSED_ORBIT_DETECTED",
});

/** Numerical failure, which is not a geometric termination. */
export const NUMERICAL_FAILURE = Object.freeze({
  STEP_UNDERFLOW: "STEP_UNDERFLOW",
  NON_FINITE_EVALUATION: "NON_FINITE_EVALUATION",
  ERROR_TOLERANCE_NOT_MET: "ERROR_TOLERANCE_NOT_MET",
});

/** Observed, reported, and never wired to a stop. */
export const DIAGNOSTIC = Object.freeze({
  NUMERICAL_SELF_INTERSECTION_DETECTED: "NUMERICAL_SELF_INTERSECTION_DETECTED",
});

export const DIRECTION = Object.freeze({
  FORWARD: "FORWARD",
  BACKWARD: "BACKWARD",
  BIDIRECTIONAL: "BIDIRECTIONAL",
});

export const INTEGRATOR = Object.freeze({ EULER: "EULER", RK4: "RK4" });

export const FIELD_VALUE_SOURCE = Object.freeze({
  ANALYTIC: "ANALYTIC",
  INTERPOLATED_DISCRETE: "INTERPOLATED_DISCRETE",
});

export const NOT_IMPLEMENTED = "NOT_IMPLEMENTED_IN_V1";

const add3 = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul3 = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const len3 = (a) => Math.hypot(a[0], a[1], a[2]);
const finiteTriple = (p) => Array.isArray(p) && p.length === 3 && p.every(Number.isFinite);

const refuse = (reason, detail, extra = {}) => Object.freeze({
  kind: "STREAMLINE", status: STREAMLINE_STATUS.STREAMLINE_REFUSED, reason, detail, ...extra,
});

/**
 * How near zero the field must be for the curve to have reached an
 * equilibrium. Dimensionless: measured against the field's own scale at the
 * seed, so a field scaled by 1e-6 or 1e7 classifies the same way.
 */
export const EQUILIBRIUM_RATIO = 1e-9;

/**
 * Does this field offer a value at an arbitrary point of its domain?
 *
 * Analytic: yes, by its evaluator. Discrete: only with a declared
 * interpolation — and the method comes from the field, never from here.
 */
export function fieldValueSource(field) {
  if (field.representation === DOMAIN_TYPE.ANALYTIC_DOMAIN) {
    return Object.freeze({ available: true, source: FIELD_VALUE_SOURCE.ANALYTIC, interpolation: null });
  }
  if (field.interpolation) {
    return Object.freeze({
      available: true, source: FIELD_VALUE_SOURCE.INTERPOLATED_DISCRETE,
      interpolation: field.interpolation.method,
    });
  }
  return Object.freeze({ available: false, source: null, interpolation: null });
}

/** F at a point, as a world vector, or null with the field's own reason. */
function sample(field, P) {
  const r = evaluateField(field, P);
  if (r.status !== FIELD_STATUS.FIELD_VALID) return { vector: null, reason: r.reason };
  if (r.vector.world == null) return { vector: null, reason: STREAMLINE_REASON.FRAME_TRANSFORM_UNAVAILABLE };
  return { vector: r.vector.world, reason: null, derived: r.derived === true };
}

const STEPPERS = {
  /** rₙ₊₁ = rₙ + h F(rₙ). One evaluation, first order. */
  EULER(field, P, h) {
    const k1 = sample(field, P);
    if (!k1.vector) return { next: null, reason: k1.reason };
    return { next: add3(P, mul3(k1.vector, h)), reason: null, derived: k1.derived };
  },
  /** Classical four-stage Runge–Kutta. Four evaluations, fourth order. */
  RK4(field, P, h) {
    const k1 = sample(field, P);
    if (!k1.vector) return { next: null, reason: k1.reason };
    const k2 = sample(field, add3(P, mul3(k1.vector, h / 2)));
    if (!k2.vector) return { next: null, reason: k2.reason };
    const k3 = sample(field, add3(P, mul3(k2.vector, h / 2)));
    if (!k3.vector) return { next: null, reason: k3.reason };
    const k4 = sample(field, add3(P, mul3(k3.vector, h)));
    if (!k4.vector) return { next: null, reason: k4.reason };
    const sum = add3(add3(k1.vector, mul3(k2.vector, 2)), add3(mul3(k3.vector, 2), k4.vector));
    return { next: add3(P, mul3(sum, h / 6)), reason: null, derived: k1.derived };
  },
};

/** Integrate one direction. Internal: `integrate` assembles the two halves. */
function march(field, seed, { integrator, step, direction, maxSteps, maxArcLength, equilibrium }) {
  const h = direction === DIRECTION.BACKWARD ? -step : step;
  const points = [Object.freeze([...seed])];
  let P = seed, arcLength = 0, termination = null, failure = null, derived = false;

  for (let n = 0; n < maxSteps; n += 1) {
    const here = sample(field, P);
    if (!here.vector) {
      // Losing the field partway is a numerical/domain event, not a bad
      // streamline: what has been integrated so far stands.
      failure = here.reason === FIELD_REASON.QUERY_OUTSIDE_DOMAIN ? null : NUMERICAL_FAILURE.NON_FINITE_EVALUATION;
      termination = here.reason === FIELD_REASON.QUERY_OUTSIDE_DOMAIN ? TERMINATION.DOMAIN_EXIT : null;
      if (!termination && !failure) failure = NUMERICAL_FAILURE.NON_FINITE_EVALUATION;
      break;
    }
    if (here.derived) derived = true;
    // A zero of the field: the integral curve is constant from here on. This
    // is where the curve ends, not a failure of the integration.
    if (len3(here.vector) <= equilibrium) { termination = TERMINATION.ZERO_FIELD_EQUILIBRIUM; break; }

    const stepped = STEPPERS[integrator](field, P, h);
    if (!stepped.next) {
      termination = stepped.reason === FIELD_REASON.QUERY_OUTSIDE_DOMAIN ? TERMINATION.DOMAIN_EXIT : null;
      if (!termination) failure = NUMERICAL_FAILURE.NON_FINITE_EVALUATION;
      break;
    }
    if (!finiteTriple(stepped.next)) { failure = NUMERICAL_FAILURE.NON_FINITE_EVALUATION; break; }
    if (stepped.derived) derived = true;

    const advance = len3(sub3(stepped.next, P));
    if (arcLength + advance > maxArcLength) { termination = TERMINATION.MAX_ARC_LENGTH_REACHED; break; }

    arcLength += advance;
    P = stepped.next;
    points.push(Object.freeze([...P]));
  }
  if (!termination && !failure) termination = TERMINATION.MAX_STEPS_REACHED;
  return { points, arcLength, termination, failure, derived };
}

/**
 * Integrate a streamline of `field` from `seed`.
 *
 * The result carries its three identities separately: `mathematical` (field,
 * seed, direction), `numerical` (integrator, step, tolerance, interpolation)
 * and nothing about rendering at all, which belongs to the renderer.
 */
export function streamline(field, seed, {
  integrator = INTEGRATOR.RK4,
  step = 0.05,
  direction = DIRECTION.FORWARD,
  maxSteps = 2000,
  maxArcLength = 1e3,
  tolerance = null,
  parameterization = "ARC_LENGTH_PROPORTIONAL",
} = {}) {
  if (field == null) return refuse(STREAMLINE_REASON.SOURCE_FIELD_MISSING, "a streamline is an integral curve of a field; none was given");
  if (field.kind !== "VECTOR_FIELD") return refuse(STREAMLINE_REASON.SOURCE_FIELD_MISSING, "what was given is not a vector field");
  if (field.status !== FIELD_STATUS.FIELD_VALID) {
    return refuse(STREAMLINE_REASON.SOURCE_FIELD_INVALID, `the source field was refused: ${field.reason} — ${field.detail ?? ""}`);
  }
  if (!finiteTriple(seed)) return refuse(STREAMLINE_REASON.SEED_INVALID, `the seed must be three finite numbers, got ${JSON.stringify(seed)}`);
  if (!Object.hasOwn(STEPPERS, integrator)) {
    return refuse(STREAMLINE_REASON.INTEGRATOR_UNSUPPORTED, `unknown integrator ${integrator}; v1.0 has ${Object.keys(STEPPERS).join(" and ")}`);
  }
  if (!Number.isFinite(step) || step <= 0) {
    return refuse(STREAMLINE_REASON.STEP_INVALID, `the step must be positive and finite, got ${step}`);
  }
  if (tolerance != null && (!Number.isFinite(tolerance) || tolerance <= 0)) {
    return refuse(STREAMLINE_REASON.TOLERANCE_INVALID, `a tolerance must be positive and finite, got ${tolerance}`);
  }
  if (!Object.hasOwn(DIRECTION, direction)) {
    return refuse(STREAMLINE_REASON.DIRECTION_INVALID, `direction must be ${Object.keys(DIRECTION).join(", ")}, got ${direction}`);
  }
  if (typeof parameterization !== "string" || !parameterization.trim()) {
    return refuse(STREAMLINE_REASON.PARAMETERIZATION_INVALID, "the parameterisation must be named");
  }
  if (!Number.isInteger(maxSteps) || maxSteps < 1) {
    return refuse(STREAMLINE_REASON.STEP_INVALID, `maxSteps must be a positive integer, got ${maxSteps}`);
  }
  if (!Number.isFinite(maxArcLength) || maxArcLength <= 0) {
    return refuse(STREAMLINE_REASON.STEP_INVALID, `maxArcLength must be positive and finite, got ${maxArcLength}`);
  }

  // The seed must be in Ω before anything is integrated.
  const atSeed = evaluateField(field, seed);
  if (atSeed.status !== FIELD_STATUS.FIELD_VALID) {
    if (atSeed.reason === FIELD_REASON.QUERY_OUTSIDE_DOMAIN) {
      return refuse(STREAMLINE_REASON.SEED_OUTSIDE_DOMAIN, `the seed (${seed.join(", ")}) is not in Ω`);
    }
    if (atSeed.reason === FIELD_REASON.VALUE_UNDEFINED_BETWEEN_SAMPLES) {
      return refuse(STREAMLINE_REASON.FIELD_INTERPOLATION_REQUIRED,
        "a discrete field has values only at its samples; integration needs values between them, and no interpolation method was declared");
    }
    return refuse(STREAMLINE_REASON.FIELD_EVALUATION_UNAVAILABLE, `no field value at the seed: ${atSeed.reason}`);
  }
  if (atSeed.vector.world == null) {
    return refuse(STREAMLINE_REASON.FRAME_TRANSFORM_UNAVAILABLE,
      `the field's values are in frame "${atSeed.vector.basis.name}", which states no transform to the integration frame`);
  }

  // The hard gate: a discrete field with no declared interpolation cannot be
  // integrated at all, and this module does not choose a method for it.
  const values = fieldValueSource(field);
  if (!values.available) {
    return refuse(STREAMLINE_REASON.FIELD_INTERPOLATION_REQUIRED,
      "a discrete field has values only at its samples; integration needs values between them, and no interpolation method was declared");
  }

  // Dimensionless: what counts as zero is judged against the field's own
  // magnitude at the seed, so the classification survives any rescaling.
  const seedMagnitude = len3(atSeed.vector.world);
  const equilibrium = Math.max(seedMagnitude, 1) * EQUILIBRIUM_RATIO;

  const opts = { integrator, step, maxSteps, maxArcLength, equilibrium };
  let points, arcLength, termination, failure, derived, backward = null;

  if (direction === DIRECTION.BIDIRECTIONAL) {
    const f = march(field, seed, { ...opts, direction: DIRECTION.FORWARD });
    const b = march(field, seed, { ...opts, direction: DIRECTION.BACKWARD });
    // One curve through the seed: the backward half is reversed and its copy
    // of the seed dropped, so the seed appears once and no zero-length
    // segment is left where the halves meet.
    points = [...b.points.slice(1).reverse(), ...f.points];
    arcLength = f.arcLength + b.arcLength;
    termination = Object.freeze({ forward: f.termination, backward: b.termination });
    failure = f.failure || b.failure ? Object.freeze({ forward: f.failure, backward: b.failure }) : null;
    derived = f.derived || b.derived;
    backward = b.points.length - 1;
  } else {
    const m = march(field, seed, { ...opts, direction });
    ({ points, arcLength, termination, failure, derived } = m);
  }

  // The geometry is entry 07's, and must pass entry 07's contract.
  let curve = null;
  if (points.length >= 2) {
    try {
      curve = polyline(points);
    } catch (error) {
      return refuse(STREAMLINE_REASON.NUMERICAL_REPRESENTATION_INVALID, `the integrated polyline breaks entry 07's contract: ${error.message}`);
    }
  }

  const mathematical = Object.freeze({
    sourceFieldId: field.name ?? field.formula ?? field.representation,
    seedPoint: Object.freeze([...seed]),
    integrationDirection: direction,
    fieldValueSource: values.source,
  });
  const numerical = Object.freeze({
    integrator, stepPolicy: "FIXED", stepSize: step, tolerance,
    interpolationProvenance: values.interpolation,
    terminationPolicy: Object.freeze({ maxSteps, maxArcLength, equilibrium }),
    parameterization,
    numericalRepresentationId: `${integrator}/h=${step}/${direction}`,
  });

  return Object.freeze({
    kind: "STREAMLINE",
    status: STREAMLINE_STATUS.STREAMLINE_VALID, reason: null, detail: null,
    // Three layers, side by side and never merged.
    mathematical, numerical,
    curve,
    points: Object.freeze(points),
    seedIndex: backward ?? 0,
    arcLength,
    termination, failure,
    // A single-point streamline is legal: at an equilibrium the integral
    // curve is constant, and entry 07 needs two points for a polyline.
    constant: points.length === 1,
    derivedFromInterpolation: derived === true,
    label: derived ? "STREAMLINE_FROM_INTERPOLATED_FIELD" : "STREAMLINE",
  });
}

/**
 * Do two streamlines claim to be the same mathematical curve? True for Euler
 * and RK4 from one seed of one field; false when the field, the seed or the
 * direction differs. This is the check that keeps a change of solver from
 * looking like a new curve in the world.
 */
export function sameMathematicalStreamline(a, b) {
  if (!a || !b || a.status !== STREAMLINE_STATUS.STREAMLINE_VALID || b.status !== STREAMLINE_STATUS.STREAMLINE_VALID) return false;
  const m = a.mathematical, n = b.mathematical;
  return m.sourceFieldId === n.sourceFieldId
    && m.integrationDirection === n.integrationDirection
    && m.fieldValueSource === n.fieldValueSource
    && m.seedPoint.every((c, i) => c === n.seedPoint[i]);
}

/** And are they the same numerical representation? Usually not. */
export function sameNumericalRepresentation(a, b) {
  if (!sameMathematicalStreamline(a, b)) return false;
  return a.numerical.numericalRepresentationId === b.numerical.numericalRepresentationId;
}

/**
 * How far the polyline strays from a known analytic solution. The reference
 * is supplied by the caller — an exact γ(s), never another solver run — which
 * is what makes a convergence test evidence rather than two wrongs agreeing.
 */
export function deviationFrom(line, exact) {
  if (!line || line.status !== STREAMLINE_STATUS.STREAMLINE_VALID) return null;
  let worst = 0;
  for (const p of line.points) worst = Math.max(worst, exact(p));
  return worst;
}

/**
 * Does the polyline cross itself? Reported, never acted on: for a regular
 * field the true integral curve cannot, so a crossing is evidence about the
 * step size, the interpolation or the neighbourhood — a diagnostic.
 */
export function selfIntersectionDiagnostic(line, { tolerance = 1e-9 } = {}) {
  if (!line || line.status !== STREAMLINE_STATUS.STREAMLINE_VALID || line.points.length < 4) {
    return Object.freeze({ detected: false, diagnostic: null, crossings: 0 });
  }
  // A bidirectional streamline on a closed orbit retraces the same curve, so
  // its two halves lie on top of each other by construction. That is what
  // BIDIRECTIONAL means on a closed orbit, not evidence about the step size,
  // and calling it a numerical artefact would be a false label — so the two
  // halves are examined separately and the overlap between them is not
  // counted as the curve crossing itself.
  const scale = line.curve ? line.curve.scale : 1;
  const eps = tolerance * Math.max(scale, 1);

  if (line.mathematical.integrationDirection === "BIDIRECTIONAL" && line.seedIndex > 0) {
    const backward = countCrossings(line.points.slice(0, line.seedIndex + 1), eps);
    const forward = countCrossings(line.points.slice(line.seedIndex), eps);
    const crossings = backward + forward;
    return Object.freeze({
      detected: crossings > 0,
      diagnostic: crossings > 0 ? DIAGNOSTIC.NUMERICAL_SELF_INTERSECTION_DETECTED : null,
      crossings,
      halves: Object.freeze({ backward, forward }),
      note: crossings > 0
        ? "each half is examined on its own: a true integral curve of a regular field does not cross itself, so this is evidence about the step, the interpolation or the neighbourhood, and is not a termination"
        : "each half was examined on its own; the two halves retrace the same curve, which is what BIDIRECTIONAL means and not a self-intersection",
    });
  }

  const crossings = countCrossings(line.points, eps);
  return Object.freeze({
    detected: crossings > 0,
    diagnostic: crossings > 0 ? DIAGNOSTIC.NUMERICAL_SELF_INTERSECTION_DETECTED : null,
    crossings,
    note: crossings > 0
      ? "a true integral curve of a regular field does not cross itself; this is evidence about the step, the interpolation or the neighbourhood, and is not a termination"
      : null,
  });
}

/** Non-adjacent segments of one polyline that come within eps of each other. */
function countCrossings(pts, eps) {
  let crossings = 0;
  for (let i = 0; i + 1 < pts.length; i += 1) {
    for (let j = i + 2; j + 1 < pts.length; j += 1) {
      if (i === 0 && j + 1 === pts.length - 1) continue;      // a closed loop is not a crossing
      if (segmentsMeet(pts[i], pts[i + 1], pts[j], pts[j + 1], eps)) crossings += 1;
    }
  }
  return crossings;
}

/** Closest approach between two segments, against a scaled tolerance. */
function segmentsMeet(a0, a1, b0, b1, eps) {
  const u = sub3(a1, a0), v = sub3(b1, b0), w = sub3(a0, b0);
  const a = u[0] * u[0] + u[1] * u[1] + u[2] * u[2];
  const b = u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
  const c = v[0] * v[0] + v[1] * v[1] + v[2] * v[2];
  const d = u[0] * w[0] + u[1] * w[1] + u[2] * w[2];
  const e = v[0] * w[0] + v[1] * w[1] + v[2] * w[2];
  const D = a * c - b * b;
  let s = 0, t = 0;
  if (D < 1e-300) { s = 0; t = c > 0 ? e / c : 0; } else { s = (b * e - c * d) / D; t = (a * e - b * d) / D; }
  s = Math.min(1, Math.max(0, s)); t = Math.min(1, Math.max(0, t));
  const p = add3(a0, mul3(u, s)), q = add3(b0, mul3(v, t));
  return len3(sub3(p, q)) <= eps;
}

/** A physical streamtube. v1.0 reserves the name and computes nothing. */
export function physicalStreamtube() {
  return Object.freeze({
    quantity: "PHYSICAL_STREAMTUBE", value: null, status: NOT_IMPLEMENTED,
    note: "a streamtube is the region swept by a bundle of neighbouring streamlines — a different object from one streamline drawn thick. Implementing it would pull in surfaces, flux and topology, so v1.0 reserves the name only.",
  });
}

/** What 13 refuses to say about a streamline no matter how it was drawn. */
export const NEVER_INFERRED = Object.freeze([
  "what the streamline represents — flow, wind, a path or anything else",
  "where anything is at a given time; that is entry 15",
  "a field value between samples with no declared interpolation",
  "that a numerical polyline is the exact integral curve",
  "a streamtube from a single thickened streamline",
]);
