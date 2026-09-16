/**
 * pcs-mathematical-sketch.js — declarative scenes and the sketches built from them.
 *
 * The separation is mandatory: extraction emits a scene SPECIFICATION, and only
 * the builder turns that into geometry. A parser that draws directly cannot be
 * checked, because there is nothing between the source and the picture to
 * inspect.
 *
 * A mathematical sketch keeps position, direction, trajectory, boundary,
 * region, intersection, scale, time and relationship. It discards texture,
 * decoration, invented scenery and any physical property the source did not
 * supply. It is not meant to be pretty; it is meant to be explicable.
 */
import {
  point, segment, region, trajectory, tube, directionFamily, overlap,
  streamline, trajectorySet, coordinateSystem, seeded, curve,
  branching, converging, periodicWave, closedOrbit,
  PRIMITIVE, COMPOSITE,
} from "./pcs-geometry-primitives.js";
import { PROVENANCE, VISUAL_LEVEL, NOT_KNOWN } from "./pcs-source-classification.js";

/** A declarative scene. Contains no geometry — only what to build. */
export function sceneSpec({
  sketchId, space, objects, parameters = {}, sourceObjects = [],
  provenanceType = PROVENANCE.PCS_DERIVED_SKETCH, sourceReference = null,
  supportLevel = NOT_KNOWN.UNSUPPORTED, confidence = "LOW", limitation = null,
} = {}) {
  return Object.freeze({
    sketch_id: sketchId, space, objects: Object.freeze([...objects]),
    parameters: Object.freeze({ ...parameters }),
    source_objects: Object.freeze([...sourceObjects]),
    provenance_type: provenanceType, source_reference: sourceReference,
    support_level: supportLevel, confidence, limitation,
    visual_level: VISUAL_LEVEL.MATHEMATICAL_SKETCH,
  });
}

/**
 * Builds geometry from a scene. Deterministic: the same spec always yields the
 * same sketch, so a picture can be checked against the spec that produced it.
 */
