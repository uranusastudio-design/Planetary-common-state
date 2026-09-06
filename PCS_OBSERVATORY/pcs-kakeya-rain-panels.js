/**
 * pcs-kakeya-rain-panels.js — the three views that are about the sketches
 * rather than made of geometry, plus the residual display.
 *
 * View 12 compares a Kakeya sketch with a rain sketch. View 14 measures
 * directional occupancy. View 15 lists where every object came from and what
 * that source is allowed to license. None of them introduces a new claim: each
 * one reports what the already-built objects say about themselves.
 */
import { PRIMITIVE, COMPOSITE } from "./pcs-geometry-primitives.js";
import { MAPPING_CLASS, MEASUREMENT, NOT_KNOWN, PROVENANCE, canClaim, measurementStatus } from "./pcs-source-classification.js";
import { KAKEYA_RAIN_MAPPINGS, SOURCE_A, SOURCE_B } from "./pcs-kakeya-rain-mapping.js";
import { PHENOMENON_LIBRARY } from "./pcs-phenomenon-geometry-library.js";

const TAU = Math.PI * 2;

// ── direction measurement ───────────────────────────────────────────────────

const angleOf = (from, to) => Math.atan2(to.y - from.y, to.x - from.x);

/**
 * Which half-open bin [k*w, (k+1)*w) a direction falls in.
 *
 * The snap is not cosmetic. A direction family is built at exact multiples of
 * pi/n, and in floating point those boundary values evaluate a hair below the
 * integer, which drops an aligned family into the wrong bin and undercounts
 * coverage. Directions within one part in 1e9 of a boundary are assigned to the
 * upper bin, which is what exact arithmetic would give.
 */
export function binIndex(lineDirection, bins) {
  const scaled = (lineDirection / Math.PI) * bins;
  const nearest = Math.round(scaled);
  const snapped = Math.abs(scaled - nearest) < 1e-9 ? nearest : scaled;
  return Math.min(bins - 1, Math.max(0, Math.floor(snapped)));
}

/**
 * The direction each geometric object carries, reduced modulo pi. A line and
 * its reverse point the same way, which is the convention the Kakeya picture
 * uses. Physical fall direction is orientation-sensitive, so the raw oriented
 * angle is kept alongside it rather than discarded.
 */
export function objectDirections(geometry) {
  const out = [];
  const push = (oriented, source) => {
    if (!Number.isFinite(oriented)) return;
    const line = ((oriented % Math.PI) + Math.PI) % Math.PI;
    out.push({ oriented, line, source });
  };
  const fromPath = (points, source) => {
    if (!points || points.length < 2) return;
    push(angleOf(points[0], points[points.length - 1]), source);
  };

  for (const object of geometry) {
    switch (object.kind) {
      case PRIMITIVE.SEGMENT:
        push(Number.isFinite(object.direction) ? object.direction : angleOf(object.from, object.to), object.role || "SEGMENT");
        break;
      case COMPOSITE.TUBE:
        push(Number.isFinite(object.core.direction) ? object.core.direction : angleOf(object.core.from, object.core.to), "TUBE");
        break;
      case COMPOSITE.DIRECTION_FAMILY:
        for (const member of object.members) push(member.direction, "DIRECTION_FAMILY");
        break;
      case COMPOSITE.TRAJECTORY_SET:
        for (const member of object.members) fromPath(member.points, "TRAJECTORY");
        break;
      case COMPOSITE.STREAMLINE:
        fromPath(object.points, "STREAMLINE");
        break;
      case PRIMITIVE.TRAJECTORY:
      case PRIMITIVE.CURVE:
        fromPath(object.points, object.role || object.kind);
        break;
      default:
        break;
    }
  }
  return out;
}

/**
 * View 14 — directional occupancy at a stated resolution.
 *
 * SOURCE B defines C_D on finitely many direction bins and sets L_D = 1 - C_D,
 * so this measurement is licensed. What is NOT licensed is calling the result
 * the Kakeya directional-support condition: that belongs to SOURCE A, which is
 * absent. The two are reported as separate fields so they cannot be read as
 * one number.
 */