export function buildSketch(spec) {
  const p = spec.parameters;
  const random = seeded(p.seed ?? 12345);
  const built = [];

  for (const object of spec.objects) {
    switch (object) {
      case "COORDINATE_SYSTEM":
        built.push(coordinateSystem(spec.space === "R3" ? 3 : 2));
        break;
      case "UNIT_SEGMENT":
        built.push(segment(point(-0.5, 0), point(0.5, 0), { length: 1 }));
        break;
      case "DIRECTION_FAMILY": {
        const n = p.direction_count ?? 8;
        built.push(directionFamily(
          Array.from({ length: n }, (_, i) => (Math.PI * i) / n),
          { length: p.length ?? 1 },
        ));
        break;
      }
      case "CONTAINING_REGION":
        built.push(region([point(-1, -1), point(1, -1), point(1, 1), point(-1, 1)], { role: "containing" }));
        break;
      case "TUBES": {
        const n = p.direction_count ?? 8;
        const family = directionFamily(Array.from({ length: n }, (_, i) => (Math.PI * i) / n), { length: p.length ?? 1 });
        built.push(...family.members.map((s) => tube(s, p.thickness ?? 0.05)));
        break;
      }
      case "OVERLAP": {
        const tubes = built.filter((o) => o.kind === COMPOSITE.TUBE);
        if (tubes.length) built.push(overlap(tubes, { cell: p.cell ?? 0.05 }));
        break;
      }
      case "TRAJECTORIES": {
        const count = p.trajectory_count ?? 40;
        const spread = p.direction_spread ?? 0.15;   // radians about vertical
        const members = [];
        for (let i = 0; i < count; i += 1) {
          const x0 = (random() * 2 - 1) * (p.width ?? 1);
          const tilt = (random() * 2 - 1) * spread + (p.mean_tilt ?? 0);
          const steps = p.steps ?? 12;
          const points = [];
          for (let s = 0; s <= steps; s += 1) {
            const y = 1 - (2 * s) / steps;
            points.push(point(x0 + (1 - y) * Math.tan(tilt) * 0.5, y));
          }
          members.push(trajectory(points, { tilt }));
        }
        built.push(trajectorySet(members));
        break;
      }
      case "RECEIVING_REGION":
        built.push(region(
          [point(-(p.basin_half_width ?? 0.4), -1), point(p.basin_half_width ?? 0.4, -1),
            point(p.basin_half_width ?? 0.4, -0.9), point(-(p.basin_half_width ?? 0.4), -0.9)],
          { role: "receiving_basin" },
        ));
        break;
      case "VECTOR_FIELD_STREAMLINES": {
        const field = p.rotational
          ? (x, y) => ({ dx: -y, dy: x })
          : (x, y) => ({ dx: p.shear ? 0.4 + 0.3 * y : 0.5, dy: -0.2 });
        const count = p.streamline_count ?? 8;
        for (let i = 0; i < count; i += 1) {
          const t = i / Math.max(1, count - 1);
          // Seeding along the top edge sends a near-uniform field off the
          // plate as one bundle, which reads as a single smear rather than a
          // field. Seeding up the inflow edge spreads the same field across
          // the frame. The default is unchanged so existing views are
          // untouched.
          const start = p.seed_edge === "left"
            ? point(-0.98, -0.85 + 1.7 * t)
            : point(-1 + 2 * t, 1 - 0.2 * t);
          built.push(streamline(field, start, { steps: p.streamline_steps ?? 40, dt: p.streamline_dt ?? 0.04 }));
        }
        break;
      }
      case "LOBED_REGION": {
        // A closed boundary that is not a polygon of four corners. A cloud's
        // and a fire's extent are both "a region held by a boundary", and a
        // trapezoid says something about corners that neither has.
        const lobes = p.lobe_count ?? 7;
        const samples = p.lobe_samples ?? 72;
        const base = p.lobe_radius ?? 0.62;
        const depth = p.lobe_depth ?? 0.16;
        const pts = [];
        for (let i = 0; i < samples; i += 1) {
          const th = (2 * Math.PI * i) / samples;
          const r = base + depth * Math.sin(lobes * th + (p.lobe_phase ?? 0));
          pts.push(point(r * Math.cos(th) * (p.lobe_aspect ?? 1.25), r * Math.sin(th) + (p.lobe_y ?? 0)));
        }
        built.push(region(pts, { role: p.lobe_role ?? "bounded_extent" }));
        break;
      }
      case "CLOUD_REGION":
        built.push(region([point(-0.6, 0.6), point(0.6, 0.6), point(0.5, 0.95), point(-0.5, 0.95)], { role: "cloud" }));
        break;
      case "UPDRAFT":
        built.push(segment(point(0.25, -0.9), point(0.35, 0.6), { role: "updraft", oriented: "up" }));
        break;
      case "DOWNDRAFT":
        built.push(segment(point(-0.2, 0.6), point(-0.25, -0.9), { role: "downdraft", oriented: "down" }));
        break;
      case "OUTFLOW":
        built.push(segment(point(-0.25, -0.9), point(-0.9, -0.95), { role: "outflow" }),
          segment(point(-0.25, -0.9), point(0.6, -0.95), { role: "outflow" }));
        break;
      case "GROUND_BOUNDARY":
        built.push(segment(point(-1, -1), point(1, -1), { role: "ground" }));
        break;
      case "RAIN_BANDS": {
        const bands = p.band_count ?? 4;
        for (let b = 0; b < bands; b += 1) {
          const points = [];
          for (let s = 0; s <= 40; s += 1) {
            const th = (s / 40) * Math.PI * 1.5 + (b * 2 * Math.PI) / bands;
            const r = 0.15 + 0.11 * th;
            points.push(point(r * Math.cos(th), r * Math.sin(th)));
          }
          built.push(trajectory(points, { role: "rain_band", band: b }));
        }
        break;
      }
      // ── line families, one scene object per rule ───────────────────────
      // These are the phenomenon grammar rather than seventeen pictures:
      // lightning, a river network and leaf venation are one BRANCHING_LINES
      // under different parameters, and saying so is the whole point of
      // reducing a phenomenon to its geometry.
      case "BRANCHING_LINES":
        built.push(branching(
          { origin: point(p.root_x ?? 0, p.root_y ?? 0.95), angle: p.root_angle ?? -Math.PI / 2, length: p.root_length ?? 0.5 },
          { depth: p.branch_depth ?? 4, spread: p.branch_spread ?? 0.5, ratio: p.branch_ratio ?? 0.72, seed: p.seed ?? 7 },
        ));
        break;
      case "CONVERGING_LINES": {
        const n = p.source_count ?? 6;
        const sources = Array.from({ length: n }, (_, i) => point(
          -1 + (2 * (i + 0.5)) / n,
          (p.source_y ?? 0.9) - (i % 2) * 0.12,
        ));
        built.push(converging(sources, point(p.sink_x ?? 0, p.sink_y ?? -0.95), { direction: p.flow_direction ?? "INFLOW" }));
        break;
      }
      case "PERIODIC_WAVE":
        built.push(periodicWave({
          amplitude: p.amplitude ?? 0.22, wavelength: p.wavelength ?? 0.7,
          y: p.baseline ?? 0, phase: p.phase ?? 0,
        }));
        break;
      case "CLOSED_ORBIT":
        built.push(closedOrbit({
          rx: p.orbit_rx ?? 0.6, ry: p.orbit_ry ?? 0.36, rotation: p.orbit_rotation ?? 0,
        }));
        break;
      case "GENERAL_CURVE": {
        // A curve with no phenomenon attached: the shape only, for a source
        // that says "a curve" and nothing more about which curve.
        const samples = p.samples ?? 80;
        const points = [];
        for (let i = 0; i <= samples; i += 1) {
          const t = -1 + (2 * i) / samples;
          points.push(point(t, (p.curve_scale ?? 0.55) * (t ** 3 - t)));
        }
        built.push(curve(points, { role: "unspecified_curve" }));
        break;
      }
      case "ROTATIONAL_FIELD": {
        const field = (x, y) => ({ dx: -y - (p.inflow ?? 0.18) * x, dy: x - (p.inflow ?? 0.18) * y });
        const n = p.streamline_count ?? 10;
        for (let i = 0; i < n; i += 1) {
          const th = (2 * Math.PI * i) / n;
          built.push(streamline(field, point(0.95 * Math.cos(th), 0.95 * Math.sin(th)), { steps: 60, dt: 0.045 }));
        }
        break;
      }
      case "FIELD_CENTER":
        built.push(point(p.center_x ?? 0, p.center_y ?? 0));
        break;

      default:
        built.push({ kind: "UNSUPPORTED_OBJECT", requested: object });
    }
  }

  return Object.freeze({
    sketch_id: spec.sketch_id,
    spec,
    geometry: Object.freeze(built),
    primitives_used: Object.freeze([...new Set(built.map((o) => o.kind))]),
    // Anything the spec asked for that this builder cannot make is reported,
    // never silently omitted.
    unsupported: Object.freeze(built.filter((o) => o.kind === "UNSUPPORTED_OBJECT").map((o) => o.requested)),
  });
}

/** Geometric features, for querying the phenomenon library. */
export function extractFeatures(sketch) {
  const g = sketch.geometry;
  const trajectories = g.filter((o) => o.kind === COMPOSITE.TRAJECTORY_SET);
  const tilts = trajectories.flatMap((t) => t.members.map((m) => m.tilt)).filter(Number.isFinite);
  const ov = g.find((o) => o.kind === COMPOSITE.OVERLAP);
  // Horizontal extent of the trajectory field. RAIN-002 and RAIN-003 differ
  // precisely on localisation ("broad region" vs "strongly localised"), so
  // that has to be measured from the geometry rather than assumed.
  const xs = trajectories.flatMap((t) => t.members.flatMap((m) => m.points.map((pt) => pt.x)));

  // null, never zero, for the three quantities that need inputs to exist
  // before they mean anything. The spread of no directions and the extent of
  // no trajectories are not zero, and an overlap that was never built is not
  // an overlap of nothing. Booleans below are always determinable, so false
  // there really does mean absent.
  const spread = tilts.length ? Number((Math.max(...tilts) - Math.min(...tilts)).toFixed(4)) : null;
  const extent = xs.length ? Number((Math.max(...xs) - Math.min(...xs)).toFixed(4)) : null;

  return Object.freeze({
    TRAJECTORY_SET: trajectories.reduce((n, t) => n + t.count, 0),
    DIRECTIONAL_SPREAD: spread,
    BOUNDED_REGION: g.some((o) => o.kind === PRIMITIVE.REGION),
    VECTOR_FIELD: g.some((o) => o.kind === COMPOSITE.STREAMLINE),
    OVERLAP: ov ? ov.max_multiplicity : null,
    COLLECTION_BOUNDARY: g.some((o) => o.role === "receiving_basin" || o.role === "ground"),
    HORIZONTAL_EXTENT: extent,
    ROTATION: g.some((o) => o.role === "rain_band"),
    VERTICAL_FLOW: g.some((o) => o.role === "updraft" || o.role === "downdraft"),
    TIME_DEPENDENCE: Boolean(sketch.spec.parameters.time_dependent),
  });
}