export function directionCoverage(sketch, { bins = 12 } = {}) {
  const directions = objectDirections(sketch.geometry);
  const occupancy = new Array(bins).fill(0);
  for (const d of directions) {
    occupancy[binIndex(d.line, bins)] += 1;
  }
  const covered = occupancy.filter((n) => n > 0).length;
  const C_D = bins > 0 ? covered / bins : null;

  return Object.freeze({
    view_id: "14-directional-occupancy",
    sketch_id: sketch.sketch_id,
    bin_count: bins,
    bin_width_radians: Math.PI / bins,
    occupancy: Object.freeze(occupancy),
    directions_measured: directions.length,
    covered_bins: covered,
    C_D, L_D: C_D === null ? null : 1 - C_D,
    resolution_note:
      "Coverage is bin occupancy at the stated resolution, bounded above by min(1, directions/bins). It is not monotone in the bin count -- a coarser grid can merge directions and a finer one can separate them -- and it is not a limit.",
    coverage_upper_bound: bins > 0 ? Math.min(1, directions.length / bins) : null,
    source_reference: { source_id: SOURCE_B.source_id, locator: "directional occupancy; C_D(alpha), L_D = 1 - C_D" },
    // The mathematical notion is deliberately left unmeasured.
    kakeya_directional_support: NOT_KNOWN.BLOCKED_MISSING_SOURCE,
    kakeya_directional_support_note:
      "The Kakeya condition asks for every direction, which no finite bin count can decide, and SOURCE A is absent. Occupancy above is not that condition.",
  });
}

// ── concentration, measured the same way on both sides ──────────────────────

/** Every polyline in a sketch, whatever composite it arrived in. */
export function polylines(geometry) {
  const out = [];
  for (const object of geometry) {
    switch (object.kind) {
      case PRIMITIVE.SEGMENT: out.push([object.from, object.to]); break;
      case COMPOSITE.TUBE: out.push([object.core.from, object.core.to]); break;
      case COMPOSITE.DIRECTION_FAMILY:
        for (const m of object.members) out.push([m.from, m.to]);
        break;
      case COMPOSITE.TRAJECTORY_SET:
        for (const m of object.members) out.push([...m.points]);
        break;
      case COMPOSITE.STREAMLINE:
      case PRIMITIVE.TRAJECTORY:
      case PRIMITIVE.CURVE:
        out.push([...object.points]);
        break;
      default: break;
    }
  }
  return out;
}

/**
 * How many distinct paths pass through the busiest cell.
 *
 * This exists because the comparison view was otherwise dishonest: tubes carry
 * a built OVERLAP object and rain trajectories do not, so a side-by-side read
 * "rain has no concentration" when the truth was that nobody had measured it.
 * The same cell count is now applied to both sides, so a zero means zero.
 */
export function pathMultiplicity(geometry, { cell = 0.05 } = {}) {
  const paths = polylines(geometry);
  const cells = new Map();
  paths.forEach((points, id) => {
    for (let i = 0; i < points.length - 1; i += 1) {
      const a = points[i], b = points[i + 1];
      const steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / (cell / 2)));
      for (let sIndex = 0; sIndex <= steps; sIndex += 1) {
        const t = sIndex / steps;
        const key = `${Math.round((a.x + (b.x - a.x) * t) / cell)},${Math.round((a.y + (b.y - a.y) * t) / cell)}`;
        if (!cells.has(key)) cells.set(key, new Set());
        cells.get(key).add(id);
      }
    }
  });
  const multiplicities = [...cells.values()].map((set) => set.size);
  // With no paths there is nothing for concentration to be a property of, so
  // the measurement did not run. That is not the same finding as running it
  // over real paths and getting no cell with more than one, which is a
  // genuine zero. Reporting both as 0 is what made the comparison claim rain
  // had no concentration when nobody had looked.
  const ran = paths.length > 0;
  const incident = multiplicities.filter((n) => n > 1).length;
  const maxMultiplicity = multiplicities.reduce((m, n) => Math.max(m, n), 0);

  return Object.freeze({
    paths: paths.length,
    cell_size: cell,
    occupied_cells: ran ? multiplicities.length : null,
    max_multiplicity: ran ? maxMultiplicity : null,
    incident_cells: ran ? incident : null,
    status: !ran
      ? MEASUREMENT.NOT_MEASURED
      : incident === 0 ? MEASUREMENT.MEASURED_ZERO : MEASUREMENT.MEASURED_VALUE,
    not_measured_reason: ran ? null : "No path geometry was present, so concentration has nothing to be measured over.",
  });
}

// ── view 12: structural comparison ──────────────────────────────────────────

const FEATURE_KEYS = [
  "TRAJECTORY_SET", "DIRECTIONAL_SPREAD", "BOUNDED_REGION", "VECTOR_FIELD",
  "OVERLAP", "COLLECTION_BOUNDARY", "HORIZONTAL_EXTENT", "ROTATION",
  "VERTICAL_FLOW", "TIME_DEPENDENCE",
];

const present = (value) => (typeof value === "boolean" ? value : Number(value) > 0);

export const COMPARISON = Object.freeze({
  SAME_PRESENT: "SAME_PRESENT",
  SAME_ABSENT: "SAME_ABSENT",
  DIFFERENT: "DIFFERENT",
  NOT_COMPARABLE: "NOT_COMPARABLE",
});

/**
 * How one feature compares across two sketches.
 *
 * Two sketches that both lack a structure agree about it; they do not differ.
 * Filing them under differences inflated the count and implied a contrast that
 * is not there. And a feature that was never measured on one side cannot be
 * compared at all, so it is neither a difference nor an agreement.
 */
export function classifyFeature(feature, left, right) {
  const leftStatus = measurementStatus(left);
  const rightStatus = measurementStatus(right);
  const row = {
    feature,
    left: left ?? null,
    right: right ?? null,
    left_status: leftStatus,
    right_status: rightStatus,
  };

  if (leftStatus === MEASUREMENT.NOT_MEASURED || rightStatus === MEASUREMENT.NOT_MEASURED) {
    return { ...row, comparison: COMPARISON.NOT_COMPARABLE };
  }

  const leftPresent = present(left);
  const rightPresent = present(right);
  if (leftPresent && rightPresent) return { ...row, comparison: COMPARISON.SAME_PRESENT };
  if (!leftPresent && !rightPresent) return { ...row, comparison: COMPARISON.SAME_ABSENT };
  return { ...row, comparison: COMPARISON.DIFFERENT };
}

/**
 * View 12 — what a Kakeya sketch and a rain sketch actually share.
 *
 * Shared structure is computed from measured features, never asserted. Every
 * comparison carries the differences and the analogy class, because a
 * side-by-side picture is the easiest place in the whole system to imply an
 * equivalence that nobody claimed.
 */
export function structuralComparison(left, right, { mappings = KAKEYA_RAIN_MAPPINGS } = {}) {
  // Concentration is measured here rather than read from the features, because
  // only the tube sketches carry a built OVERLAP object. Measuring both sides
  // the same way is what stops "not measured" from being displayed as "absent".
  const leftConcentration = pathMultiplicity(left.sketch.geometry);
  const rightConcentration = pathMultiplicity(right.sketch.geometry);

  const rows = FEATURE_KEYS.map((key) => classifyFeature(key, left.features[key], right.features[key]));
  rows.push(classifyFeature("PATH_CONCENTRATION", leftConcentration.incident_cells, rightConcentration.incident_cells));

  const of = (kind) => rows.filter((row) => row.comparison === kind);
  const shared = of(COMPARISON.SAME_PRESENT);
  const sameAbsent = of(COMPARISON.SAME_ABSENT);
  const differing = of(COMPARISON.DIFFERENT);
  const notComparable = of(COMPARISON.NOT_COMPARABLE);
  const sharedNames = new Set(shared.map((s) => s.feature));
  const applicable = mappings.filter((m) => (
    (m.source_math_object === "DIRECTION_FAMILY" && sharedNames.has("DIRECTIONAL_SPREAD"))
    || (m.source_math_object === "OVERLAP" && sharedNames.has("PATH_CONCENTRATION"))
    || (m.source_math_object === "BOUNDED_SET" && sharedNames.has("BOUNDED_REGION"))
    || (m.source_math_object === "UNIT_LINE_SEGMENT" && sharedNames.has("TRAJECTORY_SET"))
  ));

  return Object.freeze({
    view_id: "12-structural-comparison",
    left_sketch: left.sketch.sketch_id,
    right_sketch: right.sketch.sketch_id,
    features: Object.freeze(rows),
    shared_features: Object.freeze(shared),
    same_absent_features: Object.freeze(sameAbsent),
    differing_features: Object.freeze(differing),
    // Kept separate from both. A feature nobody measured on one side is not
    // evidence of similarity and not evidence of contrast.
    not_comparable_features: Object.freeze(notComparable),
    concentration: Object.freeze({ left: leftConcentration, right: rightConcentration }),
    applicable_mappings: Object.freeze(applicable.map((m) => m.mapping_id)),
    mapping_class: MAPPING_CLASS.ANALOGICAL,
    is_proof_transfer: false,
    is_equivalence: false,
    not_equivalent_because: Object.freeze([
      "Shared features are geometric only; the objects differ in what they are about.",
      ...applicable.map((m) => `${m.mapping_id}: ${m.mathematical_difference}`),
    ]),
    left_support: left.spec.support_level,
    right_support: right.spec.support_level,
    limitation: "A side-by-side layout is a visual convenience. It asserts no correspondence beyond the listed mappings.",
  });
}

// ── view 15: evidence and provenance ────────────────────────────────────────

const CLAIM_KINDS = ["DEFINITION", "THEOREM", "EQUATION", "GEOMETRY", "STRUCTURE", "CORRESPONDENCE"];

const licence = (provenanceType) => CLAIM_KINDS.filter((kind) => canClaim(provenanceType, kind));

/**
 * View 15 — every object in the layer, with the source behind it and the
 * claims that source can support. An entity with no traceable source is listed
 * as such rather than omitted, so the panel cannot look clean by hiding gaps.
 */
export function provenancePanel({ rows = [], mappings = KAKEYA_RAIN_MAPPINGS, library = PHENOMENON_LIBRARY } = {}) {
  const entries = [];

  for (const source of [SOURCE_A, SOURCE_B]) {
    entries.push({
      entity_id: source.source_id, entity_kind: "SOURCE",
      provenance_type: source.provenance_type,
      licensed_claims: source.available ? licence(source.provenance_type) : [],
      source_id: source.source_id, locator: source.title,
      support_level: source.available ? "AVAILABLE" : NOT_KNOWN.BLOCKED_MISSING_SOURCE,
      limitation: source.note || null,
    });
  }

  for (const row of rows) {
    entries.push({
      entity_id: row.spec.sketch_id, entity_kind: "SKETCH",
      provenance_type: row.spec.provenance_type,
      licensed_claims: licence(row.spec.provenance_type),
      source_id: row.spec.source_reference ? row.spec.source_reference.source_id : null,
      locator: row.spec.source_reference ? row.spec.source_reference.locator : null,
      support_level: row.spec.support_level,
      limitation: row.spec.limitation,
    });
  }

  for (const record of library.records) {
    entries.push({
      entity_id: record.phenomenon_id, entity_kind: "PHENOMENON",
      provenance_type: PROVENANCE.PHENOMENON_REFERENCE,
      licensed_claims: licence(PROVENANCE.PHENOMENON_REFERENCE),
      source_id: null, locator: null,
      support_level: record.validation_status,
      limitation: record.limitations.join(" "),
    });
  }

  for (const m of mappings) {
    entries.push({
      entity_id: m.mapping_id, entity_kind: "MAPPING",
      provenance_type: PROVENANCE.PCS_ANALOGY,
      licensed_claims: licence(PROVENANCE.PCS_ANALOGY),
      source_id: m.source_reference.source_id, locator: m.source_reference.locator,
      support_level: m.mapping_class,
      limitation: m.limitation,
    });
  }

  const blocked = entries.filter((e) => e.support_level === NOT_KNOWN.BLOCKED_MISSING_SOURCE);
  const theoremClaimants = entries.filter((e) => e.licensed_claims.includes("THEOREM"));

  return Object.freeze({
    view_id: "15-evidence-provenance",
    entries: Object.freeze(entries),
    total: entries.length,
    // Every entity states a provenance type, so this is a completeness check
    // rather than a quality one, and it is reported as such.
    provenance_typed: entries.filter((e) => e.provenance_type).length,
    blocked_entities: Object.freeze(blocked.map((e) => e.entity_id)),
    theorem_licensed_entities: Object.freeze(theoremClaimants.map((e) => e.entity_id)),
    theorem_claims_made: 0,
    note: "SOURCE_A is licensed to establish theorems but is not present, so no theorem claim exists anywhere in this layer.",
  });
}

// ── residual display ────────────────────────────────────────────────────────

const RESIDUAL_MEANING = Object.freeze({
  L_D: "directional loss — the share of direction bins left unoccupied",
  L_F: "field loss",
  L_B: "collection loss within the receiving domain, 1 - C_B",
  L_S: "storage loss",
  L_I: "instrument loss",
});

/**
 * The residual, drawn as five separate components.
 *
 * A missing component is drawn as missing, never as zero and never omitted:
 * an absent bar and a zero bar mean opposite things, and collapsing them is
 * how a partly measured residual starts to look complete. No total is offered,
 * because the source forms no universal scalar law.
 */
export function residualPanel(residual) {
  const components = Object.entries(residual.components).map(([name, value]) => ({
    component: name,
    meaning: RESIDUAL_MEANING[name],
    value: Number.isFinite(value) ? value : null,
    status: Number.isFinite(value) ? "KNOWN" : NOT_KNOWN.UNKNOWN,
    render: Number.isFinite(value) ? "BAR" : "ABSENT_SLOT",
  }));

  return Object.freeze({
    view_id: "26-residual-vector",
    representation: residual.representation,
    components: Object.freeze(components),
    known_components: components.filter((c) => c.status === "KNOWN").length,
    missing_components: Object.freeze(components.filter((c) => c.status !== "KNOWN").map((c) => c.component)),
    total: null,
    total_status: residual.scalar_status,
    total_reason: residual.scalar_reason,
    is_tipping_distance: false,
    axis: "each component is a normalized loss share in [0,1]; the axis is per-component and not summed",
    source_reference: residual.source_reference,
  });
}

/** Directions, kept in [0, 2pi) for callers that need the oriented value. */
export const normalizeOriented = (theta) => ((theta % TAU) + TAU) % TAU;
